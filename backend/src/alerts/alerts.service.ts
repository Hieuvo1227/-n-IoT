import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { SecurityAlert, SecurityAlertDocument } from '../domain/schemas/security-alert.schema';

@Injectable()
export class AlertsService {
  constructor(
    @InjectModel(SecurityAlert.name)
    private readonly alertModel: Model<SecurityAlertDocument>,
  ) {}

  async findAll(page: number = 1, limit: number = 10) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.alertModel.find().sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      this.alertModel.countDocuments().exec(),
    ]);

    return {
      items,
      total,
      page,
      pages: Math.ceil(total / limit),
    };
  }

  async resolve(id: string, resolution_note: string, resolved_by: string) {
    const alert = await this.alertModel.findById(id);
    if (!alert) {
      throw new NotFoundException(`Alert with ID ${id} not found`);
    }

    alert.status = 'RESOLVED';
    alert.resolution_note = resolution_note;
    alert.resolved_by = resolved_by;
    return alert.save();
  }
}
