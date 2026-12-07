import { ImageResponse } from 'next/og';
import { getTranslations } from 'next-intl/server';
import { getProperty } from '@/services/api';
import { formatBps } from '@/lib/format';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const alt = 'Property preview';

/**
 * Satori cannot read CSS custom properties, so the dark theme tokens from
 * globals.css are repeated here. Keep them in sync with :root.
 */
const THEME = {
  bg: '#0b0f14',
  text: '#e6edf5',
  muted: '#8b98ab',
  primary: '#3dd6a3',
} as const;

type Props = { params: Promise<{ locale: string; id: string }> };

export default async function OpenGraphImage({ params }: Props) {
  const { locale, id } = await params;
  const t = await getTranslations({ locale, namespace: 'propertyDetail' });
  const result = await getProperty(id);
  const property = result.ok ? result.data : null;

  const location = property ? `${property.location.city}, ${property.location.country}` : '';

  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          width: '100%',
          height: '100%',
          padding: 80,
          backgroundColor: THEME.bg,
          color: THEME.text,
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', fontSize: 32, letterSpacing: 2, color: THEME.muted }}>
          defi-estate
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'flex', fontSize: 72, fontWeight: 700, lineHeight: 1.1 }}>
            {property?.name ?? t('notFound')}
          </div>
          {location && (
            <div style={{ display: 'flex', fontSize: 40, color: THEME.muted }}>{location}</div>
          )}
        </div>
        {property && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div
              style={{
                display: 'flex',
                fontSize: 24,
                textTransform: 'uppercase',
                letterSpacing: 2,
                color: THEME.muted,
              }}
            >
              {t('expectedYield')}
            </div>
            <div style={{ display: 'flex', fontSize: 56, fontWeight: 700, color: THEME.primary }}>
              {formatBps(property.expectedYieldBps, locale)}
            </div>
          </div>
        )}
      </div>
    ),
    size,
  );
}
