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
   * Tổng hợp hoạt động truy cập theo sự kiện cá nhân trong tháng.
   * Lấy danh sách toàn bộ User và group số lượng log từ MongoDB cho từng User.
   */
  async getSummary(month?: string, departmentFilter?: string): Promise<any[]> {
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

    // 1. Get all relevant users
    let users = await this.userRepo.find({
      select: ['id', 'email', 'full_name', 'employee_code', 'department', 'status'],
    });

    if (departmentFilter && departmentFilter !== 'ALL') {
      users = users.filter(u => u.department === departmentFilter);
    }

    // 2. Aggregate logs per user_id natively in MongoDB
    const userStats = await this.accessLogModel.aggregate([
      { 
        $match: { 
          createdAt: { $gte: startDate, $lte: endDate }, 
          user_id: { $ne: null } 
        } 
      },
      {
        $group: {
          _id: '$user_id',
          granted: { $sum: { $cond: [{ $eq: ['$status', 'GRANTED'] }, 1, 0] } },
          denied: { $sum: { $cond: [{ $in: ['$status', ['DENIED', 'RISK']] }, 1, 0] } },
        },
      },
    ]);

    // 3. Merge data
    const reportData = users.map(user => {
      const stats = userStats.find(s => s._id === user.id) || { granted: 0, denied: 0 };
      return {
        id: user.id,
        code: user.employee_code || 'N/A',
        name: user.full_name || user.email,
        department: user.department || 'N/A',
        role: user.roles?.map((r: any) => r.role_name).join('/') || 'USER',
        status: user.status,
        granted: stats.granted,
        denied: stats.denied,
        total: stats.granted + stats.denied,
      };
    });

    return reportData;
  }

  /**
   * Xuất báo cáo CSV tổng hợp theo tháng/phòng ban.
   */
  async exportCsv(month?: string, departmentFilter?: string): Promise<string> {
    const data = await this.getSummary(month, departmentFilter);

    const header = 'Mã NV,Họ Tên,Phòng Ban,Vai Trò,Trạng Thái,Lượt Hợp Lệ,Lượt Từ Chối,Tổng Lượt\n';
    const rows = data.map(u => [
      u.code,
      `"${u.name}"`, // Quote to handle commas in names if any
      `"${u.department}"`,
      u.role,
      u.status,
      u.granted,
      u.denied,
      u.total,
    ].join(','));

    return header + rows.join('\n');
  }
}
