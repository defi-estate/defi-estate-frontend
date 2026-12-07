'use client';

import NextError from 'next/error';

/**
 * Rendered for requests the locale middleware does not match (for example a
 * path with a dot in it). Localized 404s are handled by app/[locale]/not-found.tsx.
 */
export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body>
        <NextError statusCode={404} />
      </body>
    </html>
  );
}
