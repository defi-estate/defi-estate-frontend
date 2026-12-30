'use client';

import { useId, useState } from 'react';
import { useTranslations } from 'next-intl';
import { ShareMosaic } from '@/components/property/ShareMosaic';

const COLS = 16;
const ROWS = 11;
const TOTAL = COLS * ROWS;
const SOLD = 104;

/** Home page demonstration: move the slider and your tiles finish the house. */
export function HouseOfShares() {
  const t = useTranslations('home.house');
  const id = useId();
  const [shares, setShares] = useState(12);

  return (
    <figure className="space-y-4">
      <ShareMosaic
        src="/photos/timber-house.jpg"
        alt={t('alt')}
        cols={COLS}
        rows={ROWS}
        sold={SOLD}
        mine={shares}
        priority
        sizes="(max-width: 1024px) 100vw, 620px"
        className="aspect-[3/2] w-full rounded-card"
      />
      <figcaption className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
          <label htmlFor={id} className="font-medium">
            {t('label')}
          </label>
          <output htmlFor={id} className="text-muted tabular-nums">
            {t('result', { count: shares, total: TOTAL })}
          </output>
        </div>
        <input
          id={id}
          type="range"
          min={0}
          max={TOTAL - SOLD}
          value={shares}
          onChange={(event) => setShares(Number(event.target.value))}
          className="accent-accent h-6 w-full cursor-pointer"
        />
      </figcaption>
    </figure>
  );
}
