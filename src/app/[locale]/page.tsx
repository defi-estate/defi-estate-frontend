import { use } from 'react';
import { useTranslations } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { ArrowRight, Building2, Coins, ShieldCheck } from 'lucide-react';
import { HouseOfShares } from '@/components/home/HouseOfShares';
import { buttonClasses } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';

const FEATURES = [
  { icon: Building2, key: 'fractionalOwnership' },
  { icon: Coins, key: 'rentalYield' },
  { icon: ShieldCheck, key: 'verifiedAssets' },
] as const;

const STEPS = ['connect', 'choose', 'earn'] as const;

export default function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  setRequestLocale(locale);
  const t = useTranslations('home');

  return (
    <div className="space-y-20">
      <section className="grid items-center gap-10 pt-4 lg:grid-cols-[5fr_6fr] lg:gap-14">
        <div className="space-y-6">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            {t('title')}
          </h1>
          <p className="text-muted max-w-xl text-lg text-pretty">{t('subtitle')}</p>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/properties">
              {t('browseProperties')}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </ButtonLink>
            <a href="#how-it-works" className={buttonClasses({ variant: 'secondary' })}>
              {t('howItWorks')}
            </a>
          </div>
        </div>
        <HouseOfShares />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {FEATURES.map(({ icon: Icon, key }) => (
          <Card key={key} className="space-y-3">
            <Icon className="text-primary h-6 w-6" aria-hidden />
            <h2 className="font-medium">{t(`features.${key}.title`)}</h2>
            <p className="text-muted text-sm">{t(`features.${key}.body`)}</p>
          </Card>
        ))}
      </section>

      <section
        id="how-it-works"
        aria-labelledby="how-it-works-title"
        className="scroll-mt-24 space-y-6"
      >
        <h2 id="how-it-works-title" className="text-2xl font-semibold">
          {t('steps.title')}
        </h2>
        <ol className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step} className="border-border flex gap-4 rounded-card border p-5">
              <span
                className="bg-primary/15 text-primary flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                aria-hidden
              >
                {index + 1}
              </span>
              <div className="space-y-1">
                <h3 className="font-medium">{t(`steps.${step}.title`)}</h3>
                <p className="text-muted text-sm">{t(`steps.${step}.body`)}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
