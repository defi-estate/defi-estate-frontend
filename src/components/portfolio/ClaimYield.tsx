'use client';

import { useCallback, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ExternalLink, HandCoins, Loader2, RotateCcw } from 'lucide-react';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useToast } from '@/components/ui/Toast';
import { claimYield, type ClaimYieldResult } from '@/lib/claim';
import { getClaimableAmount } from '@/lib/soroban';
import { TxError, formatTokenAmount, isUserRejection, type TxErrorKind } from '@/lib/stellar';

export interface ClaimYieldProperty {
  /** Stable identifier (property id, or a distributor key). */
  id: string;
  /** Name shown in the list. */
  name: string;
  /** Yield distributor contract to read from and claim against. */
  distributorAddress: string;
}

interface ClaimYieldProps {
  /** Connected wallet address; the component renders nothing without one. */
  address: string | null;
  properties: ClaimYieldProperty[];
  onClaimSuccess?: (propertyId: string, result: ClaimYieldResult) => void;
}

type ClaimStatus =
  | { state: 'idle' }
  | { state: 'pending' }
  | { state: 'success'; explorerUrl: string }
  | { state: 'error'; kind: TxErrorKind; message: string };

type Claimable = { state: 'loading' } | { state: 'ready'; amount: bigint } | { state: 'error' };

/** Maps anything thrown by the claim flow to a kind the UI can explain. */
export function toClaimError(error: unknown): { kind: TxErrorKind; message: string } {
  if (error instanceof TxError) return { kind: error.kind, message: error.message };
  const message = error instanceof Error ? error.message : String(error);
  return { kind: isUserRejection(message) ? 'signature-rejected' : 'unknown', message };
}

export function ClaimYield({ address, properties, onClaimSuccess }: ClaimYieldProps) {
  const t = useTranslations('claim');
  const tCommon = useTranslations('common');
  const { toast } = useToast();
  const [claimable, setClaimable] = useState<Record<string, Claimable>>({});
  const [statuses, setStatuses] = useState<Record<string, ClaimStatus>>({});

  const refresh = useCallback(
    async (property: ClaimYieldProperty) => {
      if (!address) return;
      setClaimable((prev) => ({ ...prev, [property.id]: { state: 'loading' } }));
      try {
        const amount = await getClaimableAmount(property.distributorAddress, address);
        setClaimable((prev) => ({ ...prev, [property.id]: { state: 'ready', amount } }));
      } catch {
        setClaimable((prev) => ({ ...prev, [property.id]: { state: 'error' } }));
      }
    },
    [address],
  );

  useEffect(() => {
    setClaimable({});
    setStatuses({});
    for (const property of properties) void refresh(property);
  }, [properties, refresh]);

  async function handleClaim(property: ClaimYieldProperty) {
    if (!address) return;
    setStatuses((prev) => ({ ...prev, [property.id]: { state: 'pending' } }));
    try {
      const result = await claimYield(property.distributorAddress, address);
      setStatuses((prev) => ({
        ...prev,
        [property.id]: { state: 'success', explorerUrl: result.explorerUrl },
      }));
      toast({ variant: 'success', title: t('success') });
      onClaimSuccess?.(property.id, result);
      void refresh(property);
    } catch (error) {
      setStatuses((prev) => ({
        ...prev,
        [property.id]: { state: 'error', ...toClaimError(error) },
      }));
    }
  }

  if (!address) return null;

  return (
    <section aria-labelledby="claim-yield-title" className="space-y-3">
      <h2 id="claim-yield-title" className="text-lg font-semibold">
        {t('title')}
      </h2>

      {properties.length === 0 ? (
        <p className="text-muted text-sm">{t('empty')}</p>
      ) : (
        <ul className="space-y-3">
          {properties.map((property) => {
            const amount = claimable[property.id] ?? { state: 'loading' };
            const status = statuses[property.id] ?? { state: 'idle' };
            const isPending = status.state === 'pending';
            const canClaim = amount.state === 'ready' && amount.amount > 0n && !isPending;

            return (
              <li key={property.id}>
                <Card className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{property.name}</p>
                      <p className="text-muted mt-1 text-sm">
                        {t('claimable')}:{' '}
                        {amount.state === 'loading' ? (
                          tCommon('loading')
                        ) : amount.state === 'error' ? (
                          <span className="text-danger">{tCommon('unavailable')}</span>
                        ) : (
                          <span className="text-text font-semibold">
                            {formatTokenAmount(amount.amount)}
                          </span>
                        )}
                      </p>
                    </div>
                    <Button onClick={() => void handleClaim(property)} disabled={!canClaim}>
                      {isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <HandCoins className="h-4 w-4" aria-hidden />
                      )}
                      {isPending ? t('claiming') : t('claim')}
                    </Button>
                  </div>

                  {status.state === 'success' && (
                    <Alert variant="success" title={t('success')}>
                      <a
                        href={status.explorerUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary inline-flex items-center gap-1 underline"
                      >
                        {t('viewTx')}
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                      </a>
                    </Alert>
                  )}

                  {status.state === 'error' && (
                    <Alert
                      variant="error"
                      title={
                        status.kind === 'signature-rejected' ||
                        status.kind === 'simulation' ||
                        status.kind === 'not-funded'
                          ? t(`errorTitle.${status.kind}`)
                          : t('errorTitle.other')
                      }
                      action={
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleClaim(property)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden />
                          {tCommon('retry')}
                        </Button>
                      }
                    >
                      {status.kind === 'signature-rejected' ? t('rejectedBody') : status.message}
                    </Alert>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default ClaimYield;
