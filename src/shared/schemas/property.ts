import { z } from 'zod';
import { PROPERTY_TYPES } from '../types/property';

/** Body of `POST /properties`. Must match createPropertySchema in the backend. */
export const createPropertySchema = z.object({
  name: z.string().trim().min(3).max(120),
  description: z.string().trim().max(5000).default(''),
  type: z.enum(PROPERTY_TYPES),
  location: z.object({
    address: z.string().trim().min(3).max(200),
    city: z.string().trim().min(2).max(100),
    country: z.string().trim().length(2, 'Use an ISO 3166-1 alpha-2 country code'),
  }),
  valuationUsdCents: z.number().int().positive(),
  totalShares: z.number().int().positive().max(1_000_000_000),
  expectedYieldBps: z.number().int().min(0).max(10_000),
  imageUrl: z.string().url().nullable().default(null),
});
export type CreatePropertyInput = z.infer<typeof createPropertySchema>;
