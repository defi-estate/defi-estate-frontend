'use client';

import { useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { Loader2 } from 'lucide-react';
import { OperatorGate } from '@/components/operator/OperatorGate';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Input, Select, Textarea } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { useRouter } from '@/i18n/routing';
import { formatUsdCents } from '@/lib/format';
import {
  createPropertyFormSchema,
  sharePriceCents,
  toCreatePropertyInput,
  type PropertyFormValues,
} from '@/lib/property-form';
import { createProperty } from '@/services/api';
import { PROPERTY_TYPES } from '@/shared';

export default function NewPropertyPage() {
  return (
    <OperatorGate>
      <NewPropertyForm />
    </OperatorGate>
  );
}

function NewPropertyForm() {
  const t = useTranslations('operator.newProperty');
  const tType = useTranslations('propertyType');
  const locale = useLocale();
  const router = useRouter();
  const { toast } = useToast();
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = useMemo(
    () =>
      createPropertyFormSchema({
        required: t('validation.required'),
        tooShort: (min) => t('validation.tooShort', { min }),
        countryCode: t('validation.countryCode'),
        positive: t('validation.positive'),
        wholeNumber: t('validation.wholeNumber'),
        percent: t('validation.percent'),
      }),
    [t],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<PropertyFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      description: '',
      address: '',
      city: '',
      country: '',
      valuation: '',
      totalShares: '',
      expectedYield: '',
    },
  });

  const [valuation, totalShares] = useWatch({ control, name: ['valuation', 'totalShares'] });
  const price = sharePriceCents(valuation, totalShares);

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const result = await createProperty(toCreatePropertyInput(values));
    if (!result.ok) {
      setServerError(result.message);
      return;
    }
    toast({ variant: 'success', title: t('success') });
    router.push(`/properties/${result.data.id}`);
  });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">{t('title')}</h1>
        <p className="text-muted text-sm">{t('subtitle')}</p>
      </div>

      <Card>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <Field label={t('fields.name')} error={errors.name?.message}>
            <Input autoComplete="off" {...register('name')} />
          </Field>

          <Field label={t('fields.description')} error={errors.description?.message}>
            <Textarea rows={4} {...register('description')} />
          </Field>

          <Field label={t('fields.address')} error={errors.address?.message}>
            <Input autoComplete="off" {...register('address')} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t('fields.city')} error={errors.city?.message}>
              <Input autoComplete="off" {...register('city')} />
            </Field>
            <Field
              label={t('fields.country')}
              hint={t('countryHint')}
              error={errors.country?.message}
            >
              <Input autoComplete="off" maxLength={2} {...register('country')} />
            </Field>
            <Field label={t('fields.type')} error={errors.type?.message}>
              <Select defaultValue="" {...register('type')}>
                <option value="" disabled>
                  —
                </option>
                {PROPERTY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {tType(type)}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={t('fields.valuation')} error={errors.valuation?.message}>
              <Input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                {...register('valuation')}
              />
            </Field>
            <Field label={t('fields.totalShares')} error={errors.totalShares?.message}>
              <Input
                type="number"
                inputMode="numeric"
                step="1"
                min="1"
                {...register('totalShares')}
              />
            </Field>
            <Field label={t('fields.expectedYield')} error={errors.expectedYield?.message}>
              <Input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                max="100"
                {...register('expectedYield')}
              />
            </Field>
          </div>

          <p className="bg-surface-raised rounded-md px-3 py-2 text-sm" aria-live="polite">
            <span className="font-medium">{t('sharePrice')}: </span>
            {price !== null ? formatUsdCents(price, locale) : '—'}
          </p>

          {serverError && (
            <Alert variant="error">{t('serverError', { message: serverError })}</Alert>
          )}

          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {isSubmitting ? t('submitting') : t('submit')}
          </Button>
        </form>
      </Card>
    </div>
  );
}
