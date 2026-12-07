'use client';

import { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, Inbox, RefreshCw, X } from 'lucide-react';
import { OperatorGate } from '@/components/operator/OperatorGate';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Textarea } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAsyncResult } from '@/hooks/useAsyncResult';
import { formatDateTime } from '@/lib/format';
import { approveKyc, listPendingKyc, rejectKyc, type KycSubmission } from '@/services/api';

export default function OperatorKycPage() {
  return (
    <OperatorGate>
      <KycQueue />
    </OperatorGate>
  );
}

function KycQueue() {
  const t = useTranslations('operator.kyc');
  const locale = useLocale();
  const { toast } = useToast();
  const queue = useAsyncResult('pending-kyc', listPendingKyc);
  // Reviewed submissions disappear immediately; the next refresh resyncs.
  const [reviewed, setReviewed] = useState<Set<string>>(() => new Set());
  const [actionError, setActionError] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [pending, setPending] = useState<{ id: string; action: 'approve' | 'reject' } | null>(
    null,
  );
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);

  const loading = queue.status === 'loading';
  const loadError = queue.status === 'error' ? queue.message : null;
  const submissions: KycSubmission[] =
    queue.status === 'ready' ? queue.data.items.filter((s) => !reviewed.has(s.id)) : [];

  function refresh() {
    setReviewed(new Set());
    setActionError(null);
    queue.reload();
  }

  async function review(id: string, action: 'approve' | 'reject') {
    setActionError(null);
    setPending({ id, action });
    const note = notes[id]?.trim() || undefined;
    const result = await (action === 'approve' ? approveKyc(id, note) : rejectKyc(id, note));
    setPending(null);

    if (!result.ok) {
      setActionError(result.message);
      return;
    }
    setReviewed((prev) => new Set(prev).add(id));
    setNotes((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setConfirmRejectId(null);
    toast({ variant: 'success', title: action === 'approve' ? t('approved') : t('rejected') });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{t('title')}</h1>
          <p className="text-muted text-sm">{t('subtitle')}</p>
        </div>
        <Button variant="secondary" onClick={refresh} disabled={loading}>
          <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} aria-hidden />
          {t('refresh')}
        </Button>
      </div>

      {loadError && <Alert variant="error">{t('loadError', { message: loadError })}</Alert>}
      {actionError && <Alert variant="error">{t('actionError', { message: actionError })}</Alert>}

      {loading ? (
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : !loadError && submissions.length === 0 ? (
        <EmptyState icon={Inbox} title={t('empty')} />
      ) : (
        <ul className="space-y-4">
          {submissions.map((submission) => {
            const isBusy = pending?.id === submission.id;
            const isConfirming = confirmRejectId === submission.id;
            return (
              <li key={submission.id}>
                <Card className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">
                        {submission.investorName ??
                          submission.investorEmail ??
                          submission.investorId}
                      </p>
                      {submission.investorEmail && (
                        <p className="text-muted text-sm">{submission.investorEmail}</p>
                      )}
                      <p className="text-muted mt-1 text-xs">
                        {t('submitted', { date: formatDateTime(submission.submittedAt, locale) })}
                      </p>
                    </div>
                    <Badge variant="warning">{t(`status.${submission.status}`)}</Badge>
                  </div>

                  <Field label={t('note')}>
                    <Textarea
                      id={`note-${submission.id}`}
                      rows={2}
                      value={notes[submission.id] ?? ''}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [submission.id]: e.target.value }))
                      }
                      disabled={isBusy}
                      placeholder={t('notePlaceholder')}
                    />
                  </Field>

                  {isConfirming ? (
                    <Alert
                      variant="warning"
                      title={t('confirmReject')}
                      action={
                        <div className="flex gap-2">
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => void review(submission.id, 'reject')}
                            disabled={isBusy}
                          >
                            {isBusy ? t('rejecting') : t('confirm')}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirmRejectId(null)}
                            disabled={isBusy}
                          >
                            {t('cancel')}
                          </Button>
                        </div>
                      }
                    />
                  ) : (
                    <div className="flex gap-2">
                      <Button
                        onClick={() => void review(submission.id, 'approve')}
                        disabled={isBusy}
                      >
                        <Check className="h-4 w-4" aria-hidden />
                        {isBusy && pending?.action === 'approve' ? t('approving') : t('approve')}
                      </Button>
                      <Button
                        variant="danger"
                        onClick={() => {
                          setActionError(null);
                          setConfirmRejectId(submission.id);
                        }}
                        disabled={isBusy}
                      >
                        <X className="h-4 w-4" aria-hidden />
                        {t('reject')}
                      </Button>
                    </div>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
