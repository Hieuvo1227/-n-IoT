import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export type GuestDocument = HydratedDocument<Guest>;

@Schema({
  collection: 'guests',
  timestamps: true,
})
export class Guest {
  @Prop({ type: String, required: true })
  guest_name: string;

  @Prop({ type: String, required: true })
  guest_email: string;

  @Prop({ type: String, required: true })
  sponsor_id: string; // User ID of the sponsor

  @Prop({ type: Date, required: true })
  valid_from: Date;

  @Prop({ type: Date, required: true })
  valid_to: Date;

  @Prop({ type: [String], required: true })
  zone_ids: string[];

  @Prop({
    type: String,
    enum: ['ACTIVE', 'REVOKED', 'EXPIRED'],
    default: 'ACTIVE',
  })
  status: 'ACTIVE' | 'REVOKED' | 'EXPIRED';

  @Prop({ type: String })
  token?: string; // Store the generated JWT token for revocation checks
}

export const GuestSchema = SchemaFactory.createForClass(Guest);
