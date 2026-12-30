import { useTranslations } from 'next-intl';
import { FlaskConical } from 'lucide-react';

/** Shown when the app serves fixtures, so nobody mistakes them for real offers. */
export function DemoBanner() {
  const t = useTranslations('demo');
  if (process.env.NEXT_PUBLIC_USE_MOCK_API !== 'true') return null;

  return (
    <aside
      aria-label={t('label')}
      className="bg-surface-raised border-border flex items-center justify-center gap-2 border-b px-4 py-2 text-center text-sm"
    >
      <FlaskConical className="text-primary h-4 w-4 shrink-0" aria-hidden />
      <span>{t('body')}</span>
    </aside>
  );
}
