import { Logger, Injectable, OnModuleInit } from '@nestjs/common';
import * as mqtt from 'mqtt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, ILike, In } from 'typeorm';
import { Device } from '../domain/entities/device.entity';
import { Credential } from '../domain/entities/credential.entity';
import { User } from '../domain/entities/user.entity';
import { AccessRule } from '../domain/entities/access-rule.entity';
import { AuditService } from '../audit/audit.service';
import { AlertWebsocketGateway } from '../websocket/alert.gateway';

@Injectable()
export class MqttService implements OnModuleInit {
  private client: mqtt.MqttClient;
  private readonly logger = new Logger(MqttService.name);
  private brokerUrl: string;

  // ── Access Rule Cache ────────────────────────────────────────────
  // Cache access rules theo zoneId để tránh query DB mỗi lần scan thẻ.
  // TTL: 5 phút — đủ để nhận thay đổi rule mà không gây chậm.
  private accessRuleCache = new Map<number, { rules: AccessRule[]; expiry: number }>();
  private readonly RULE_CACHE_TTL = 5 * 60 * 1000; // 5 phút (ms)

  constructor(
    @InjectRepository(Device)
    private readonly deviceRepository: Repository<Device>,
    @InjectRepository(Credential)
    private readonly credentialRepository: Repository<Credential>,
    @InjectRepository(AccessRule)
    private readonly accessRuleRepository: Repository<AccessRule>,
    private readonly auditService: AuditService,
    private readonly dataSource: DataSource,
    private readonly websocketGateway: AlertWebsocketGateway,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    this.connect();
  }

  private connect() {
    this.brokerUrl = this.configService.get<string>('MQTT_BROKER_URL') || 'mqtt://localhost:1883';
    const mqttUsername = this.configService.get<string>('MQTT_USERNAME');
    const mqttPassword = this.configService.get<string>('MQTT_PASSWORD');

    this.logger.log(`[MQTT] Connecting to Broker: ${this.brokerUrl}`);

    // Kết nối với xác thực nếu có credentials trong .env
    this.client = mqtt.connect(this.brokerUrl, {
      ...(mqttUsername && mqttPassword
        ? { username: mqttUsername, password: mqttPassword }
        : {}),
      clientId: `sams-backend-${Date.now()}`,
      reconnectPeriod: 3000, // Tự động reconnect sau 3 giây
    });

    this.client.on('connect', () => {
      this.logger.log(`[MQTT] Connected to Broker successfully`);
      this.client.subscribe('sams/door/request/#', (err) => {
        if (err) {
          this.logger.error('[MQTT] Failed to subscribe:', err);
        } else {
          this.logger.log('[MQTT] Subscribed to sams/door/request/#');
        }
      });
      // Tự động đồng bộ VIP UIDs khi vừa kết nối thành công (giữ retain)
      setTimeout(() => this.broadcastVips(), 2000);
    });

    this.client.on('message', (topic, payload) => {
      this.handleMessage(topic, payload.toString());
    });

    this.client.on('error', (err) => {
      this.logger.error('[MQTT] Connection Error:', err);
    });

    this.client.on('reconnect', () => {
      this.logger.warn('[MQTT] Reconnecting to broker...');
    });
  }

  private async handleMessage(topic: string, message: string) {
    const topicParts = topic.split('/');
    const macFromTopic = topicParts[topicParts.length - 1];

    this.logger.log(`[MQTT] Received on ${topic}: ${message}`);

    try {
      const data = JSON.parse(message);
      const { uid } = data;

      // ── FIX N+1: Query trực tiếp bằng MAC address, không load tất cả devices ──
      const normalizedMac = macFromTopic.toUpperCase().replace(/([0-9A-F]{2})(?=[0-9A-F])/g, '$1:');

      // Thử tìm cả hai format: với dấu ":" và không có dấu ":"
      let device = await this.deviceRepository.findOne({
        where: { mac_address: normalizedMac },
        relations: ['zone'],
      });

      // Fallback: tìm bằng MAC format không có dấu ":" (ESP32 gửi không có dấu phân cách)
      // Dùng ILIKE để không cần phân biệt hoa/thường — BỎ HOÀN TOÀN find()-all
      if (!device) {
        const rawMac = macFromTopic.replace(/:/g, '').toUpperCase();
        device = await this.deviceRepository.findOne({
          where: { mac_address: ILike(rawMac) },
          relations: ['zone'],
        });
      }

      if (device) {
        // Update device status to ONLINE
        const uptime = data.timestamp ? Math.floor(data.timestamp / 1000) : device.uptime;
        const memory = data.heap || data.free_heap || device.memory_usage;

        await this.deviceRepository.update(device.id, {
          status: 'ONLINE',
          last_heartbeat: new Date(),
          uptime: uptime,
          memory_usage: memory
        });
      }

      // Broadcast live event to frontend
      this.websocketGateway.emitLiveDeviceRequest({
        mac: macFromTopic,
        uid: uid,
        timestamp: new Date().toLocaleTimeString(),
        topic: topic,
        isRegistered: !!device,
        deviceName: device?.device_name || 'UNKNOWN'
      });

      if (!device) {
        this.logger.warn(`[MQTT] Device with MAC ${macFromTopic} not found in DB — sending DENIED`);
        // Gửi DENIED về ESP32 để tránh treo màn hình chờ vô hạn
        this.respond(macFromTopic, 'DENIED', 'UNKNOWN DEVICE', 'Thiet bi chua dang ky');
        return;
      }

      // Normalize UID to uppercase (ESP32 sends uppercase, but DB may have legacy lowercase data)
      const normalizedUid = uid.toUpperCase();

      // Find User by UID — dùng ILike để tương thích với dữ liệu cũ có thể là lowercase
      const credential = await this.credentialRepository.findOne({
        where: { cred_value: ILike(normalizedUid), is_active: true },
        relations: ['user', 'user.roles', 'user.access_profile'],
      });

      if (!credential || !credential.user) {
        this.respond(macFromTopic, 'DENIED', 'KHONG XAC DINH', 'The chua dang ky');
        await this.auditAccess(device, null, 'DENIED', `Unknown UID: ${normalizedUid}`);
        return;
      }

      const user = credential.user;

      // Check Access Rules (với cache)
      const hasAccess = device.zone ? await this.checkAccessCached(user, device.zone.id) : false;

      if (hasAccess) {
        this.respond(macFromTopic, 'GRANTED', user.full_name, 'XIN CHAO');
        await this.auditAccess(device, user, 'GRANTED', 'Access via RFID');
      } else {
        this.respond(macFromTopic, 'DENIED', user.full_name, 'KHONG CO QUYEN');
        await this.auditAccess(device, user, 'DENIED', 'No matching access rule');
      }

    } catch (e) {
      this.logger.error('[MQTT] Failed to process message:', e);
    }
  }

  /**
   * Kiểm tra quyền truy cập với cache theo zoneId (TTL 5 phút).
   * Tránh query DB mỗi lần scan thẻ → giảm latency đáng kể.
   */
  private async checkAccessCached(user: User, zoneId: number): Promise<boolean> {
    const now = Date.now();
    const cached = this.accessRuleCache.get(zoneId);

    let rules: AccessRule[];

    if (cached && now < cached.expiry) {
      // Cache hit
      rules = cached.rules;
      this.logger.debug(`[MQTT] Access rules cache HIT for zone ${zoneId}`);
    } else {
      // Cache miss: query DB và lưu cache
      rules = await this.accessRuleRepository.find({
        where: [
          { zone: { id: zoneId }, role: { id: In(user.roles?.map(r => r.id) || []) } },
          { zone: { id: zoneId }, profile: { id: user.access_profile?.id } }
        ],
        relations: ['role', 'profile']
      });

      // Lưu tất cả rules của zone (bao gồm các user khác)
      // Để chính xác hơn, cache theo zoneId chứ không theo user
      const allZoneRules = await this.accessRuleRepository.find({
        where: { zone: { id: zoneId } },
        relations: ['role', 'profile']
      });

      this.accessRuleCache.set(zoneId, {
        rules: allZoneRules,
        expiry: now + this.RULE_CACHE_TTL,
      });
      this.logger.debug(`[MQTT] Access rules cache MISS for zone ${zoneId}, fetched ${allZoneRules.length} rules`);
    }

    if (rules.length === 0) return false;

    const currentTime = new Date();
    const currentDay = currentTime.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();
    const currentTimeStr = currentTime.toTimeString().split(' ')[0];

    // Filter rules theo role và profile của user
    const userRoleIds = user.roles?.map(r => r.id) || [];
    const userRules = rules.filter(rule =>
      (rule.role && userRoleIds.includes(rule.role.id)) || (rule.profile?.id === user.access_profile?.id)
    );

    return userRules.some(rule => {
      const days = rule.allowed_days;
      if (!days.includes(currentDay)) return false;
      return currentTimeStr >= rule.start_time && currentTimeStr <= rule.end_time;
    });
  }

  /**
   * Xóa cache của một zone khi admin thay đổi access rules.
   * Gọi từ AccessRulesService khi update/delete rule.
   */
  public invalidateZoneCache(zoneId: number): void {
    this.accessRuleCache.delete(zoneId);
    this.logger.log(`[MQTT] Cache invalidated for zone ${zoneId}`);
  }

  private respond(mac: string, status: 'GRANTED' | 'DENIED', name: string, message: string) {
    const responseTopic = `sams/door/response/${mac}`;
    const payload = JSON.stringify({ status, name, message });
    this.client.publish(responseTopic, payload);
    this.logger.log(`[MQTT] Sent Response to ${responseTopic}: ${payload}`);
  }

  private async auditAccess(device: Device, user: User | null, status: string, detail: string) {
    await this.auditService.createAuditLog({
      timestamp: new Date(),
      actor_id: user?.id || 'SYSTEM',
      actor_name: user?.full_name || 'UNKNOWN',
      actor_role: user?.roles?.map(r => r.role_name).join('/') || 'GUEST',
      action: 'ACCESS_REQUEST',
      resource: `Device: ${device.device_name}`,
      status: status,
      detail: detail,
      ip_address: 'MQTT-BROKER'
    });
  }

  /**
   * Truy xuất toàn bộ thẻ đang Active của ADMIN, SECURITY
   * Đẩy xuống ESP32 Offline Cache qua topic sams/system/vips
   */
  public async broadcastVips() {
    try {
      const vips = await this.credentialRepository.find({
        where: [
          { is_active: true, user: { roles: { role_name: 'SUPER_ADMIN' } } },
          { is_active: true, user: { roles: { role_name: 'SECURITY' } } }
        ],
        relations: ['user', 'user.roles']
      });

      const vipKeys = vips.map(v => v.cred_value).join(',');
      const payload = JSON.stringify({ vips: vipKeys });
      
      // Sử dụng retain=true để ESP32 vừa boot lên sẽ nhận được ngay
      this.client.publish('sams/system/vips', payload, { retain: true });
      this.logger.log(`[MQTT] Broadcasted ${vips.length} VIP credentials to Offline Cache`);
    } catch (e) {
      this.logger.error('[MQTT] Failed to broadcast VIPs', e);
    }
  }
}
