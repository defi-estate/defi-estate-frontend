'use client';

import { useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import clsx from 'clsx';
import { useTranslations } from 'next-intl';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ShareMosaic } from '@/components/property/ShareMosaic';
import { useShareSelection } from '@/components/property/ShareSelection';
import { tilesForShares } from '@/lib/share-mosaic';

const COLS = 24;
const ROWS = 12;
const TILES = COLS * ROWS;

interface PropertyGalleryProps {
  images: string[];
  propertyName: string;
  /** Shares sold and in total. Without it the photo is shown complete. */
  supply?: { sold: number; total: number };
}

/** Main image with previous/next controls, thumbnails and arrow-key support. */
export function PropertyGallery({ images, propertyName, supply }: PropertyGalleryProps) {
  const t = useTranslations('gallery');
  const selection = useShareSelection();
  const [index, setIndex] = useState(0);
  const total = images.length;
  if (total === 0) return null;

  const sold = supply ? tilesForShares(supply.sold, supply.total, TILES) : TILES;
  /** Nobody can buy more than what is left. */
  const shares = supply && selection ? Math.min(selection.shares, supply.total - supply.sold) : 0;
  const mine = supply ? Math.min(TILES - sold, tilesForShares(shares, supply.total, TILES)) : 0;

  const go = (next: number) => setIndex((next + total) % total);

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft') go(index - 1);
    if (event.key === 'ArrowRight') go(index + 1);
  }

  const controlClass =
    'bg-bg/70 text-text hover:bg-bg absolute top-1/2 -translate-y-1/2 rounded-full p-2 backdrop-blur focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none';

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('label', { name: propertyName })}
      className="space-y-3"
    >
      <div
        className="bg-surface-raised relative aspect-[16/9] w-full overflow-hidden rounded-card"
        tabIndex={total > 1 ? 0 : undefined}
        onKeyDown={total > 1 ? handleKeyDown : undefined}
      >
        <ShareMosaic
          key={images[index]}
          src={images[index]}
          alt={t('image', { index: index + 1, total })}
          cols={COLS}
          rows={ROWS}
          sold={sold}
          mine={mine}
          priority={index === 0}
          sizes="(max-width: 1152px) 100vw, 1152px"
          className="h-full w-full"
        />
        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              className={clsx(controlClass, 'left-3')}
              aria-label={t('previous')}
            >
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              className={clsx(controlClass, 'right-3')}
              aria-label={t('next')}
            >
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </>
        )}
      </div>
      {supply && (
        <ul className="text-muted flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <li className="flex items-center gap-2">
            <span className="bg-text h-3 w-3 rounded-xs" aria-hidden />
            {t('legendSold')}
          </li>
          {mine > 0 && (
            <li className="flex items-center gap-2">
              <span
                className="border-accent bg-accent/30 h-3 w-3 rounded-xs border-2"
                aria-hidden
              />
              {t('legendMine', { count: shares })}
            </li>
          )}
          {sold < TILES && (
            <li className="flex items-center gap-2">
              <span className="border-primary h-3 w-3 rounded-xs border" aria-hidden />
              {t('legendAvailable')}
            </li>
          )}
        </ul>
      )}
      {total > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={t('show', { index: i + 1 })}
              aria-current={i === index ? 'true' : undefined}
              className={clsx(
                'relative h-16 w-24 shrink-0 overflow-hidden rounded-md border-2',
                i === index ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100',
              )}
            >
              <Image src={src} alt="" fill sizes="96px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
