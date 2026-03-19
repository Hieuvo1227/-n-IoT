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

  @Prop({ type: Object })
  payload: any;

  @Prop({ type: Number })
  status_code: number;

  @Prop({ type: Date })
  timestamp: Date;
}

export const SystemAuditLogSchema = SchemaFactory.createForClass(SystemAuditLog);
