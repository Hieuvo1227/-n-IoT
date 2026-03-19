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
    enum: ['HIGH_RISK_ACCESS', 'DEVICE_OFFLINE', 'FORCED_OPEN'],
    required: true,
  })
  alert_type: 'HIGH_RISK_ACCESS' | 'DEVICE_OFFLINE' | 'FORCED_OPEN';

  @Prop({ type: String, required: true })
  message: string;

  @Prop({
    type: String,
    enum: ['NEW', 'ACKNOWLEDGED', 'RESOLVED'],
    default: 'NEW',
  })
  status: 'NEW' | 'ACKNOWLEDGED' | 'RESOLVED';

  @Prop({ type: String })
  resolution_note?: string;

  @Prop({ type: String })
  resolved_by?: string;

  @Prop({ type: Date })
  createdAt: Date;
}

export const SecurityAlertSchema = SchemaFactory.createForClass(SecurityAlert);

