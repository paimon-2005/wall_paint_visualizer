import type { SchemaOptions } from 'mongoose';

/**
 * Shared schema options: timestamps plus a JSON shape with `id` instead of `_id`.
 * A function, not a constant, so the options fit the document type of each model.
 */
export function baseSchemaOptions<T>(): SchemaOptions<T> {
  return {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform(_doc: unknown, ret: Record<string, unknown>) {
        ret.id = ret._id;
        delete ret._id;
        return ret;
      },
    },
  };
}
