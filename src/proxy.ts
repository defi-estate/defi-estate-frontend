import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';

/**
 * Next.js 16 "proxy" (formerly middleware): redirects bare paths to a locale
 * prefix (/properties -> /en/properties) using the Accept-Language header or
 * the NEXT_LOCALE cookie.
 */
export default createMiddleware(routing);

export const config = {
  // Match all pathnames except for
  // - API routes
  // - Next.js internals (/_next, /_vercel)
  // - static files (e.g. /favicon.ico, /images/..., /fonts/...)
  matcher: ['/((?!api|_next|_vercel|.*\\..*).*)'],
};
