import { Injectable, NotFoundException, Inject, OnModuleInit, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Repository, In } from 'typeorm';
import { Device } from '../domain/entities/device.entity';
import { Credential } from '../domain/entities/credential.entity';
import { User } from '../domain/entities/user.entity';
import { Zone } from '../domain/entities/zone.entity';
import { AccessRule } from '../domain/entities/access-rule.entity';
import { AccessLog, AccessLogDocument } from '../domain/schemas/access-log.schema';
import { Guest, GuestDocument } from '../domain/schemas/guest.schema';
import { RiskEngineService } from './risk-engine.service';
import { LiveGateway } from '../live/live.gateway';
import { AlertWebsocketGateway } from '../websocket/alert.gateway';
import { JwtService } from '@nestjs/jwt';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { ClientProxy } from '@nestjs/microservices';

@Injectable()
export class AccessControlService implements OnModuleInit {
  private readonly logger = new Logger(AccessControlService.name);
  
  // Persistence Cache (Decision Cache)
  private deviceCache = new Map<string, { data: Device; timestamp: number }>();
  private credentialCache = new Map<string, { data: Credential; timestamp: number }>();
  
  // FAIL-SAFE: Boot-time VIP Snapshot
  private emergencyVipMap = new Map<string, { full_name: string; roles: string[] }>();
  
  private readonly CACHE_TTL = 300 * 1000; // 5 minutes 
  private readonly CRED_TTL = 60 * 1000;   // 1 minute

  constructor(
    @InjectRepository(Device)
    private readonly deviceRepo: Repository<Device>,
    @InjectRepository(Credential)
    private readonly credentialRepo: Repository<Credential>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
    @InjectRepository(AccessRule)
    private readonly ruleRepo: Repository<AccessRule>,
    @InjectModel(AccessLog.name)
    private readonly accessLogModel: Model<AccessLogDocument>,
    @InjectModel(Guest.name)
    private readonly guestModel: Model<GuestDocument>,
    private readonly riskEngine: RiskEngineService,
    private readonly liveGateway: LiveGateway,
    private readonly alertGateway: AlertWebsocketGateway,
    @Inject(EventEmitter2)
    private readonly eventEmitter: EventEmitter2,
    private readonly jwtService: JwtService,
    @Inject('MQTT_CLIENT')
    private readonly mqttClient: ClientProxy,
  ) {}

  @OnEvent('user.offboarded')
  handleUserOffboarded(payload: { userId: string; username: string }) {
    this.logger.log(`Broadcasting credential revocation via MQTT for offboarded user: ${payload.username}`);
    this.mqttClient.emit('sys/security/revoke', {
      target: 'USER',
      userId: payload.userId,
      reason: 'OFFBOARDED',
      timestamp: Date.now()
    });
  }

  async onModuleInit() {
    this.logger.log('Initializing AccessControl Fail-Safe Snapshot...');
    await this.refreshEmergencyVipCache();
  }

  private async refreshEmergencyVipCache() {
    try {
      const vips = await this.userRepo.find({
        where: [
          { roles: { role_name: 'SUPER_ADMIN' } },
          { roles: { role_name: 'SECURITY' } }
        ],
        relations: ['roles', 'credentials']
      });

      this.emergencyVipMap.clear();
      vips.forEach(user => {
        user.credentials?.forEach(c => {
          if (c.is_active && c.cred_type === 'RFID') {
            this.emergencyVipMap.set(c.cred_value, { 
              full_name: user.full_name, 
              roles: user.roles?.map(r => r.role_name) || ['USER'] 
            });
          }
        });
      });
      this.logger.log(`Fail-Safe Snapshot ready: ${this.emergencyVipMap.size} VIPs indexed.`);
    } catch (err) {
      this.logger.error('Failed to build Emergency VIP Cache. Continuity might be degraded.', err);
    }
  }

  private async getCachedDevice(mac_address: string): Promise<Device | null> {
    const cached = this.deviceCache.get(mac_address);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) return cached.data;

    const device = await this.deviceRepo.findOne({ where: { mac_address }, relations: ['zone'] });
    if (device) this.deviceCache.set(mac_address, { data: device, timestamp: Date.now() });
    return device;
  }

  private async getCachedCredential(rfid_uid: string): Promise<Credential | null> {
    const cached = this.credentialCache.get(rfid_uid);
    if (cached && Date.now() - cached.timestamp < this.CRED_TTL) return cached.data;

    const credential = await this.credentialRepo.findOne({ 
      where: { cred_value: rfid_uid, is_active: true }, 
      relations: ['user', 'user.roles', 'user.access_profile'] 
    });
    if (credential) this.credentialCache.set(rfid_uid, { data: credential, timestamp: Date.now() });
    return credential;
  }

  private async isAccessAllowedByRules(user: User, zone: Zone, now: Date): Promise<{ allowed: boolean; reason?: string }> {
    const tz = 'Asia/Ho_Chi_Minh';
    const day = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'long' }).format(now).toUpperCase();
    const time = new Intl.DateTimeFormat('en-US', { 
        timeZone: tz, 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit', 
        hour12: false 
    }).format(now);

    const userRoleIds = user.roles?.map(r => r.id) || [];
    const rule = await this.ruleRepo.findOne({
      where: [
        { role: { id: In(userRoleIds) }, zone: { id: zone.id } },
        ...(user.access_profile ? [{ profile: { id: user.access_profile.id }, zone: { id: zone.id } }] : [])
      ]
    });

    if (!rule) {
      return { allowed: false, reason: 'NO_ACCESS_RULE_DEFINED' };
    }

    if (!rule.allowed_days.includes(day)) {
      return { allowed: false, reason: 'DAY_RESTRICTED' };
    }

    if (time < rule.start_time || time > rule.end_time) {
      return { allowed: false, reason: 'TIME_RESTRICTED' };
    }

    return { allowed: true };
  }

  async verifyAccess(params: { mac_address: string; rfid_uid: string }): Promise<any> {
    const { mac_address, rfid_uid } = params;
    const now = new Date();

    try {
      // 1. Resolve Device (Cached)
      const device = await this.getCachedDevice(mac_address);
      if (!device) throw new NotFoundException(`Device ${mac_address} unidentified.`);

      // 2. DETECT JWT (Dynamic QR / Guest Pass)
      if (rfid_uid.length > 50 && rfid_uid.includes('.')) {
        try {
          const payload = this.jwtService.decode(rfid_uid) as any;
          
          if (payload && payload.purpose === 'guest_access') {
            const guest = await this.guestModel.findById(payload.sub).exec();
            if (!guest || guest.status !== 'ACTIVE') {
              await this.handleAccessDenied(null, device, 'GUEST_REVOKED_OR_INACTIVE', now);
              return { command: 'DENY', risk_score: 99, reason: 'GUEST_INVALID' };
            }
            if (now > guest.valid_to || now < guest.valid_from) {
              await this.handleAccessDenied(null, device, 'GUEST_EXPIRED', now);
              return { command: 'DENY', risk_score: 99, reason: 'GUEST_EXPIRED' };
            }
            if (!device.zone || !guest.zone_ids.includes(String(device.zone.id))) {
              await this.handleAccessDenied(null, device, 'GUEST_ZONE_RESTRICTED', now);
              return { command: 'DENY', risk_score: 50, reason: 'ZONE_ACCESS_DENIED' };
            }
            this.processGuestAccessResult(guest, device, 'GRANTED', now).catch(e => {
              this.logger.error('Guest logging failed:', e instanceof Error ? e.stack : String(e));
            });
            return { command: 'OPEN', risk_score: 0, is_guest: true };
          }

          if (payload && (payload.purpose === 'door_access' || payload.purpose === 'door_access_extended')) {
            const user = await this.userRepo.findOne({ 
              where: { id: payload.sub },
              relations: ['roles'] 
            });
            if (!user || user.status !== 'ACTIVE') {
              await this.handleAccessDenied(null, device, 'INVALID_USER_OR_INACTIVE', now);
              return { command: 'DENY', risk_score: 0 };
            }
            return this.evaluateUserAccess(user, device, now);
          }
        } catch (e: any) {
          this.logger.warn(`Failed to decode JWT in verifyAccess: ${e.message}`);
        }
      }

      // 3. Resolve Subject (Cached) - For regular RFID/Cards
      const credential = await this.getCachedCredential(rfid_uid);
      if (!credential || !credential.user) {
        await this.handleAccessDenied(null, device, 'INVALID_CARD', now);
        return { command: 'DENY', risk_score: 0 };
      }

      return this.evaluateUserAccess(credential.user, device, now);

    } catch (dbError: any) {
      if (!(dbError instanceof NotFoundException)) {
        this.logger.error('CRITICAL: Access verification failed. Fail-safe active.', dbError.message);
      } else {
        throw dbError;
      }
      
      const vip = this.emergencyVipMap.get(rfid_uid);
      if (vip) {
        this.logger.warn(`FAIL-SAFE: Emergency Access GRANTED to VIP: ${vip.full_name} (${vip.roles.join('/')})`);
        this.logEmergencyEvent(rfid_uid, mac_address, 'GRANTED_FAILSAFE', vip.full_name);
        return { command: 'OPEN', is_emergency_grant: true, risk_score: 0 };
      }

      this.logger.error(`FAIL-SAFE: Access DENIED to unidentified UID ${rfid_uid} during outage.`);
      this.logEmergencyEvent(rfid_uid, mac_address, 'DENIED_OFFLINE');
      return { command: 'DENY', is_emergency_grant: false, error: 'SYSTEM_OFFLINE' };
    }
  }

  private async evaluateUserAccess(user: User, device: Device, now: Date): Promise<any> {
    const isVip = user.roles?.some(r => ['SUPER_ADMIN', 'SECURITY'].includes(r.role_name));
    if (!isVip && device.zone) {
       const ruleCheck = await this.isAccessAllowedByRules(user, device.zone, now);
       if (!ruleCheck.allowed) {
          await this.handleAccessDenied(user.id, device, ruleCheck.reason || 'RULE_VIOLATION', now);
          return { command: 'DENY', risk_score: 0, reason: ruleCheck.reason };
       }
    }

    const fiveMinutesAgo = new Date(now.getTime() - 300000);
    const recentLogs = await this.accessLogModel
      .find({ user_id: user.id, createdAt: { $gte: fiveMinutesAgo } })
      .select('status createdAt risk_assessment').lean().exec();

    const riskResult = this.riskEngine.calculateRiskScore({ user, device, now, recentLogs: recentLogs as any });

    const status: 'GRANTED' | 'DENIED' = (riskResult.risk_score >= 75) ? 'DENIED' : 'GRANTED';
    const deny_reason = (status === 'DENIED') ? 'HIGH_RISK' : undefined;

    this.processAccessResult(user, device, status, deny_reason, riskResult, now).catch(e => {
      this.logger.error('Non-blocking task failed:', e instanceof Error ? e.stack : String(e));
    });

    return { command: status === 'GRANTED' ? 'OPEN' : 'DENY', risk_score: riskResult.risk_score };
  }

  private logEmergencyEvent(rfid: string, mac: string, result: string, name?: string) {
    const logLine = `[${new Date().toISOString()}] FAIL-SAFE EVENT: RFID=${rfid} MAC=${mac} RESULT=${result} NAME=${name || 'Unknown'}\n`;
    const logPath = path.join(process.cwd(), 'emergency_access.log');
    fs.appendFileSync(logPath, logLine);
  }

  private async handleAccessDenied(userId: string | null, device: Device, reason: string, now: Date) {
    const logDoc = await this.createAccessLog({ user_id: userId, device_id: device.id, zone_id: device.zone?.id ?? null, status: 'DENIED', deny_reason: reason, risk_assessment: null });
    this.alertGateway.broadcastLiveAccess(logDoc);
    this.liveGateway.emitLiveFeed({ user_id: userId, user_name: 'Khách/Lạ', avatar_url: null, device_id: device.id, zone_name: device.zone?.zone_name ?? null, status: 'DENIED', deny_reason: reason, risk_score: 0, timestamp: now.toISOString() });
  }

  private async processAccessResult(user: User, device: Device, status: 'GRANTED' | 'DENIED', deny_reason: string | undefined, riskResult: any, now: Date) {
    const logDoc = await this.createAccessLog({ user_id: user.id, device_id: device.id, zone_id: device.zone?.id ?? null, status, deny_reason, risk_assessment: riskResult });
    this.alertGateway.broadcastLiveAccess(logDoc);
    this.liveGateway.emitLiveFeed({ user_id: user.id, user_name: user.full_name, avatar_url: user.avatar_url, device_id: device.id, zone_name: device.zone?.zone_name ?? null, status, deny_reason, risk_score: riskResult.risk_score, timestamp: now.toISOString() });

    if (riskResult.risk_score >= 75) {
      this.eventEmitter.emit('security.alert', { device_id: device.id, alert_type: 'HIGH_RISK_ACCESS', severity: 'CRITICAL', message: `Phát hiện truy cập rủi ro cao: ${user.full_name}`, description: `Cảnh báo rủi ro cao tại ${device.device_name}.`, status: 'NEW' });
    }
  }

  private async processGuestAccessResult(guest: GuestDocument, device: Device, status: 'GRANTED' | 'DENIED', now: Date) {
    const logDoc = await this.createAccessLog({ 
      user_id: `GUEST:${guest._id}`, 
      device_id: device.id, 
      zone_id: device.zone?.id ?? null, 
      status, 
      metadata: { guest_name: guest.guest_name, sponsor_id: guest.sponsor_id } 
    });
    this.alertGateway.broadcastLiveAccess(logDoc);
    this.liveGateway.emitLiveFeed({ 
      user_id: guest._id.toString(), 
      user_name: `[KHÁCH] ${guest.guest_name}`, 
      avatar_url: null, 
      device_id: device.id, 
      zone_name: device.zone?.zone_name ?? null, 
      status, 
      risk_score: 0, 
      timestamp: now.toISOString() 
    });
  }

  private async createAccessLog(input: any): Promise<AccessLogDocument> {
    const doc = new this.accessLogModel(input);
    return doc.save();
  }

  async getAttendanceReport(userIds?: string[]): Promise<any[]> {
    const pipeline: any[] = [
      { $match: { status: 'GRANTED' } },
      {
        $addFields: {
          day: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
        }
      },
      {
        $group: {
          _id: { user_id: '$user_id', day: '$day' },
          check_in: { $min: '$createdAt' },
          check_out: { $max: '$createdAt' },
          logCount: { $sum: 1 }
        }
      },
      { $sort: { '_id.day': -1 } }
    ];

    if (userIds && userIds.length > 0) {
      pipeline.unshift({ $match: { user_id: { $in: userIds } } });
    }

    const results = await this.accessLogModel.aggregate(pipeline).exec();
    
    // Mixin user basic info from SQL if possible (optimization: fetch all at once)
    const uniqueUserIds = [...new Set(results.map(r => r._id.user_id))];
    const users = await this.userRepo.findByIds(uniqueUserIds);
    const userMap = new Map(users.map(u => [u.id, u.full_name]));

    return results.map(r => ({
      ...r,
      full_name: userMap.get(r._id.user_id) || 'Unknown User',
      totalHours: ((r.check_out.getTime() - r.check_in.getTime()) / 3600000).toFixed(2)
    }));
  }

  async getHeatmapData(): Promise<any[]> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    return this.accessLogModel.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $project: {
          zone_id: 1,
          hour: { $hour: '$createdAt' },
          status: 1
        }
      },
      {
        $group: {
          _id: { zone_id: '$zone_id', hour: '$hour' },
          count: { $sum: 1 },
          deniedCount: { $sum: { $cond: [{ $eq: ['$status', 'DENIED'] }, 1, 0] } }
        }
      },
      {
        $project: {
          zone_id: '$_id.zone_id',
          hour: '$_id.hour',
          count: 1,
          deniedCount: 1,
          risk: { $multiply: ['$deniedCount', 5] } // Weight denial as higher risk
        }
      },
      { $sort: { hour: 1, zone_id: 1 } }
    ]).exec();
  }
  async findUserLogs(userId: string): Promise<any[]> {
    const rawLogs = await this.accessLogModel
      .find({ user_id: userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean()
      .exec();

    // Map zone names for better UX
    const zones = await this.zoneRepo.find();
    const zoneMap = new Map(zones.map(z => [z.id, z.zone_name]));

    return rawLogs.map(log => ({
      ...log,
      zone_name: zoneMap.get(log.zone_id) || `Zone ${log.zone_id}`,
    }));
  }
}
