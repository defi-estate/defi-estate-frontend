/**
 * Fixture data served when NEXT_PUBLIC_USE_MOCK_API=true (local demos,
 * Lighthouse CI and Playwright). Shapes match src/shared exactly. The properties
 * are fictional; their token contracts are deployed on Stellar testnet.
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
    imageUrl: '/photos/sunset-apartments.jpg',
    name: 'Sunset Apartments',
    tokenContractId: 'CAZ6AXA22KQT56OM2H4CS53UGYA53UY5AZZK6WP3BHYCYXTLMKKIBAIP',
    type: 'residential',
    location: { address: 'Rua Augusta 120', city: 'Lisbon', country: 'Portugal' },
    expectedYieldBps: 650,
  }),
  property({
    id: 'harbor-offices',
    imageUrl: '/photos/harbor-offices.jpg',
    name: 'Harbor Offices',
    tokenContractId: 'CBUVTY4SMYJ2HKUV5BNENXJVDTON2UMIOMSXHMOFPGCSRETO4VUHC3H3',
    type: 'commercial',
    location: { address: 'Avenida da Boavista 88', city: 'Porto', country: 'Portugal' },
    valuationUsdCents: 480_000_000,
    totalShares: 20_000,
    sharePriceUsdCents: 24_000,
    expectedYieldBps: 720,
  }),
  property({
    id: 'riverside-lofts',
    imageUrl: '/photos/riverside-lofts.jpg',
    name: 'Riverside Lofts',
    tokenContractId: 'CBLCMRO5Y7DLBTOOWHOJMBXYLJ7XH574YYMR33POEVTBHZBFG7ONTYFP',
    type: 'mixed_use',
    location: { address: 'Calle del Río 5', city: 'Madrid', country: 'Spain' },
    expectedYieldBps: 580,
  }),
  property({
    id: 'olive-grove-plot',
    imageUrl: '/photos/olive-grove-plot.jpg',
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

/** Real testnet transactions from the demo deployment, so the explorer links resolve. */
export const MOCK_HISTORY: TransactionHistoryItem[] = [
  {
    id: 'tx-1',
    timestamp: '2026-12-30T08:48:52Z',
    propertyId: 'sunset-apartments',
    propertyName: 'Sunset Apartments',
    type: 'mint',
    amount: '6500',
    txHash: '7c5255919417a81e53ce192512db46b04123982ae6e6b71ad98dcfe8a71de15d',
    explorerUrl:
      'https://stellar.expert/explorer/testnet/tx/7c5255919417a81e53ce192512db46b04123982ae6e6b71ad98dcfe8a71de15d',
  },
  {
    id: 'tx-2',
    timestamp: '2026-12-30T08:49:17Z',
    propertyId: 'sunset-apartments',
    propertyName: 'Sunset Apartments',
    type: 'yield_claim',
    amount: '25',
    txHash: '46ddd0a88736fc981e3110744526933bc6834197483d957efce145d855e02070',
    explorerUrl:
      'https://stellar.expert/explorer/testnet/tx/46ddd0a88736fc981e3110744526933bc6834197483d957efce145d855e02070',
  },
];
