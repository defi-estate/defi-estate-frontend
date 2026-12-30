import { describe, expect, it } from 'bun:test';
import {
  createPropertyFormSchema,
  sharePriceCents,
  toCreatePropertyInput,
  type PropertyFormValues,
} from './property-form';

const schema = createPropertyFormSchema({
  required: 'required',
  tooShort: () => 'short',
  countryCode: 'country',
  positive: 'positive',
  wholeNumber: 'whole',
  percent: 'percent',
});

const values: PropertyFormValues = {
  name: 'Harbor Lofts',
  description: 'Twelve units by the port.',
  address: 'Rua Augusta 120',
  city: 'Lisbon',
  country: 'pt',
  type: 'residential',
  valuation: '1500000.50',
  totalShares: '10000',
  expectedYield: '6.5',
};

function errorFor(field: keyof PropertyFormValues, value: string) {
  const result = schema.safeParse({ ...values, [field]: value });
  return result.success ? null : result.error.flatten().fieldErrors[field]?.[0];
}

describe('property form schema', () => {
  it('accepts valid input', () => {
    expect(schema.safeParse(values).success).toBe(true);
  });

  it('reports field-level messages', () => {
    expect(errorFor('name', '  ')).toBe('required');
    expect(errorFor('name', 'ab')).toBe('short');
    expect(errorFor('country', 'Portugal')).toBe('country');
    expect(errorFor('valuation', '0')).toBe('positive');
    expect(errorFor('totalShares', '10.5')).toBe('whole');
    expect(errorFor('expectedYield', '101')).toBe('percent');
    expect(errorFor('type', '')).toBe('required');
  });
});

describe('toCreatePropertyInput', () => {
  it('converts dollars to cents and percent to basis points', () => {
    expect(toCreatePropertyInput(values)).toMatchObject({
      location: { address: 'Rua Augusta 120', city: 'Lisbon', country: 'PT' },
      valuationUsdCents: 150_000_050,
      totalShares: 10_000,
      expectedYieldBps: 650,
    });
  });
});

describe('sharePriceCents', () => {
  it('divides valuation by shares', () => {
    expect(sharePriceCents('1000', '8')).toBe(12_500);
  });

  it('rounds down, like the backend', () => {
    expect(sharePriceCents('10', '3')).toBe(333);
    expect(sharePriceCents('20', '3')).toBe(666);
  });

  it('returns null for incomplete or invalid input', () => {
    expect(sharePriceCents('', '8')).toBeNull();
    expect(sharePriceCents('1000', '0')).toBeNull();
    expect(sharePriceCents('1000', '2.5')).toBeNull();
    expect(sharePriceCents('abc', '8')).toBeNull();
  });
});
