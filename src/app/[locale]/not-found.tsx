import { useTranslations } from 'next-intl';
import { ButtonLink } from '@/components/ui/ButtonLink';

export default function NotFound() {
  const t = useTranslations('notFound');

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-6 text-center">
      <p className="text-primary text-sm font-semibold tracking-wide uppercase">404</p>
      <h1 className="text-3xl font-bold sm:text-4xl">{t('title')}</h1>
      <p className="text-muted max-w-md">{t('description')}</p>
      <ButtonLink href="/properties">{t('browse')}</ButtonLink>
    </div>
  );
}
