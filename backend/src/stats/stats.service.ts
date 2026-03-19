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

  async getZoneHeatmap(): Promise<{ zone: string; count: number }[]> {
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const aggregation = await this.accessLogModel.aggregate([
      { $match: { createdAt: { $gte: twentyFourHoursAgo }, zone_id: { $ne: null } } },
      { $group: { _id: '$zone_id', count: { $sum: 1 } } },
    ]).exec();

    if (aggregation.length === 0) return [];

    // Map IDs to Names from Postgres
    const zones = await this.zoneRepo.find();
    const zoneMap = new Map(zones.map(z => [z.id, z.zone_name]));

    return aggregation.map(item => ({
      zone: zoneMap.get(item._id) || 'Unknown Zone',
      count: item.count,
    }));
  }

  async getOverview(): Promise<{
    totalUsers: number;
    totalDevices: number;
    totalZones: number;
    onlineDevices: number;
    pendingAlerts: number;
    todayEntries: number;
    recentAlerts: SecurityAlert[];
    trends: { name: string; access: number; alerts: number }[];
    zoneHeatmap: { zone: string; count: number }[];
    activePersonnel: number;
    rfidIssued: number;
    departmentStats: { name: string; value: number }[];
  }> {
    // Thiết bị online: heartbeat gửi lên hệ thống trong vòng 90 giây gần nhất
    const heartbeatThreshold = new Date(Date.now() - 90_000);

    // Hôm nay: tính tổng log từ 00:00 cho đến hiện tại
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [
      totalUsers, 
      totalDevices, 
      totalZones, 
      onlineDevices, 
      pendingAlerts, 
      todayEntries, 
      trends,
      zoneHeatmap,
      activePersonnel,
      rfidIssued,
      departmentStats
    ] = await Promise.all([
      this.userRepo.count({ where: { status: 'ACTIVE' } }),
      this.deviceRepo.count(),
      this.zoneRepo.count(),
      this.deviceRepo.count({ where: { last_heartbeat: MoreThan(heartbeatThreshold) } }),
      this.alertModel.countDocuments({ status: 'PENDING' }),
      this.accessLogModel.countDocuments({ createdAt: { $gte: todayStart }, status: 'GRANTED' }),
      this.getTrends(),
      this.getZoneHeatmap(),
      // Thống kê nhân sự nâng cao
      this.userRepo.count({ where: { status: 'ACTIVE' } }),
      this.userRepo.createQueryBuilder('user')
        .where('user.rfid_uid IS NOT NULL')
        .getCount(),
      this.userRepo.createQueryBuilder('user')
        .select('user.department', 'name')
        .addSelect('COUNT(user.id)', 'value')
        .groupBy('user.department')
        .getRawMany()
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
      zoneHeatmap,
      activePersonnel,
      rfidIssued,
      departmentStats,
    };
  }

  async exportAccessLogs(startDate: string, endDate: string): Promise<string> {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 31) {
      throw new Error('Chỉ được xuất dữ liệu tối đa trong vòng 31 ngày.');
    }

    const logs = await this.accessLogModel
      .find({
        createdAt: { $gte: start, $lte: end }
      })
      .sort({ createdAt: -1 })
      .lean()
      .exec();

    // Lấy mapping từ Postgres để hiển thị tên thân thiện
    const [users, zones] = await Promise.all([
      this.userRepo.find({ select: ['id', 'full_name'] }),
      this.zoneRepo.find({ select: ['id', 'zone_name'] })
    ]);

    const userMap = new Map(users.map(u => [u.id, u.full_name]));
    const zoneMap = new Map(zones.map(z => [String(z.id), z.zone_name]));

    // Sinh nội dung CSV
    const header = 'Timestamp,Employee,Zone,Status\n';
    const rows = logs.map(log => {
      const time = log.createdAt.toISOString();
      const userName = userMap.get(log.user_id) || 'Unknown User';
      const zoneName = zoneMap.get(String(log.zone_id)) || 'Unknown Zone';
      return `${time},"${userName}","${zoneName}","${log.status}"`;
    }).join('\n');

    return header + rows;
  }
}
