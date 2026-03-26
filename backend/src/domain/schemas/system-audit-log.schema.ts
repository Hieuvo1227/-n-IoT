import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SystemAuditLogDocument = HydratedDocument<SystemAuditLog>;

@Schema({ collection: 'admin_audit_logs', timestamps: { createdAt: 'timestamp' } })
export class SystemAuditLog {
  @Prop({ type: String, required: true })
  actor_id: string;

  @Prop({ type: String, required: true })
  actor_name: string;

  @Prop({ type: String, required: true })
  actor_role: string;

  @Prop({ type: String, required: true })
  method: string;

  @Prop({ type: String, required: true })
  endpoint: string;

  @Prop({ type: String })
  action_description: string;

  @Prop({ type: Object })
  payload: any;

  @Prop({ type: Number })
  status_code: number;

  @Prop({ type: String })
  actor_avatar: string;

  @Prop({ type: Date })
  timestamp: Date;
}

export const SystemAuditLogSchema = SchemaFactory.createForClass(SystemAuditLog);

// Compound Indexes for fast chronological lookups
SystemAuditLogSchema.index({ actor_id: 1, timestamp: -1 });
SystemAuditLogSchema.index({ endpoint: 1, timestamp: -1 });
SystemAuditLogSchema.index({ timestamp: -1 });
