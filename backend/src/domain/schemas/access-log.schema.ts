// Mongoose schema AccessLog ánh xạ collection access_logs trong MongoDB, lưu lịch sử truy cập.

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AccessLogDocument = HydratedDocument<AccessLog>;

@Schema({ collection: 'access_logs', timestamps: { createdAt: 'createdAt' } })
export class AccessLog {
  @Prop({ type: String, required: true })
  user_id: string;

  @Prop({ type: String, required: true })
  device_id: string;

  @Prop({ type: Number, required: true })
  zone_id: number;

  @Prop({ type: String, enum: ['GRANTED', 'DENIED'], required: true })
  status: 'GRANTED' | 'DENIED';

  @Prop({ type: String })
  deny_reason?: string;

  @Prop({
    type: {
      risk_score: { type: Number },
      risk_level: { type: String },
      factors: { type: [Object] },
    },
  })
  risk_assessment?: {
    risk_score?: number;
    risk_level?: string;
    factors?: Record<string, any>[];
  };

  @Prop({ type: Date })
  createdAt: Date;
}

export const AccessLogSchema = SchemaFactory.createForClass(AccessLog);

// Compound Indexes for optimized dashboard queries
AccessLogSchema.index({ zone_id: 1, createdAt: -1 });
AccessLogSchema.index({ user_id: 1, createdAt: -1 });
AccessLogSchema.index({ status: 1, createdAt: -1 });
AccessLogSchema.index({ createdAt: -1 }); // Global chrono sort

// Automatic 90-day retention policy (TTL Index)
AccessLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });


