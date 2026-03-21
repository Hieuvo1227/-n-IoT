import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ShiftLogDocument = HydratedDocument<ShiftLog>;

@Schema({
  collection: 'shift_logs',
  timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
})
export class ShiftLog {
  @Prop({ type: String, required: true })
  handover_by_id: string;

  @Prop({ type: String, required: true })
  handover_by_name: string;

  @Prop({ type: String })
  takeover_by_id?: string;

  @Prop({ type: String })
  takeover_by_name?: string;

  @Prop({ type: Date, required: true })
  shift_start: Date;

  @Prop({ type: Date, required: true })
  shift_end: Date;

  // Snapshot of data during the shift
  @Prop({
    type: {
      total_access: { type: Number, default: 0 },
      total_alerts: { type: Number, default: 0 },
      unresolved_alerts: { type: Number, default: 0 },
    },
  })
  stats: {
    total_access: number;
    total_alerts: number;
    unresolved_alerts: number;
  };

  @Prop({ type: String, required: true })
  equipment_status: string;

  @Prop({ type: String })
  handover_notes?: string;

  @Prop({
    type: String,
    enum: ['PENDING_TAKEOVER', 'COMPLETED'],
    default: 'PENDING_TAKEOVER',
  })
  status: 'PENDING_TAKEOVER' | 'COMPLETED';

  @Prop({ type: Date })
  takeover_at?: Date;

  @Prop({ type: Date })
  createdAt: Date;
  
  @Prop({ type: Date })
  updatedAt: Date;
}

export const ShiftLogSchema = SchemaFactory.createForClass(ShiftLog);

// Indexing for fast retrieval of latest shifts
ShiftLogSchema.index({ createdAt: -1 });
ShiftLogSchema.index({ status: 1 });
