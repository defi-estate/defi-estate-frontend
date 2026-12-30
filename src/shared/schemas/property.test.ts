import { describe, expect, it } from 'bun:test';
import { createPropertySchema } from './property';

const valid = {
  name: 'Harbor Lofts',
  description: 'Twelve renovated units near the port.',
  type: 'residential',
  location: { address: 'Rua Augusta 120', city: 'Lisbon', country: 'PT' },
  valuationUsdCents: 150_000_000,
  totalShares: 10_000,
  expectedYieldBps: 650,
};

describe('createPropertySchema', () => {
  it('accepts a valid payload and trims strings', () => {
    const parsed = createPropertySchema.parse({ ...valid, name: '  Harbor Lofts  ' });
    expect(parsed.name).toBe('Harbor Lofts');
  });

  it('rejects fractional cents and shares', () => {
    expect(createPropertySchema.safeParse({ ...valid, valuationUsdCents: 10.5 }).success).toBe(
      false,
    );
    expect(createPropertySchema.safeParse({ ...valid, totalShares: 2.5 }).success).toBe(false);
  });

  it('bounds the expected yield to 0–10000 bps', () => {
    expect(createPropertySchema.safeParse({ ...valid, expectedYieldBps: -1 }).success).toBe(false);
    expect(createPropertySchema.safeParse({ ...valid, expectedYieldBps: 10_001 }).success).toBe(
      false,
    );
    expect(createPropertySchema.safeParse({ ...valid, expectedYieldBps: 10_000 }).success).toBe(
      true,
    );
  });
});
