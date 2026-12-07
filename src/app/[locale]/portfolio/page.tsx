'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { History, Wallet, Building } from 'lucide-react';
import { ClaimYield, type ClaimYieldProperty } from '@/components/portfolio/ClaimYield';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useWallet } from '@/components/wallet/WalletProvider';
import { formatNumber, formatUsdCents } from '@/lib/format';
import { summarizePortfolio, type PortfolioSummary } from '@/lib/portfolio';
import { getTokenBalance } from '@/lib/soroban';
import { getActiveNetworkConfig } from '@/lib/stellar';
import { listProperties } from '@/services/api';

type LoadState =
  | { state: 'idle' | 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; summary: PortfolioSummary; failed: number };

export default function PortfolioPage() {
  const t = useTranslations('portfolio');
  const tClaim = useTranslations('claim');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const { address, connect, isConnecting } = useWallet();
  const [load, setLoad] = useState<LoadState>({ state: 'idle' });

  const loadPortfolio = useCallback(async (holder: string, isCancelled: () => boolean) => {
    setLoad({ state: 'loading' });
    const result = await listProperties({ pageSize: 100 });
    if (isCancelled()) return;
    if (!result.ok) {
      setLoad({ state: 'error', message: result.message });
      return;
    }

    const tokenized = result.data.items.filter((p) => p.tokenContractId);
    const balances = await Promise.allSettled(
      tokenized.map(async (property) => ({
        property,
        shares: await getTokenBalance(property.tokenContractId!, holder),
      })),
    );
    if (isCancelled()) return;

    const read = balances.flatMap((b) => (b.status === 'fulfilled' ? [b.value] : []));
    setLoad({
      state: 'ready',
      summary: summarizePortfolio(read),
      failed: balances.length - read.length,
    });
  }, []);

  useEffect(() => {
    if (!address) {
      setLoad({ state: 'idle' });
      return;
    }
    let cancelled = false;
    void loadPortfolio(address, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [address, loadPortfolio]);

  // One distributor pays yield for every property when it is deployed.
  const distributors = useMemo<ClaimYieldProperty[]>(() => {
    const id = getActiveNetworkConfig().contracts.yieldDistributor;
    return id ? [{ id: 'yield-distributor', name: tClaim('distributor'), distributorAddress: id }] : [];
  }, [tClaim]);

  const header = (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-muted text-sm">{t('subtitle')}</p>
      </div>
      {address && (
        <ButtonLink href="/portfolio/history" variant="secondary">
          <History className="h-4 w-4" aria-hidden />
          {t('history')}
        </ButtonLink>
      )}
    </div>
  );

  if (!address) {
    return (
      <div className="space-y-6">
        {header}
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
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {header}

      {(load.state === 'loading' || load.state === 'idle') && (
        <div className="space-y-4" aria-busy="true" aria-label={tCommon('loading')}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-32 w-full" />
        </div>
      )}

      {load.state === 'error' && (
        <Alert
          variant="error"
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void loadPortfolio(address, () => false)}
            >
              {tCommon('retry')}
            </Button>
          }
        >
          {t('error', { message: load.message })}
        </Alert>
      )}

      {load.state === 'ready' && (
        <>
          {load.failed > 0 && <Alert variant="warning">{t('partial', { count: load.failed })}</Alert>}

          {load.summary.holdings.length === 0 ? (
            <EmptyState
              icon={Building}
              title={t('emptyTitle')}
              description={t('emptyBody')}
              action={<ButtonLink href="/properties">{t('browse')}</ButtonLink>}
            />
          ) : (
            <>
              <dl className="grid gap-4 sm:grid-cols-2">
                <Card>
                  <dt className="text-muted text-sm">{t('totalValue')}</dt>
                  <dd className="mt-1 text-2xl font-semibold">
                    {formatUsdCents(load.summary.totalValueUsdCents, locale)}
                  </dd>
                </Card>
                <Card>
                  <dt className="text-muted text-sm">{t('annualYield')}</dt>
                  <dd className="text-primary mt-1 text-2xl font-semibold">
                    {formatUsdCents(load.summary.totalAnnualYieldUsdCents, locale)}
                  </dd>
                </Card>
              </dl>

              <section aria-labelledby="holdings-title" className="space-y-3">
                <h2 id="holdings-title" className="text-lg font-semibold">
                  {t('holdings')}
                </h2>
                <ul className="space-y-3">
                  {load.summary.holdings.map(
                    ({ property, shares, valueUsdCents, annualYieldUsdCents }) => (
                      <li key={property.id}>
                        <Card className="space-y-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-medium">{property.name}</h3>
                            <ButtonLink
                              href={`/properties/${property.id}`}
                              variant="ghost"
                              size="sm"
                            >
                              {t('viewProperty')}
                            </ButtonLink>
                          </div>
                          <dl className="grid gap-4 sm:grid-cols-3">
                            <div>
                              <dt className="text-muted text-sm">{t('sharesHeld')}</dt>
                              <dd className="text-lg font-semibold">
                                {formatNumber(shares, locale)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted text-sm">{t('value')}</dt>
                              <dd className="text-lg font-semibold">
                                {formatUsdCents(valueUsdCents, locale)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted text-sm">{t('annualYield')}</dt>
                              <dd className="text-lg font-semibold">
                                {formatUsdCents(annualYieldUsdCents, locale)}
                              </dd>
                            </div>
                          </dl>
                        </Card>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            </>
          )}
        </>
      )}

      <ClaimYield address={address} properties={distributors} />
    </div>
  );
}
