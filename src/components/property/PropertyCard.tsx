import { Suspense } from 'react';
import Image from 'next/image';
import { useLocale, useTranslations } from 'next-intl';
import { Building2, MapPin } from 'lucide-react';
import type { Property, PropertyStatus } from '@/shared';
import { PropertyCardPhoto } from '@/components/property/PropertyCardPhoto';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Link } from '@/i18n/routing';
import { formatBps, formatUsdCents } from '@/lib/format';

const SIZES = '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw';

const STATUS_VARIANT: Record<PropertyStatus, BadgeVariant> = {
  draft: 'neutral',
  pending_review: 'warning',
  tokenized: 'primary',
  archived: 'neutral',
};

export function PropertyCard({ property }: { property: Property }) {
  const t = useTranslations('propertyCard');
  const tStatus = useTranslations('propertyStatus');
  const tType = useTranslations('propertyType');
  const locale = useLocale();
  const { city, country } = property.location;

  return (
    <Link
      href={`/properties/${property.id}`}
      className="group focus-visible:ring-primary block rounded-card focus-visible:ring-2 focus-visible:outline-none"
    >
      <Card className="group-hover:border-primary flex h-full flex-col gap-3 overflow-hidden transition-colors">
        <div className="bg-surface-raised relative aspect-[16/9] w-full overflow-hidden rounded-md">
          {property.imageUrl ? (
            // The plain photo shows while the shares sold are read from the chain.
            <Suspense
              fallback={
                <Image src={property.imageUrl} alt="" fill sizes={SIZES} className="object-cover" />
              }
            >
              <PropertyCardPhoto property={property} src={property.imageUrl} />
            </Suspense>
          ) : (
            <div className="text-muted flex h-full w-full items-center justify-center">
              <Building2 className="h-10 w-10" aria-hidden />
            </div>
          )}
        </div>
        <div className="flex items-start justify-between gap-2">
          <h2 className="font-medium">{property.name}</h2>
          <Badge variant={STATUS_VARIANT[property.status]}>{tStatus(property.status)}</Badge>
        </div>
        <p className="text-muted flex items-center gap-1 text-sm">
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
          {city}, {country} · {tType(property.type)}
        </p>
        <div className="mt-auto flex justify-between gap-2 text-sm">
          <span>
            {t('perShare', { price: formatUsdCents(property.sharePriceUsdCents, locale) })}
          </span>
          <span className="text-primary font-medium">
            {t('yield', { yield: formatBps(property.expectedYieldBps, locale) })}
          </span>
        </div>
      </Card>
    </Link>
  );
}
