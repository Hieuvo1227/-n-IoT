// Service AccessControl thực hiện verifyAccess(mac_address, rfid_uid),
// gọi RiskEngine để tính risk_score và lưu kết quả vào MongoDB (AccessLog).
// Sau mỗi lần kiểm tra, phát sự kiện live-feed (và critical-alert nếu HIGH RISK) qua WebSocket.

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Repository } from 'typeorm';
import { Device } from '../domain/entities/device.entity';
import { Credential } from '../domain/entities/credential.entity';
import { User } from '../domain/entities/user.entity';
import { Zone } from '../domain/entities/zone.entity';
import { AccessLog, AccessLogDocument } from '../domain/schemas/access-log.schema';
import { RiskEngineService } from './risk-engine.service';
import { LiveGateway } from '../live/live.gateway';
import { AlertWebsocketGateway } from '../websocket/alert.gateway';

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
      device_id: device.id,
      zone_name: device.zone?.zone_name ?? null,
      status,
      deny_reason,
      risk_score: riskResult.risk_score,
      timestamp: now.toISOString(),
    });

    // 7. Nếu HIGH RISK → phát thêm critical-alert
    if (riskResult.risk_score >= 75) {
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
}
