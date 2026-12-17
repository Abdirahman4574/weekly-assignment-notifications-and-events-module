import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ timestamps: true, versionKey: false })
export class PlatformEvent {
  @Prop({ required: true, trim: true, minlength: 3, maxlength: 120 })
  title: string;

  @Prop({ required: true, trim: true, maxlength: 3000 })
  description: string;

  @Prop({ type: Date, required: true, index: true })
  startsAt: Date;

  @Prop({ type: Date, default: null })
  endsAt?: Date | null;

  @Prop({ trim: true, maxlength: 180, default: '' })
  location: string;

  @Prop({ default: false })
  isOnline: boolean;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Community', default: null, index: true })
  communityId?: Types.ObjectId | null;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  createdBy: Types.ObjectId;
}

export type PlatformEventDocument = HydratedDocument<PlatformEvent>;
export const PlatformEventSchema = SchemaFactory.createForClass(PlatformEvent);
PlatformEventSchema.index({ startsAt: 1, createdAt: -1 });
