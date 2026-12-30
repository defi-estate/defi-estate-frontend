import { z } from 'zod';
import { PROPERTY_TYPES, createPropertySchema, type CreatePropertyInput } from '@/shared';

export interface PropertyFormMessages {
  required: string;
  tooShort: (min: number) => string;
  countryCode: string;
  positive: string;
  wholeNumber: string;
  percent: string;
}

/**
 * What the operator types: dollars and percent as strings, straight from
 * the inputs. `toCreatePropertyInput` converts to the API's cents and bps.
 */
export function createPropertyFormSchema(m: PropertyFormMessages) {
  const required = (max: number, min = 1) =>
    z.string().trim().min(1, m.required).min(min, m.tooShort(min)).max(max);
  const number = z
    .string()
    .trim()
    .min(1, m.required)
    .refine((v) => Number.isFinite(Number(v)), m.positive);

  return z.object({
    name: required(120, 3),
    description: required(5000),
    address: required(200, 3),
    city: required(100, 2),
    country: z
      .string()
      .trim()
      .min(1, m.required)
      .regex(/^[A-Za-z]{2}$/, m.countryCode),
    type: z.enum(PROPERTY_TYPES, { error: () => m.required }),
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
    location: {
      address: values.address,
      city: values.city,
      country: values.country.trim().toUpperCase(),
    },
    type: values.type,
    valuationUsdCents: Math.round(Number(values.valuation) * 100),
    totalShares: Number(values.totalShares),
    expectedYieldBps: Math.round(Number(values.expectedYield) * 100),
  });
}

/** Price of one share in cents, rounded down like the backend, or null until both inputs are usable. */
export function sharePriceCents(valuation: string, totalShares: string): number | null {
  const value = Number(valuation);
  const shares = Number(totalShares);
  if (!valuation || !totalShares || !Number.isFinite(value) || !Number.isInteger(shares)) {
    return null;
  }
  return shares > 0 && value > 0 ? Math.floor(Math.round(value * 100) / shares) : null;
}
