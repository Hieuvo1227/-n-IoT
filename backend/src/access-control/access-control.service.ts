// Service AccessControl thực hiện verifyAccess(mac_address, rfid_uid),
// gọi RiskEngine để tính risk_score và lưu kết quả vào MongoDB (AccessLog).
// Sau mỗi lần kiểm tra, phát sự kiện live-feed (và critical-alert nếu HIGH RISK) qua WebSocket.

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Repository, In } from 'typeorm';
import { Device } from '../domain/entities/device.entity';
import { Credential } from '../domain/entities/credential.entity';
import { User } from '../domain/entities/user.entity';
import { Zone } from '../domain/entities/zone.entity';
import { AccessLog, AccessLogDocument } from '../domain/schemas/access-log.schema';
import { RiskEngineService } from './risk-engine.service';
import { LiveGateway } from '../live/live.gateway';
import { AlertWebsocketGateway } from '../websocket/alert.gateway';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AccessControlService {
  constructor(
    @InjectRepository(Device)
    private readonly deviceRepo: Repository<Device>,
    @InjectRepository(Credential)
    private readonly credentialRepo: Repository<Credential>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
    @InjectModel(AccessLog.name)
    private readonly accessLogModel: Model<AccessLogDocument>,
    private readonly riskEngine: RiskEngineService,
    private readonly liveGateway: LiveGateway,
    private readonly alertGateway: AlertWebsocketGateway,
    private readonly alertsService: import('../alerts/alerts.service').AlertsService,
    private readonly jwtService: JwtService,
  ) {}

  async verifyAccess(params: {
    mac_address: string;
    rfid_uid: string;
  }): Promise<{ command: 'OPEN' | 'DENY'; risk_score: number }> {
    const { mac_address, rfid_uid } = params;
    const now = new Date();

    // 1. Tìm device theo mac_address
    const device = await this.deviceRepo.findOne({
      where: { mac_address },
      relations: ['zone'],
    });
    if (!device) {
      throw new NotFoundException(`Device with mac_address ${mac_address} not found`);
    }

    // 2. Tìm credential theo rfid_uid và is_active = true
    const credential = await this.credentialRepo.findOne({
      where: { cred_value: rfid_uid, is_active: true },
      relations: ['user'],
    });
    if (!credential || !credential.user) {
      const logDoc = await this.createAccessLog({
        user_id: null,
        device_id: device.id,
        zone_id: device.zone?.id ?? null,
        status: 'DENIED',
        deny_reason: 'INVALID_CARD',
        risk_assessment: null,
      });

      // Phát sự kiện toàn bộ log cho Frontend via AlertWebsocketGateway
      this.alertGateway.broadcastLiveAccess(logDoc);
      // Phát live-feed
      this.liveGateway.emitLiveFeed({
        user_id: null,
        user_name: null,
        avatar_url: null,
        device_id: device.id,
        zone_name: device.zone?.zone_name ?? null,
        status: 'DENIED',
        deny_reason: 'INVALID_CARD',
        risk_score: 0,
        timestamp: now.toISOString(),
      });
      return { command: 'DENY', risk_score: 0 };
    }

    const user = await this.userRepo.findOne({
      where: { id: credential.user.id },
    });
    if (!user) {
      return { command: 'DENY', risk_score: 0 };
    }

    // 3. Lấy logs gần nhất 5 phút để tính Frequency Factor
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const recentLogs = await this.accessLogModel
      .find({ user_id: user.id, createdAt: { $gte: fiveMinutesAgo } })
      .lean()
      .exec();

    // 4. Tính risk_score
    const riskResult = this.riskEngine.calculateRiskScore({
      user,
      device,
      now,
      recentLogs: recentLogs as any,
    });

    let status: 'GRANTED' | 'DENIED' = 'GRANTED';
    let deny_reason: string | undefined;
    if (riskResult.risk_score >= 75) {
      status = 'DENIED';
      deny_reason = 'HIGH_RISK';
    }

    // 5. Lưu AccessLog vào MongoDB
    const logDoc = await this.createAccessLog({
      user_id: user.id,
      device_id: device.id,
      zone_id: device.zone?.id ?? null,
      status,
      deny_reason,
      risk_assessment: riskResult,
    });

    // Phát sự kiện toàn bộ log cho Frontend via AlertWebsocketGateway
    this.alertGateway.broadcastLiveAccess(logDoc);

    // 6. Phát sự kiện live-feed tới Frontend
    this.liveGateway.emitLiveFeed({
      user_id: user.id,
      user_name: user.full_name,
      avatar_url: user.avatar_url,
      device_id: device.id,
      zone_name: device.zone?.zone_name ?? null,
      status,
      deny_reason,
      risk_score: riskResult.risk_score,
      timestamp: now.toISOString(),
    });

    // 7. Nếu HIGH RISK → phát thêm critical-alert và lưu vào DB
    if (riskResult.risk_score >= 75) {
      // Lưu alert vào MongoDB (điều này sẽ kích hoạt EmailService qua EventEmitter trong AlertsService)
      await this.alertsService.create({
        device_id: device.id,
        alert_type: 'HIGH_RISK_ACCESS',
        severity: 'CRITICAL',
        message: `Phát hiện truy cập rủi ro cao: ${user.full_name}`,
        description: `Người dùng ${user.full_name} (${user.id}) đã bị từ chối truy cập tại thiết bị ${device.device_name} (Zone: ${device.zone?.zone_name}) với mức rủi ro ${riskResult.risk_score}%. Lý do: ${deny_reason}.`,
        status: 'NEW',
      });

      this.liveGateway.emitCriticalAlert({
        user_id: user.id,
        device_id: device.id,
        zone_name: device.zone?.zone_name ?? null,
        risk_score: riskResult.risk_score,
        factors: riskResult.factors,
        timestamp: now.toISOString(),
      });

      this.alertGateway.broadcastSecurityAlert({
        alert_msg: 'Phát hiện truy cập rủi ro cao (Security Alert)',
        log_details: logDoc,
        risk_score: riskResult.risk_score,
      });
    }

    const command: 'OPEN' | 'DENY' = status === 'GRANTED' ? 'OPEN' : 'DENY';
    console.log(`Access verification for UID ${rfid_uid}: ${command} (Risk: ${riskResult.risk_score})`);
    return { command, risk_score: riskResult.risk_score };
  }

  private async createAccessLog(input: {
    user_id: string | null;
    device_id: string;
    zone_id: number | null;
    status: 'GRANTED' | 'DENIED';
    deny_reason?: string | null;
    risk_assessment: {
      risk_score: number;
      risk_level: string;
      factors: any[];
    } | null;
  }): Promise<AccessLogDocument> {
    const doc = new this.accessLogModel({
      user_id: input.user_id,
      device_id: input.device_id,
      zone_id: input.zone_id,
      status: input.status,
      deny_reason: input.deny_reason ?? undefined,
      risk_assessment: input.risk_assessment ?? undefined,
    });
    return doc.save();
  }

  async verifyQrAccess(jwtToken: string): Promise<{ command: 'OPEN' | 'DENY' }> {
    try {
      // 1. Verify JWT cryptographically
      const payload = await this.jwtService.verifyAsync(jwtToken);
      const userId = payload.sub || payload.id;

      if (!userId) {
        return { command: 'DENY' };
      }

      // 2. Ensure user status is ACTIVE
      const user = await this.userRepo.findOne({ 
        where: { id: userId, status: 'ACTIVE' },
        relations: ['role']
      });

      if (!user) {
        console.warn(`QR Access Denied: User ${userId} not active or not found`);
        return { command: 'DENY' };
      }

      // 3. Simple Access Matrix Evaluation (Placeholder for Phase 22 logic)
      // In a full implementation, this would match user.role against the requested zone rules.
      // For now, if the user is ACTIVE, we permit access as a base logic.
      console.log(`QR Access Granted for User: ${user.full_name} (${user.id})`);
      
      // Emit live feed for QR success
      this.liveGateway.emitLiveFeed({
        user_id: user.id,
        user_name: user.full_name,
        avatar_url: user.avatar_url,
        device_id: 'QR_SCANNER_VIRTUAL',
        zone_name: 'Smart Gateway',
        status: 'GRANTED',
        risk_score: 0,
        timestamp: new Date().toISOString(),
      });

      return { command: 'OPEN' };
    } catch (error: any) {
      console.error('QR Verification Failed:', error.message);
      return { command: 'DENY' };
    }
  }

  async findUserLogs(userId: string): Promise<any[]> {
    // 1. Fetch raw logs from MongoDB
    const rawLogs = await this.accessLogModel
      .find({ user_id: userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean()
      .exec();

    if (rawLogs.length === 0) return [];

    // 2. Extract unique IDs for enrichment
    const zoneIds = [...new Set(rawLogs.map(l => l.zone_id).filter(id => id !== null))];
    const deviceIds = [...new Set(rawLogs.map(l => l.device_id).filter(id => id !== null))];

    // 3. Fetch enrichment data from Postgres
    const [zones, devices] = await Promise.all([
      this.zoneRepo.find({ where: { id: In(zoneIds) } }),
      this.deviceRepo.find({ where: { id: In(deviceIds) } }),
    ]);

    const zoneMap = new Map(zones.map(z => [z.id, z]));
    const deviceMap = new Map(devices.map(d => [d.id, d]));

    // 4. Enrich and format
    return rawLogs.map(log => ({
      id: (log as any)._id,
      timestamp: (log as any).createdAt,
      status: log.status,
      deny_reason: log.deny_reason,
      risk_score: log.risk_assessment?.risk_score ?? 0,
      zone: zoneMap.has(log.zone_id) ? { zone_name: zoneMap.get(log.zone_id)!.zone_name } : { zone_name: 'Unknown Zone' },
      device: deviceMap.has(log.device_id) ? { device_name: deviceMap.get(log.device_id)!.device_name } : { device_name: 'Unknown Device' },
    }));
  }
}
