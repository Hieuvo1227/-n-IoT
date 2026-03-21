import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ShiftLog, ShiftLogDocument } from '../domain/schemas/shift-log.schema';
import { SecurityAlert, SecurityAlertDocument } from '../domain/schemas/security-alert.schema';
import { AccessLog, AccessLogDocument } from '../domain/schemas/access-log.schema';
import { UsersService } from '../users/users.service';

@Injectable()
export class ShiftsService {
  constructor(
    @InjectModel(ShiftLog.name) private readonly shiftModel: Model<ShiftLogDocument>,
    @InjectModel(SecurityAlert.name) private readonly alertModel: Model<SecurityAlertDocument>,
    @InjectModel(AccessLog.name) private readonly accessModel: Model<AccessLogDocument>,
    private readonly usersService: UsersService,
  ) {}

  async getHandoverStats() {
    // Determine when the current shift started (last handover completion time)
    const lastShift = await this.shiftModel.findOne({ status: 'COMPLETED' }).sort({ takeover_at: -1 }).exec();
    
    // Default to 12 hours ago if no previous shift found
    const shiftStart = lastShift?.takeover_at || new Date(Date.now() - 12 * 60 * 60 * 1000);
    const shiftEnd = new Date();

    const [total_access, total_alerts, unresolved_alerts] = await Promise.all([
      this.accessModel.countDocuments({ createdAt: { $gte: shiftStart, $lte: shiftEnd } }).exec(),
      this.alertModel.countDocuments({ createdAt: { $gte: shiftStart, $lte: shiftEnd } }).exec(),
      this.alertModel.countDocuments({ 
        createdAt: { $gte: shiftStart, $lte: shiftEnd },
        status: { $in: ['NEW', 'ACKNOWLEDGED'] } 
      }).exec()
    ]);

    return {
      shift_start: shiftStart,
      shift_end: shiftEnd,
      stats: {
        total_access,
        total_alerts,
        unresolved_alerts
      }
    };
  }

  async createHandover(userId: string, equipment_status: string, handover_notes?: string) {
    const activeHandover = await this.shiftModel.findOne({ status: 'PENDING_TAKEOVER' });
    if (activeHandover) {
      throw new BadRequestException('A handover is already pending takeover. Please cancel it or have the next guard receive it.');
    }

    const startInfo = await this.getHandoverStats();
    const user = await this.usersService.findOne(userId);
    if (!user) throw new NotFoundException('User not found');

    const shiftLog = new this.shiftModel({
      handover_by_id: user.id,
      handover_by_name: user.full_name,
      shift_start: startInfo.shift_start,
      shift_end: startInfo.shift_end,
      stats: startInfo.stats,
      equipment_status,
      handover_notes,
      status: 'PENDING_TAKEOVER',
    });

    return shiftLog.save();
  }

  async takeover(shiftId: string, userId: string) {
    const shiftLog = await this.shiftModel.findById(shiftId);
    if (!shiftLog) throw new NotFoundException('Shift handover log not found');
    if (shiftLog.status === 'COMPLETED') throw new BadRequestException('Shift already taken over');

    const user = await this.usersService.findOne(userId);
    if (!user) throw new NotFoundException('User not found');

    shiftLog.takeover_by_id = user.id;
    shiftLog.takeover_by_name = user.full_name;
    shiftLog.status = 'COMPLETED';
    shiftLog.takeover_at = new Date();

    return shiftLog.save();
  }

  async getShiftHistory(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.shiftModel.find().sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      this.shiftModel.countDocuments().exec(),
    ]);

    return {
      items,
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }
}
