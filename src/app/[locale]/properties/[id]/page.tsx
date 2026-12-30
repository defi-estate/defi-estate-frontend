import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { ArrowLeft, Building2, MapPin } from 'lucide-react';
import { PropertyGallery } from '@/components/property/PropertyGallery';
import { ShareSelectionProvider } from '@/components/property/ShareSelection';
import { YieldCalculator } from '@/components/property/YieldCalculator';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Link } from '@/i18n/routing';
import { formatBps, formatNumber, formatUsdCents } from '@/lib/format';
import { getTokenSupply, type TokenSupply } from '@/lib/soroban';
import { getProperty } from '@/services/api';

type PageProps = { params: Promise<{ locale: string; id: string }> };

/** generateMetadata and the page share one backend request per render. */
const loadProperty = cache((id: string) => getProperty(id));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: 'propertyDetail' });
  const result = await loadProperty(id);
  if (!result.ok) return { title: t('notFound') };

  const p = result.data;
  const title = `${p.name} — ${p.location.city}`;
  const description = t('metaDescription', {
    name: p.name,
    city: p.location.city,
    yield: formatBps(p.expectedYieldBps, locale),
  });
  return {
    title,
    description,
    openGraph: { title, description, type: 'website', url: `/${locale}/properties/${id}` },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function PropertyPage({ params }: PageProps) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const result = await loadProperty(id);
  if (!result.ok) {
    if (result.status === 404 || result.status === undefined) notFound();
    throw new Error(result.message);
  }
  const p = result.data;

  const t = await getTranslations('propertyDetail');
  const tStatus = await getTranslations('propertyStatus');
  const tType = await getTranslations('propertyType');

  const supply = p.tokenContractId
    ? await getTokenSupply(p.tokenContractId).catch(() => null)
    : null;

  const stats = [
    [t('valuation'), formatUsdCents(p.valuationUsdCents, locale)],
    [t('sharePrice'), formatUsdCents(p.sharePriceUsdCents, locale)],
    [t('totalShares'), formatNumber(p.totalShares, locale)],
    [t('expectedYield'), formatBps(p.expectedYieldBps, locale)],
  ] as const;

  return (
    <div className="space-y-6">
      <Link
        href="/properties"
        className="text-muted hover:text-text inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t('back')}
      </Link>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-semibold">{p.name}</h1>
          <Badge variant={p.status === 'tokenized' ? 'primary' : 'neutral'}>
            {tStatus(p.status)}
          </Badge>
          <Badge>{tType(p.type)}</Badge>
        </div>
        <p className="text-muted flex items-center gap-1 text-sm">
          <MapPin className="h-4 w-4 shrink-0" aria-hidden />
          {t('location', {
            address: p.location.address,
            city: p.location.city,
            country: p.location.country,
          })}
        </p>
      </div>

      <ShareSelectionProvider>
        {p.imageUrl ? (
          <PropertyGallery
            images={[p.imageUrl]}
            propertyName={p.name}
            supply={
              supply
                ? { sold: Number(supply.totalSupply), total: Number(supply.maxSupply) }
                : p.tokenContractId
                  ? undefined
                  : { sold: 0, total: p.totalShares }
            }
          />
        ) : (
          <div className="bg-surface-raised text-muted flex aspect-[16/9] w-full flex-col items-center justify-center gap-2 rounded-card">
            <Building2 className="h-12 w-12" aria-hidden />
            <span className="text-sm">{t('noImage')}</span>
          </div>
        )}

        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map(([label, value]) => (
            <Card key={label}>
              <dt className="text-muted text-xs uppercase">{label}</dt>
              <dd className="mt-1 text-lg font-medium">{value}</dd>
            </Card>
          ))}
        </dl>

        {p.tokenContractId && (
          <Card>
            <h2 className="text-muted text-xs uppercase">{t('funding.title')}</h2>
            {supply ? (
              <FundingProgress supply={supply} locale={locale} />
            ) : (
              <p className="text-muted mt-1 text-sm">{t('funding.unavailable')}</p>
            )}
          </Card>
        )}

        <YieldCalculator
          sharePriceUsdCents={p.sharePriceUsdCents}
          expectedYieldBps={p.expectedYieldBps}
          availableShares={p.totalShares}
        />
      </ShareSelectionProvider>

      {p.description && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">{t('about')}</h2>
          <p className="text-muted max-w-3xl whitespace-pre-line">{p.description}</p>
        </section>
      )}
    </div>
  );
}

async function FundingProgress({ supply, locale }: { supply: TokenSupply; locale: string }) {
  const t = await getTranslations('propertyDetail.funding');
  return (
    <div className="mt-2 space-y-2">
      <ProgressBar value={supply.percentFunded} ariaLabel={t('label')} />
      <div className="text-muted flex justify-between text-sm">
        <span>
          {t('sold', {
            sold: formatNumber(supply.totalSupply, locale),
            max: formatNumber(supply.maxSupply, locale),
          })}
        </span>
        <span>{t('funded', { percent: supply.percentFunded.toFixed(2) })}</span>
      </div>
    </div>
  );
}
