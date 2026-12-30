'use client';

import { useId, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Calculator } from 'lucide-react';
import { useShareSelection } from '@/components/property/ShareSelection';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { formatUsdCents } from '@/lib/format';
import { calculateYield } from '@/lib/yield';

export interface YieldCalculatorProps {
  sharePriceUsdCents: number;
  expectedYieldBps: number;
  availableShares: number;
}

/** Parses the shares input, returning null unless it is a whole number in range. */
export function parseShares(raw: string, max: number): number | null {
  if (!/^\d+$/.test(raw.trim())) return null;
  const value = Number(raw);
  return value >= 1 && value <= max ? value : null;
}

/** Nearest valid share count for invalid input, so the figures never go blank. */
function clampShares(raw: string, max: number): number {
  const value = Math.trunc(Number(raw));
  return Number.isFinite(value) ? Math.min(max, Math.max(1, value)) : 1;
}

export function YieldCalculator({
  sharePriceUsdCents,
  expectedYieldBps,
  availableShares,
}: YieldCalculatorProps) {
  const t = useTranslations('yieldCalculator');
  const locale = useLocale();
  const headingId = useId();
  const selection = useShareSelection();

  const maxShares = Math.max(1, Math.floor(availableShares));
  const [rawValue, setRawValue] = useState('1');
  const shares = parseShares(rawValue, maxShares);
  const showError = rawValue.trim() !== '' && shares === null;

  const result = calculateYield({
    shares: shares ?? clampShares(rawValue, maxShares),
    sharePriceUsdCents,
    expectedYieldBps,
  });

  const stats = [
    { label: t('totalCost'), value: result.totalCostUsdCents },
    { label: t('yearly'), value: result.yearlyIncomeUsdCents },
    { label: t('monthly'), value: result.monthlyIncomeUsdCents },
  ];

  return (
    <Card aria-labelledby={headingId} className="space-y-4" role="region">
      <h2 id={headingId} className="flex items-center gap-2 text-base font-semibold">
        <Calculator className="text-primary h-5 w-5" aria-hidden />
        {t('title')}
      </h2>

      <Field
        label={t('shares')}
        hint={t('help', { max: maxShares.toLocaleString(locale) })}
        error={showError ? t('error', { max: maxShares.toLocaleString(locale) }) : undefined}
        className="max-w-xs"
      >
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={maxShares}
          step={1}
          value={rawValue}
          onChange={(event) => {
            setRawValue(event.target.value);
            selection?.setShares(clampShares(event.target.value, maxShares));
          }}
        />
      </Field>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-live="polite">
        {stats.map(({ label, value }) => (
          <div key={label} className="bg-surface-raised rounded-md p-3">
            <dt className="text-muted text-xs font-medium tracking-wide uppercase">{label}</dt>
            <dd className="mt-1 text-lg font-semibold">{formatUsdCents(value, locale)}</dd>
          </div>
        ))}
      </dl>

      <p className="text-muted text-xs">{t('disclaimer')}</p>
    </Card>
  );
}

export default YieldCalculator;
