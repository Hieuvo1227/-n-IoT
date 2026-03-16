// Service RiskEngine tính toán điểm rủi ro (risk_score) cho mỗi lần quẹt thẻ dựa trên thời gian, tần suất và mức rủi ro của zone.

import { Injectable } from '@nestjs/common';
import { AccessLog } from '../domain/schemas/access-log.schema';
import { User } from '../domain/entities/user.entity';
import { Device } from '../domain/entities/device.entity';

@Injectable()
export class RiskEngineService {
  // Tính điểm rủi ro 0-100 dựa vào user, device, thời gian hiện tại và các log gần đây.
  calculateRiskScore(options: {
    user: User;
    device: Device;
    now: Date;
    recentLogs: AccessLog[];
  }): {
    risk_score: number;
    risk_level: 'LOW' | 'MEDIUM' | 'HIGH';
    factors: { type: string; score: number; detail?: string }[];
  } {
    const { device, now, recentLogs } = options;

    let riskScore = 0;
    const factors: { type: string; score: number; detail?: string }[] = [];

    // Time Anomaly Factor: ngoài khung 08:00 - 18:00 cộng 40 điểm.
    const hour = now.getHours();
    if (hour < 8 || hour >= 18) {
      riskScore += 40;
      factors.push({
        type: 'TIME_ANOMALY',
        score: 40,
        detail: `Access at hour ${hour} outside 08:00-18:00`,
      });
    }

    // Frequency Factor: nếu >3 lần truy cập trong 5 phút gần nhất thì cộng 50 điểm.
    if (recentLogs.length > 3) {
      riskScore += 50;
      factors.push({
        type: 'HIGH_FREQUENCY',
        score: 50,
        detail: `Recent attempts in last 5 minutes: ${recentLogs.length}`,
      });
    }

    // Zone Risk Factor: nếu zone có risk_level = 'HIGH' cộng 20 điểm.
    const zoneRiskLevel = (device.zone?.risk_level || 'LOW').toUpperCase();
    if (zoneRiskLevel === 'HIGH') {
      riskScore += 20;
      factors.push({
        type: 'ZONE_HIGH_RISK',
        score: 20,
        detail: 'Device is in HIGH risk zone',
      });
    }

    let risk_level: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
    if (riskScore >= 75) {
      risk_level = 'HIGH';
    } else if (riskScore >= 40) {
      risk_level = 'MEDIUM';
    }

    return {
      risk_score: riskScore,
      risk_level,
      factors,
    };
  }
}

