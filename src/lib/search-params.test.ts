import { describe, expect, it } from 'bun:test';
import { parsePropertyFilters, propertyFiltersQuery } from './search-params';

describe('parsePropertyFilters', () => {
  it('defaults to page 1 with no filters', () => {
    expect(parsePropertyFilters({})).toEqual({
      page: 1,
      city: undefined,
      type: undefined,
      minYield: undefined,
      minYieldBps: undefined,
    });
  });

  it('converts the minimum yield from percent to basis points', () => {
    const filters = parsePropertyFilters({ minYield: '6.5' });
    expect(filters.minYield).toBe('6.5');
    expect(filters.minYieldBps).toBe(650);
  });

  it('drops invalid values instead of failing', () => {
    const filters = parsePropertyFilters({ page: '-3', type: 'castle', minYield: 'lots' });
    expect(filters.page).toBe(1);
    expect(filters.type).toBeUndefined();
    expect(filters.minYieldBps).toBeUndefined();
  });

  it('takes the first value of repeated params and trims', () => {
    const filters = parsePropertyFilters({ city: ['  Lisbon ', 'Porto'], type: 'land', page: '3' });
    expect(filters).toMatchObject({ city: 'Lisbon', type: 'land', page: 3 });
  });
});

describe('propertyFiltersQuery', () => {
  it('omits empty filters and page 1', () => {
    expect(propertyFiltersQuery({ page: 1 })).toBe('');
  });

  it('serializes filters and later pages', () => {
    expect(propertyFiltersQuery({ city: 'Lisbon', minYield: '5', page: 2 })).toBe(
      '?city=Lisbon&minYield=5&page=2',
    );
  });
});
