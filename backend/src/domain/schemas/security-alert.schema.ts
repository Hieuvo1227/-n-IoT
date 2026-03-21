// Mongoose schema SecurityAlert ánh xạ collection security_alerts trong MongoDB, lưu cảnh báo an ninh.

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SecurityAlertDocument = HydratedDocument<SecurityAlert>;

@Schema({
  collection: 'security_alerts',
  timestamps: { createdAt: 'createdAt' },
})
export class SecurityAlert {
  @Prop({ type: String, required: true })
  device_id: string;

  @Prop({
    type: String,
    enum: ['HIGH_RISK_ACCESS', 'DEVICE_OFFLINE', 'FORCED_OPEN', 'LONG_DURATION_QR_REQUESTED'],
    required: true,
  })
  alert_type: 'HIGH_RISK_ACCESS' | 'DEVICE_OFFLINE' | 'FORCED_OPEN' | 'LONG_DURATION_QR_REQUESTED';

  @Prop({ type: String, required: true })
  message: string;

  @Prop({ type: String })
  description?: string;

  @Prop({
    type: String,
    enum: ['CRITICAL', 'WARNING', 'INFO'],
    default: 'INFO',
  })
  severity: 'CRITICAL' | 'WARNING' | 'INFO';

  @Prop({
    type: String,
    enum: ['NEW', 'ACKNOWLEDGED', 'RESOLVED', 'FALSE_ALARM', 'ESCALATED'],
    default: 'NEW',
  })
  status: 'NEW' | 'ACKNOWLEDGED' | 'RESOLVED' | 'FALSE_ALARM' | 'ESCALATED';

  @Prop({ type: String })
  resolution_note?: string;

  @Prop({ type: String })
  resolved_by?: string;

  @Prop({ type: Date })
  resolved_at?: Date;

  @Prop({ type: Object })
  metadata?: Record<string, any>;

  @Prop({ type: String })
  snapshot_url?: string;

  @Prop({ type: Date })
  createdAt: Date;
}

export const SecurityAlertSchema = SchemaFactory.createForClass(SecurityAlert);

