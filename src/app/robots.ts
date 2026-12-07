import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // Wallet-specific and operator pages have nothing to index.
        disallow: [
          '/api/',
          ...routing.locales.flatMap((locale) => [`/${locale}/operator`, `/${locale}/portfolio`]),
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
