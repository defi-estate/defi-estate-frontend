import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';
import { listProperties } from '@/services/api';

const BASE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

/** One entry per path, with hreflang alternates for every locale. */
function localized(
  path: string,
  options: Omit<MetadataRoute.Sitemap[number], 'url' | 'alternates'>,
): MetadataRoute.Sitemap[number] {
  const url = (locale: string) => `${BASE_URL}/${locale}${path}`;
  return {
    url: url(routing.defaultLocale),
    alternates: {
      languages: Object.fromEntries(routing.locales.map((locale) => [locale, url(locale)])),
    },
    ...options,
  };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    localized('', { changeFrequency: 'daily', priority: 1 }),
    localized('/properties', { changeFrequency: 'daily', priority: 0.9 }),
  ];

  // Partial sitemap (static pages only) if the API is unavailable at build time.
  const result = await listProperties({ pageSize: 1000 });
  if (result.ok) {
    for (const property of result.data.items) {
      if (property.status !== 'tokenized') continue;
      entries.push(
        localized(`/properties/${property.id}`, {
          lastModified: new Date(property.updatedAt),
          changeFrequency: 'weekly',
          priority: 0.8,
        }),
      );
    }
  }

  return entries;
}
