import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { baseSchemaOptions } from '../utils/modelOptions';

export const FEEDBACK_STATUSES = ['new', 'reviewed', 'resolved'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

export interface IFeedback {
  user: Types.ObjectId;
  message: string;
  rating: number;
  status: FeedbackStatus;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedback>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
    rating: { type: Number, required: true, min: 1, max: 5 },
    status: { type: String, enum: FEEDBACK_STATUSES, default: 'new', required: true },
  },
  baseSchemaOptions<IFeedback>(),
);

// The admin inbox is filtered by status and sorted newest first; a user sees only their own.
feedbackSchema.index({ status: 1, createdAt: -1 });
feedbackSchema.index({ user: 1, createdAt: -1 });

export type FeedbackDocument = HydratedDocument<IFeedback>;
export const Feedback = model<IFeedback>('Feedback', feedbackSchema);
