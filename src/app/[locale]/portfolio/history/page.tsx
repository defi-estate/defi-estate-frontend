'use client';

import { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { ArrowLeft, Download, ExternalLink, Inbox, Wallet } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Badge, type BadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useWallet } from '@/components/wallet/WalletProvider';
import { Link } from '@/i18n/routing';
import { downloadCsv, toCsv } from '@/lib/csv';
import { formatDateTime } from '@/lib/format';
import { getTransactionHistory } from '@/services/api';
import type { TransactionHistoryItem, TransactionHistoryType } from '@/shared';

const TYPE_VARIANT: Record<TransactionHistoryType, BadgeVariant> = {
  mint: 'primary',
  transfer: 'neutral',
  yield_claim: 'warning',
};

type LoadState =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; items: TransactionHistoryItem[] };

export default function PortfolioHistoryPage() {
  const t = useTranslations('history');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const { address, connect, isConnecting } = useWallet();
  const [load, setLoad] = useState<LoadState>({ state: 'loading' });

  const fetchHistory = useCallback(async (holder: string, isCancelled: () => boolean) => {
    setLoad({ state: 'loading' });
    const result = await getTransactionHistory(holder);
    if (isCancelled()) return;
    setLoad(
      result.ok
        ? { state: 'ready', items: result.data.items }
        : { state: 'error', message: result.message },
    );
  }, []);

  useEffect(() => {
    if (!address) return;
    let cancelled = false;
    void fetchHistory(address, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [address, fetchHistory]);

  const items = load.state === 'ready' ? load.items : [];

  function handleExport() {
    const header = [
      t('columns.date'),
      t('columns.property'),
      t('columns.type'),
      t('columns.amount'),
      t('columns.transaction'),
    ];
    const rows = items.map((tx) => [
      tx.timestamp,
      tx.propertyName,
      t(`types.${tx.type}`),
      tx.amount,
      tx.explorerUrl,
    ]);
    downloadCsv(`portfolio-history-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(header, rows));
  }

  let content;
  if (!address) {
    content = (
      <EmptyState
        icon={Wallet}
        title={t('connectTitle')}
        description={t('connectBody')}
        action={
          <Button onClick={() => void connect()} disabled={isConnecting}>
            <Wallet className="h-4 w-4" aria-hidden />
            {t('connectTitle')}
          </Button>
        }
      />
    );
  } else if (load.state === 'loading') {
    content = (
      <div className="space-y-3" aria-busy="true" aria-label={tCommon('loading')}>
        {Array.from({ length: 5 }, (_, index) => (
          <Skeleton key={index} className="h-10 w-full" />
        ))}
      </div>
    );
  } else if (load.state === 'error') {
    content = (
      <Alert
        variant="error"
        action={
          <Button size="sm" variant="secondary" onClick={() => void fetchHistory(address, () => false)}>
            {tCommon('retry')}
          </Button>
        }
      >
        {t('error', { message: load.message })}
      </Alert>
    );
  } else if (items.length === 0) {
    content = <EmptyState icon={Inbox} title={t('emptyTitle')} description={t('emptyBody')} />;
  } else {
    content = (
      <div className="border-border overflow-x-auto rounded-card border">
        <table className="divide-border min-w-full divide-y text-sm">
          <caption className="sr-only">{t('title')}</caption>
          <thead className="bg-surface-raised">
            <tr>
              {(['date', 'property', 'type', 'amount', 'transaction'] as const).map((column) => (
                <th
                  key={column}
                  scope="col"
                  className={`text-muted px-4 py-3 font-medium ${column === 'amount' ? 'text-right' : 'text-left'}`}
                >
                  {t(`columns.${column}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-border bg-surface divide-y">
            {items.map((tx) => (
              <tr key={tx.id}>
                <td className="px-4 py-3 whitespace-nowrap">
                  <time dateTime={tx.timestamp}>{formatDateTime(tx.timestamp, locale)}</time>
                </td>
                <td className="px-4 py-3">
                  <Link href={`/properties/${tx.propertyId}`} className="hover:text-primary">
                    {tx.propertyName}
                  </Link>
                </td>
                <td className="px-4 py-3">
                  <Badge variant={TYPE_VARIANT[tx.type]}>{t(`types.${tx.type}`)}</Badge>
                </td>
                <td className="px-4 py-3 text-right font-mono tabular-nums">{tx.amount}</td>
                <td className="px-4 py-3">
                  <a
                    href={tx.explorerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary inline-flex items-center gap-1 font-medium hover:underline"
                  >
                    {t('view')}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                    <span className="sr-only">{tx.txHash}</span>
                  </a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/portfolio"
        className="text-muted hover:text-text inline-flex items-center gap-1 text-sm"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t('back')}
      </Link>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{t('title')}</h1>
          <p className="text-muted text-sm">{t('subtitle')}</p>
        </div>
        <Button variant="secondary" onClick={handleExport} disabled={items.length === 0}>
          <Download className="h-4 w-4" aria-hidden />
          {t('export')}
        </Button>
      </div>
      {content}
    </div>
  );
}
