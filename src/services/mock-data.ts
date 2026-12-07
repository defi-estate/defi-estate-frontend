/**
 * Fixture data served when NEXT_PUBLIC_USE_MOCK_API=true (local demos,
 * Lighthouse CI and Playwright). Shapes match src/shared exactly.
 */
import type { Property, TransactionHistoryItem } from '@/shared';

const TIMESTAMP = '2026-01-15T12:00:00.000Z';

function property(
  overrides: Pick<Property, 'id' | 'name' | 'type' | 'location'> & Partial<Property>,
): Property {
  return {
    description: `${overrides.name} is a tokenized income property managed by defi-estate.`,
    status: 'tokenized',
    valuationUsdCents: 250_000_000,
    totalShares: 10_000,
    sharePriceUsdCents: 25_000,
    expectedYieldBps: 650,
    tokenContractId: null,
    imageUrl: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

export const MOCK_PROPERTIES: Property[] = [
  property({
    id: 'sunset-apartments',
    name: 'Sunset Apartments',
    type: 'residential',
    location: { address: 'Rua Augusta 120', city: 'Lisbon', country: 'Portugal' },
    expectedYieldBps: 650,
  }),
  property({
    id: 'harbor-offices',
    name: 'Harbor Offices',
    type: 'commercial',
    location: { address: 'Avenida da Boavista 88', city: 'Porto', country: 'Portugal' },
    valuationUsdCents: 480_000_000,
    totalShares: 20_000,
    sharePriceUsdCents: 24_000,
    expectedYieldBps: 720,
  }),
  property({
    id: 'riverside-lofts',
    name: 'Riverside Lofts',
    type: 'mixed_use',
    location: { address: 'Calle del Río 5', city: 'Madrid', country: 'Spain' },
    expectedYieldBps: 580,
  }),
  property({
    id: 'olive-grove-plot',
    name: 'Olive Grove Plot',
    type: 'land',
    status: 'pending_review',
    location: { address: 'Lote 14', city: 'Évora', country: 'Portugal' },
    valuationUsdCents: 60_000_000,
    totalShares: 5_000,
    sharePriceUsdCents: 12_000,
    expectedYieldBps: 310,
  }),
];

export const MOCK_HISTORY: TransactionHistoryItem[] = [
  {
    id: 'tx-1',
    timestamp: '2026-03-01T09:30:00.000Z',
    propertyId: 'sunset-apartments',
    propertyName: 'Sunset Apartments',
    type: 'mint',
    amount: '25',
    txHash: 'a1b2c3d4e5f6',
    explorerUrl: 'https://stellar.expert/explorer/testnet/tx/a1b2c3d4e5f6',
  },
  {
    id: 'tx-2',
    timestamp: '2026-04-01T09:30:00.000Z',
    propertyId: 'sunset-apartments',
    propertyName: 'Sunset Apartments',
    type: 'yield_claim',
    amount: '13.54',
    txHash: 'f6e5d4c3b2a1',
    explorerUrl: 'https://stellar.expert/explorer/testnet/tx/f6e5d4c3b2a1',
  },
];
