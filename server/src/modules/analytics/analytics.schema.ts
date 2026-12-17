import { z } from 'zod';

// Clients may only report exports: project events are recorded by the API itself.
export const trackEventSchema = z.object({
  type: z.enum(['image_exported']),
});

export type TrackEventInput = z.infer<typeof trackEventSchema>;
