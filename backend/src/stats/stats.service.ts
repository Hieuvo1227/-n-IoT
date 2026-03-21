import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, In } from 'typeorm';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../domain/entities/user.entity';
import { Device } from '../domain/entities/device.entity';
import { Zone } from '../domain/entities/zone.entity';
import { Credential } from '../domain/entities/credential.entity';
import { SecurityAlert } from '../domain/schemas/security-alert.schema';
import { AccessLog } from '../domain/schemas/access-log.schema';

@Injectable()
export class StatsService {
  // Simple in-memory cache for dashboard overview
  private dashboardCache: any = null;
  private cacheTimestamp: number = 0;
  private readonly CACHE_TTL = 60 * 1000; // 60 seconds

  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Device)
    private readonly deviceRepo: Repository<Device>,
    @InjectRepository(Zone)
    private readonly zoneRepo: Repository<Zone>,
    @InjectRepository(Credential)
    private readonly credentialRepo: Repository<Credential>,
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
    
    // Bắt đầu từ 00:00 của 6 ngày trước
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
            day: { $dayOfMonth: "$createdAt" }
          },
          accessCount: {
            $sum: { $cond: [{ $eq: ["$status", "GRANTED"] }, 1, 0] }
          },
          alertCount: {
            $sum: { $cond: [{ $in: ["$status", ["DENIED", "RISK"]] }, 1, 0] }
          }
        }
      },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } }
    ];

    const results = await this.accessLogModel.aggregate(pipeline).exec();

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
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]).exec();

    if (aggregation.length === 0) return [];

    // Selective Mapping: Only fetch names for zones present in logs
    const zoneIds = aggregation.map(item => item._id);
    const zones = await this.zoneRepo.find({
      where: { id: In(zoneIds) },
      select: ['id', 'zone_name']
    });
    
    const zoneMap = new Map(zones.map(z => [z.id, z.zone_name]));

    return aggregation.map(item => ({
      zone: zoneMap.get(item._id) || `Zone ${item._id}`,
      count: item.count,
    }));
  }

  async getOverview(): Promise<any> {
    const now = Date.now();
    if (this.dashboardCache && (now - this.cacheTimestamp < this.CACHE_TTL)) {
      return this.dashboardCache;
    }

    const heartbeatThreshold = new Date(now - 90_000);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    // Using specialized queries for better performance
    const [
      totalUsers, 
      totalDevices, 
      totalZones, 
      onlineDevices, 
      pendingAlerts, 
      todayEntries, 
      trends,
      zoneHeatmap,
      rfidIssued,
      departmentStats,
      recentAlerts
    ] = await Promise.all([
      this.userRepo.countBy({ status: 'ACTIVE' }), // Optimized counting
      this.deviceRepo.count(),
      this.zoneRepo.count(),
      this.deviceRepo.countBy({ last_heartbeat: MoreThan(heartbeatThreshold) }),
      this.alertModel.countDocuments({ status: 'PENDING' }),
      this.accessLogModel.countDocuments({ createdAt: { $gte: todayStart }, status: 'GRANTED' }),
      this.getTrends(),
      this.getZoneHeatmap(),
      // More efficient count for credentials
      this.credentialRepo.countBy({ cred_type: 'RFID', is_active: true }),
      this.userRepo.createQueryBuilder('u')
        .select('u.department', 'name')
        .addSelect('COUNT(u.id)', 'value')
        .where('u.department IS NOT NULL')
        .groupBy('u.department')
        .getRawMany(),
      this.alertModel.find().sort({ createdAt: -1 }).limit(5).select('-__v').lean().exec()
    ]);

    const result = {
      totalUsers,
      totalDevices,
      totalZones,
      onlineDevices,
      pendingAlerts,
      todayEntries,
      recentAlerts,
      trends,
      zoneHeatmap,
      activePersonnel: totalUsers,
      rfidIssued,
      departmentStats,
    };

    this.dashboardCache = result;
    this.cacheTimestamp = now;

    return result;
  }

  async exportAccessLogs(startDate: string, endDate: string): Promise<string> {
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const diffDays = Math.ceil(Math.abs(end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 31) throw new Error('Export limited to 31 days.');

    const logs = await this.accessLogModel
      .find({ createdAt: { $gte: start, $lte: end } })
      .sort({ createdAt: -1 })
      .select('createdAt user_id zone_id status') // Memory optimization: only fetch needed fields
      .lean()
      .exec();

    // Batch mapping for users and zones
    const uniqueUserIds = [...new Set(logs.map(l => l.user_id))];
    const uniqueZoneIds = [...new Set(logs.map(l => l.zone_id))];

    const [users, zones] = await Promise.all([
      this.userRepo.find({ where: { id: In(uniqueUserIds) }, select: ['id', 'full_name'] }),
      this.zoneRepo.find({ where: { id: In(uniqueZoneIds) }, select: ['id', 'zone_name'] })
    ]);

    const userMap = new Map(users.map(u => [u.id, u.full_name]));
    const zoneMap = new Map(zones.map(z => [String(z.id), z.zone_name]));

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
