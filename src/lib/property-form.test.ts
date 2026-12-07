import { describe, expect, it } from 'bun:test';
import {
  createPropertyFormSchema,
  sharePriceCents,
  toCreatePropertyInput,
  type PropertyFormValues,
} from './property-form';

const schema = createPropertyFormSchema({
  required: 'required',
  positive: 'positive',
  wholeNumber: 'whole',
  percent: 'percent',
});

const values: PropertyFormValues = {
  name: 'Harbor Lofts',
  description: 'Twelve units by the port.',
  location: 'Lisbon',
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
    expect(errorFor('valuation', '0')).toBe('positive');
    expect(errorFor('totalShares', '10.5')).toBe('whole');
    expect(errorFor('expectedYield', '101')).toBe('percent');
    expect(errorFor('type', '')).toBe('required');
  });
});

describe('toCreatePropertyInput', () => {
  it('converts dollars to cents and percent to basis points', () => {
    expect(toCreatePropertyInput(values)).toMatchObject({
      valuation: 150_000_050,
      totalShares: 10_000,
      expectedYieldBps: 650,
    });
  });
});

describe('sharePriceCents', () => {
  it('divides valuation by shares', () => {
    expect(sharePriceCents('1000', '8')).toBe(12_500);
  });

  it('returns null for incomplete or invalid input', () => {
    expect(sharePriceCents('', '8')).toBeNull();
    expect(sharePriceCents('1000', '0')).toBeNull();
    expect(sharePriceCents('1000', '2.5')).toBeNull();
    expect(sharePriceCents('abc', '8')).toBeNull();
  });
});
