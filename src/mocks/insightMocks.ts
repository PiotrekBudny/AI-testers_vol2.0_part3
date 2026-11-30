export type InsightCategory = 'digital-art' | '3d-render' | 'photography' | 'illustration';

export interface InsightMock {
  id: string;
  artworkId: string;
  title: string;
  category: InsightCategory;
  views: number;
  favorites: number;
  revenueCents: number;
}

export function createInsightMocks(count?: number): InsightMock[] {
  const items: InsightMock[] = [
    {
      id: 'ins-001',
      artworkId: 'art-001',
      title: 'Neon Horizon',
      category: 'digital-art',
      views: 5120,
      favorites: 335,
      revenueCents: 124500,
    },
    {
      id: 'ins-002',
      artworkId: 'art-004',
      title: 'Chromatic Drift',
      category: '3d-render',
      views: 4230,
      favorites: 285,
      revenueCents: 14500,
    },
    {
      id: 'ins-003',
      artworkId: 'art-002',
      title: 'Silent Harbour at First Light, Seen from the Old Northern Breakwater',
      category: 'photography',
      views: 3480,
      favorites: 198,
      revenueCents: 7800,
    },
    {
      id: 'ins-004',
      artworkId: 'art-007',
      title: 'Paper Lanterns',
      category: 'illustration',
      views: 2760,
      favorites: 178,
      revenueCents: 6300,
    },
    {
      id: 'ins-005',
      artworkId: 'art-005',
      title: 'Iron Bloom',
      category: '3d-render',
      views: 2150,
      favorites: 140,
      revenueCents: 11900,
    },
    {
      id: 'ins-006',
      artworkId: 'art-003',
      title: 'Dust and Gold',
      category: 'photography',
      views: 1530,
      favorites: 97,
      revenueCents: 5400,
    },
  ];
  return items.slice(0, count);
}
