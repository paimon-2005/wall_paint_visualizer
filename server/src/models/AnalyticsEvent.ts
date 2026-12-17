import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

export const ANALYTICS_EVENT_TYPES = [
  'project_created',
  'project_saved',
  'project_deleted',
  'image_exported',
] as const;
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];

export interface IAnalyticsEvent {
  user?: Types.ObjectId | null;
  type: AnalyticsEventType;
  createdAt: Date;
}

const analyticsEventSchema = new Schema<IAnalyticsEvent>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    type: { type: String, enum: ANALYTICS_EVENT_TYPES, required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
);

// The dashboard groups events by type and by day, newest first.
analyticsEventSchema.index({ type: 1, createdAt: -1 });
analyticsEventSchema.index({ createdAt: -1 });

export type AnalyticsEventDocument = HydratedDocument<IAnalyticsEvent>;
export const AnalyticsEvent = model<IAnalyticsEvent>('AnalyticsEvent', analyticsEventSchema);
