import { z } from 'zod';
import { PROPERTY_TYPES, createPropertySchema, type CreatePropertyInput } from '@/shared';

export interface PropertyFormMessages {
  required: string;
  positive: string;
  wholeNumber: string;
  percent: string;
}

/**
 * What the operator types: dollars and percent as strings, straight from
 * the inputs. `toCreatePropertyInput` converts to the API's cents and bps.
 */
export function createPropertyFormSchema(m: PropertyFormMessages) {
  const required = (max: number) => z.string().trim().min(1, m.required).max(max);
  const number = z
    .string()
    .trim()
    .min(1, m.required)
    .refine((v) => Number.isFinite(Number(v)), m.positive);

  return z.object({
    name: required(200),
    description: required(5000),
    location: required(500),
    type: z.enum(PROPERTY_TYPES, { errorMap: () => ({ message: m.required }) }),
    valuation: number.refine((v) => Number(v) > 0, m.positive),
    totalShares: number
      .refine((v) => Number(v) > 0, m.positive)
      .refine((v) => Number.isInteger(Number(v)), m.wholeNumber),
    expectedYield: number.refine((v) => Number(v) >= 0 && Number(v) <= 100, m.percent),
  });
}

export type PropertyFormValues = z.input<ReturnType<typeof createPropertyFormSchema>>;

export function toCreatePropertyInput(values: PropertyFormValues): CreatePropertyInput {
  return createPropertySchema.parse({
    name: values.name,
    description: values.description,
    location: values.location,
    type: values.type,
    valuation: Math.round(Number(values.valuation) * 100),
    totalShares: Number(values.totalShares),
    expectedYieldBps: Math.round(Number(values.expectedYield) * 100),
  });
}

/** Price of one share in cents, or null until both inputs are usable. */
export function sharePriceCents(valuation: string, totalShares: string): number | null {
  const value = Number(valuation);
  const shares = Number(totalShares);
  if (!valuation || !totalShares || !Number.isFinite(value) || !Number.isInteger(shares)) {
    return null;
  }
  return shares > 0 && value > 0 ? Math.round((value * 100) / shares) : null;
}
