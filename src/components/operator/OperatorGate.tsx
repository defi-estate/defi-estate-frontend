'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ShieldAlert } from 'lucide-react';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { EmptyState } from '@/components/ui/EmptyState';
import { getCurrentUser } from '@/services/api';

/**
 * Shows its children only to operators. This is a UX guard: the backend
 * still authorizes every operator request on its own.
 */
export function OperatorGate({ children }: { children: ReactNode }) {
  const t = useTranslations('operator');
  const [isOperator, setIsOperator] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    getCurrentUser().then((result) => {
      if (!cancelled) setIsOperator(result.ok && result.data.role === 'operator');
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (isOperator === null) {
    return (
      <p className="text-muted" role="status">
        {t('checking')}
      </p>
    );
  }

  if (!isOperator) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title={t('deniedTitle')}
        description={t('deniedBody')}
        action={<ButtonLink href="/">{t('home')}</ButtonLink>}
      />
    );
  }

  return <>{children}</>;
}
