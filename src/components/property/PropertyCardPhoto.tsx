import { ShareMosaic } from '@/components/property/ShareMosaic';
import { tilesForShares } from '@/lib/share-mosaic';
import { getTokenSupply } from '@/lib/soroban';
import type { Property } from '@/shared';

const COLS = 12;
const ROWS = 7;

/** Card photo, built up to the share of the property that is sold on-chain. */
export async function PropertyCardPhoto({ property, src }: { property: Property; src: string }) {
  const supply = property.tokenContractId
    ? await getTokenSupply(property.tokenContractId).catch(() => null)
    : null;
  const total = COLS * ROWS;
  // Not tokenized yet: still a drawing. Supply unknown: show the whole photo.
  const sold = !property.tokenContractId
    ? 0
    : supply
      ? tilesForShares(Number(supply.totalSupply), Number(supply.maxSupply), total)
      : total;

  return (
    <ShareMosaic
      src={src}
      alt=""
      cols={COLS}
      rows={ROWS}
      sold={sold}
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
      className="h-full w-full"
    />
  );
}
