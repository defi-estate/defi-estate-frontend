import { useTranslations } from 'next-intl';
import { Landmark } from 'lucide-react';
import { Link } from '@/i18n/routing';

export function Footer() {
  const t = useTranslations('footer');
  const network = process.env.NEXT_PUBLIC_STELLAR_NETWORK ?? 'testnet';

  return (
    <footer className="border-border text-muted border-t text-sm">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2">
          <Landmark className="text-primary h-4 w-4" aria-hidden />
          <span>{t('tagline')}</span>
        </div>
        <nav aria-label={t('label')} className="flex flex-wrap items-center gap-4">
          <Link href="/properties" className="hover:text-text">
            {t('properties')}
          </Link>
          <Link href="/portfolio" className="hover:text-text">
            {t('portfolio')}
          </Link>
          <span className="border-border rounded-full border px-2 py-0.5 text-xs">
            {t('network', { network })}
          </span>
        </nav>
      </div>
      <p className="mx-auto max-w-6xl px-4 pb-8 text-xs sm:px-6">{t('disclaimer')}</p>
    </footer>
  );
}
