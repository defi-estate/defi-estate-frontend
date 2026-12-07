import { PROPERTY_TYPES, type PropertyType } from '@/shared';

export type SearchParams = Record<string, string | string[] | undefined>;

export interface PropertyFilters {
  page: number;
  city?: string;
  type?: PropertyType;
  /** Minimum yield as typed by the user, in percent (e.g. "6.5"). */
  minYield?: string;
  /** The same minimum converted to basis points for the API. */
  minYieldBps?: number;
}

function first(value: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Parses the property list query string. Invalid values are dropped rather
 * than rejected, so a hand-edited URL still shows results.
 */
export function parsePropertyFilters(params: SearchParams): PropertyFilters {
  const pageNumber = Number(first(params.page));
  const page = Number.isInteger(pageNumber) && pageNumber > 0 ? pageNumber : 1;

  const typeParam = first(params.type);
  const type = PROPERTY_TYPES.find((t) => t === typeParam);

  const minYield = first(params.minYield);
  const minYieldNumber = Number(minYield);
  const validYield =
    minYield !== undefined &&
    Number.isFinite(minYieldNumber) &&
    minYieldNumber >= 0 &&
    minYieldNumber <= 100;

  return {
    page,
    city: first(params.city)?.slice(0, 100),
    type,
    minYield: validYield ? minYield : undefined,
    minYieldBps: validYield ? Math.round(minYieldNumber * 100) : undefined,
  };
}

/** Query string for a filter set, omitting defaults so URLs stay short. */
export function propertyFiltersQuery(filters: Partial<PropertyFilters>): string {
  const params = new URLSearchParams();
  if (filters.city) params.set('city', filters.city);
  if (filters.type) params.set('type', filters.type);
  if (filters.minYield) params.set('minYield', filters.minYield);
  if (filters.page && filters.page > 1) params.set('page', String(filters.page));
  const query = params.toString();
  return query ? `?${query}` : '';
}
