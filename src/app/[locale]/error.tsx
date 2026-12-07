'use client';

import { useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { CircleAlert, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type ErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorProps) {
  const t = useTranslations('errors');

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-6 text-center">
      <span className="bg-danger/15 text-danger flex h-16 w-16 items-center justify-center rounded-full">
        <CircleAlert className="h-8 w-8" aria-hidden />
      </span>
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-muted max-w-md">{t('description')}</p>
        {error.digest && <p className="text-muted font-mono text-xs">{error.digest}</p>}
      </div>
      <Button onClick={() => reset()}>
        <RotateCcw className="h-4 w-4" aria-hidden />
        {t('retry')}
      </Button>
    </div>
  );
}
