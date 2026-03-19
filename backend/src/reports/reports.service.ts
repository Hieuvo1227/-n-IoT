import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User } from '../domain/entities/user.entity';
import { AccessLog } from '../domain/schemas/access-log.schema';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectModel('AccessLog')
    private readonly accessLogModel: Model<AccessLog>,
  ) {}

  /**
   * Tổng hợp hoạt động truy cập theo tháng.
   * Trả về: tổng nhân sự, số lần vào/từ chối trong tháng, top zones.
   */
  async getSummary(month?: string): Promise<any> {
    // Xác định khoảng thời gian
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    if (month) {
      // Format: YYYY-MM
      const [year, m] = month.split('-').map(Number);
      startDate = new Date(year, m - 1, 1);
      endDate = new Date(year, m, 0, 23, 59, 59);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    }

    const [totalUsers, totalGranted, totalDenied] = await Promise.all([
      this.userRepo.count(),
      this.accessLogModel.countDocuments({
        createdAt: { $gte: startDate, $lte: endDate },
        status: 'GRANTED',
      }),
      this.accessLogModel.countDocuments({
        createdAt: { $gte: startDate, $lte: endDate },
        status: 'DENIED',
      }),
    ]);

    // Xu hướng theo ngày trong tháng
    const dailyTrend: any[] = await this.accessLogModel.aggregate([
      { $match: { createdAt: { $gte: startDate, $lte: endDate } } },
      {
        $group: {
          _id: { $dayOfMonth: '$createdAt' },
          granted: { $sum: { $cond: [{ $eq: ['$status', 'GRANTED'] }, 1, 0] } },
          denied: { $sum: { $cond: [{ $eq: ['$status', 'DENIED'] }, 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    return {
      period: month || `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
      totalUsers,
      totalGranted,
      totalDenied,
      accessRate: totalGranted + totalDenied > 0
        ? Math.round((totalGranted / (totalGranted + totalDenied)) * 100)
        : 0,
      dailyTrend: dailyTrend.map(d => ({
        day: d._id,
        granted: d.granted,
        denied: d.denied,
      })),
    };
  }

  /**
   * Xuất dữ liệu access log ra CSV cho tháng.
   */
  async exportCsv(month?: string): Promise<string> {
    const now = new Date();
    let startDate: Date;
    let endDate: Date;

    if (month) {
      const [year, m] = month.split('-').map(Number);
      startDate = new Date(year, m - 1, 1);
      endDate = new Date(year, m, 0, 23, 59, 59);
    } else {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    }

    const logs = await this.accessLogModel
      .find({ createdAt: { $gte: startDate, $lte: endDate } })
      .sort({ createdAt: -1 })
      .limit(5000)
      .lean()
      .exec();

    const header = 'Thời gian,User ID,Zone ID,Device ID,Trạng thái,Lý do từ chối,Risk Score\n';
    const rows = logs.map(l => [
      new Date((l as any).createdAt).toLocaleString('vi-VN'),
      l.user_id || 'N/A',
      l.zone_id || 'N/A',
      l.device_id || 'N/A',
      l.status,
      l.deny_reason || '',
      l.risk_assessment?.risk_score ?? 0,
    ].join(','));

    return header + rows.join('\n');
  }
}
