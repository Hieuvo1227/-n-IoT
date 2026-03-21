import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { EventEmitter2, OnEvent } from '@nestjs/event-emitter';
import { SecurityAlert, SecurityAlertDocument } from '../domain/schemas/security-alert.schema';

@Injectable()
export class AlertsService {
  constructor(
    @InjectModel(SecurityAlert.name)
    private readonly alertModel: Model<SecurityAlertDocument>,
    private readonly eventEmitter: EventEmitter2,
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

  async create(input: Partial<SecurityAlert>) {
    const alert = new this.alertModel(input);
    const saved = await alert.save();

    // Trigger async email if severity is CRITICAL
    if (saved.severity === 'CRITICAL') {
      this.eventEmitter.emit('security.critical', {
        alertTitle: saved.alert_type, // e.g. "HIGH_RISK_ACCESS"
        alertLevel: 'CRITICAL',
        alertDesc: saved.description || 'A critical security event was detected by SAMS Intelligence.',
      });
    }

    return saved;
  }

  async resolve(id: string, status: SecurityAlert['status'], resolution_note: string, resolved_by: string) {
    const alert = await this.alertModel.findById(id);
    if (!alert) {
      throw new NotFoundException(`Alert with ID ${id} not found`);
    }

    alert.status = status;
    alert.resolution_note = resolution_note;
    
    // Only set resolved metadata if moving to final resolution
    if (status === 'RESOLVED' || status === 'FALSE_ALARM') {
      alert.resolved_by = resolved_by;
      alert.resolved_at = new Date();
    }
    
    return alert.save();
  }

  @OnEvent('security.qr.extended')
  async handleExtendedQrRequest(payload: { userId: string; hours: number }) {
    await this.create({
      alert_type: 'LONG_DURATION_QR_REQUESTED',
      severity: 'WARNING',
      device_id: 'SYSTEM',
      message: 'Long-duration QR code requested by user',
      description: `User ID ${payload.userId} requested a long-duration QR code (${payload.hours} hours). Access window is now open for an extended period.`,
      status: 'NEW',
      metadata: {
        userId: payload.userId,
        duration: payload.hours,
      },
    });
  }

  @OnEvent('security.alert')
  async handleSecurityAlert(payload: any) {
    await this.create(payload);
  }
}
