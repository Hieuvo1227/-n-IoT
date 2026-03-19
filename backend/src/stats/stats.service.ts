import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../domain/entities/user.entity';
import { Device } from '../domain/entities/device.entity';
import { Zone } from '../domain/entities/zone.entity';
import { SecurityAlert } from '../domain/schemas/security-alert.schema';
import { AccessLog } from '../domain/schemas/access-log.schema';

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Device)
    private readonly deviceRepo: Repository<Device>,
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
    @InjectModel('SecurityAlert')
    private readonly alertModel: Model<SecurityAlert>,
    @InjectModel('AccessLog')
    private readonly accessLogModel: Model<AccessLog>,
  ) {}

  /**
   * Lấy xu hướng truy cập 7 ngày gần nhất từ MongoDB dùng Aggregation Pipeline tốc độ cao
   */
  async getTrends(): Promise<{ name: string; access: number; alerts: number }[]> {
    const dayLabels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
    
    // Bắt đầu từ 00:00 của 6 ngày trước (tổng cộng 7 ngày kể cả hôm nay)
    const startTime = new Date();
    startTime.setDate(startTime.getDate() - 6);
    startTime.setHours(0, 0, 0, 0);

    const pipeline: any[] = [
      {
        $match: {
          createdAt: { $gte: startTime }
        }
      },
      {
        $group: {
          _id: { 
            year: { $year: "$createdAt" }, 
            month: { $month: "$createdAt" }, 
            day: { $dayOfMonth: "$createdAt" },
            dayOfWeek: { $dayOfWeek: "$createdAt" } // 1 is Sunday
          },
          accessCount: {
            $sum: { $cond: [{ $eq: ["$status", "GRANTED"] }, 1, 0] }
          },
          alertCount: {
            $sum: { $cond: [{ $in: ["$status", ["DENIED", "RISK"]] }, 1, 0] }
          }
        }
      }
    ];

    const results = await this.accessLogModel.aggregate(pipeline).exec();

    // Map kết quả về mảng 7 ngày liên tiếp để các ngày không có data trả về 0 thay vì mất tích
    const daysMap = new Map();
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
      daysMap.set(key, { name: dayLabels[d.getDay()], access: 0, alerts: 0 });
    }

    results.forEach(r => {
      const key = `${r._id.year}-${r._id.month}-${r._id.day}`;
      if (daysMap.has(key)) {
         const dayObj = daysMap.get(key);
         dayObj.access = r.accessCount;
         dayObj.alerts = r.alertCount;
      }
    });

    return Array.from(daysMap.values());
  }

  async getOverview() {
    // Thiết bị online: heartbeat gửi lên hệ thống trong vòng 90 giây gần nhất
    const heartbeatThreshold = new Date(Date.now() - 90_000);

    // Hôm nay: tính tổng log từ 00:00 cho đến hiện tại
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [totalUsers, totalDevices, totalZones, onlineDevices, pendingAlerts, todayEntries, trends] = await Promise.all([
      this.userRepo.count({ where: { status: 'ACTIVE' } }),
      this.deviceRepo.count(),
      this.zoneRepo.count(),
      this.deviceRepo.count({ where: { last_heartbeat: MoreThan(heartbeatThreshold) } }),
      this.alertModel.countDocuments({ status: 'PENDING' }),
      this.accessLogModel.countDocuments({ createdAt: { $gte: todayStart }, status: 'GRANTED' }),
      this.getTrends(),
    ]);

    // Lấy 5 cảnh báo gần nhất để hiển thị trực tiếp lên Dashboard
    const recentAlerts = await this.alertModel
      .find()
      .sort({ createdAt: -1 })
      .limit(5)
      .exec();

    return {
      totalUsers,
      totalDevices,
      totalZones,
      onlineDevices,
      pendingAlerts,
      todayEntries,
      recentAlerts,
      trends,
    };
  }
}
