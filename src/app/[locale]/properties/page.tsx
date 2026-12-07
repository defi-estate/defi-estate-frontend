import type { Metadata } from 'next';
import { getLocale, getTranslations, setRequestLocale } from 'next-intl/server';
import { ChevronLeft, ChevronRight, SearchX } from 'lucide-react';
import { PropertyCard } from '@/components/property/PropertyCard';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Input, Select } from '@/components/ui/Input';
import { DEFAULT_PAGE_SIZE, listProperties } from '@/services/api';
import { PROPERTY_TYPES } from '@/shared';
import {
  parsePropertyFilters,
  propertyFiltersQuery,
  type SearchParams,
} from '@/lib/search-params';

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<SearchParams>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'properties' });
  return { title: t('title'), description: t('subtitle') };
}

export default async function PropertiesPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations('properties');
  const tCommon = await getTranslations('common');
  const tType = await getTranslations('propertyType');
  const currentLocale = await getLocale();

  const filters = parsePropertyFilters(await searchParams);
  const hasFilters = Boolean(filters.city || filters.type || filters.minYield);
  const result = await listProperties({
    page: filters.page,
    pageSize: DEFAULT_PAGE_SIZE,
    city: filters.city,
    type: filters.type,
    minYieldBps: filters.minYieldBps,
  });

  const total = result.ok ? result.data.total : 0;
  const totalPages = Math.max(1, Math.ceil(total / DEFAULT_PAGE_SIZE));
  const pageHref = (page: number) => `/properties${propertyFiltersQuery({ ...filters, page })}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-muted text-sm">{t('subtitle')}</p>
      </div>

      {/* A plain GET form: filtering works before (and without) JavaScript. */}
      <form
        method="get"
        role="search"
        aria-label={t('filters.label')}
        className="border-border bg-surface grid items-end gap-4 rounded-card border p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]"
      >
        <Field label={t('filters.city')}>
          <Input
            id="filter-city"
            name="city"
            type="search"
            defaultValue={filters.city}
            placeholder={t('filters.cityPlaceholder')}
            autoComplete="address-level2"
          />
        </Field>
        <Field label={t('filters.type')}>
          <Select id="filter-type" name="type" defaultValue={filters.type ?? ''}>
            <option value="">{t('filters.anyType')}</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {tType(type)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('filters.minYield')}>
          <Input
            id="filter-min-yield"
            name="minYield"
            type="number"
            inputMode="decimal"
            min={0}
            max={100}
            step="0.1"
            defaultValue={filters.minYield}
            placeholder={t('filters.minYieldPlaceholder')}
          />
        </Field>
        <div className="flex gap-2">
          <Button type="submit">{t('filters.apply')}</Button>
          {hasFilters && (
            <ButtonLink href="/properties" variant="ghost">
              {t('filters.clear')}
            </ButtonLink>
          )}
        </div>
      </form>

      {!result.ok ? (
        <Alert variant="error">{t('apiError', { message: result.message })}</Alert>
      ) : result.data.items.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={hasFilters ? t('emptyFiltered') : t('empty')}
          action={
            hasFilters && (
              <ButtonLink href="/properties" variant="secondary">
                {t('filters.clear')}
              </ButtonLink>
            )
          }
        />
      ) : (
        <>
          <p className="text-muted text-sm" role="status">
            {t('resultCount', { count: total })}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {result.data.items.map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </>
      )}

      {result.ok && totalPages > 1 && (
        <nav
          className="flex items-center justify-between gap-4"
          aria-label={t('pagination.label')}
        >
          {filters.page > 1 ? (
            <ButtonLink href={pageHref(filters.page - 1)} variant="secondary" rel="prev">
              <ChevronLeft className="h-4 w-4" aria-hidden />
              {tCommon('previous')}
            </ButtonLink>
          ) : (
            <span />
          )}
          <p className="text-muted text-sm">
            {t('pagination.page', {
              page: filters.page.toLocaleString(currentLocale),
              total: totalPages.toLocaleString(currentLocale),
            })}
          </p>
          {filters.page < totalPages ? (
            <ButtonLink href={pageHref(filters.page + 1)} variant="secondary" rel="next">
              {tCommon('next')}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </ButtonLink>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
