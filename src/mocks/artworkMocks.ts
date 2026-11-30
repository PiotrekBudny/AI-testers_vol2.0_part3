export type ArtworkCategory = 'digital-art' | 'photography' | '3d-render' | 'illustration';

export interface ArtworkMock {
  id: string;
  title: string;
  artistId: 'artist-01' | 'artist-02' | 'artist-03' | 'artist-04';
  category: ArtworkCategory;
  priceCents: number;
  image: string;
  description: string;
  createdAt: string;
}

export function createArtworkMocks(count?: number): ArtworkMock[] {
  const items: ArtworkMock[] = [
    {
      id: 'art-001',
      title: 'Cobalt Skyline',
      artistId: 'artist-01',
      category: 'digital-art',
      priceCents: 12000,
      image: '/artworks/art-001.svg',
      description: 'A city silhouette washed in layered blue gradients.',
      createdAt: '2026-01-12T10:00:00Z',
    },
    {
      id: 'art-002',
      title: 'Rain on the Evening Platform While the Last Northbound Train Waits',
      artistId: 'artist-02',
      category: 'photography',
      priceCents: 8550,
      image: '/artworks/art-002.svg',
      description: 'Commuters and signal lights reflected on a wet station platform.',
      createdAt: '2026-01-11T10:00:00Z',
    },
    {
      id: 'art-003',
      title: 'Prism Orchard',
      artistId: 'artist-03',
      category: '3d-render',
      priceCents: 125000,
      image: '/artworks/art-003.svg',
      description: 'Rendered glass trees bearing faceted fruit.',
      createdAt: '2026-01-10T10:00:00Z',
    },
    {
      id: 'art-004',
      title: 'Paper Lanterns',
      artistId: 'artist-04',
      category: 'illustration',
      priceCents: 950,
      image: '/artworks/art-004.svg',
      description: 'Ink drawing of lanterns drifting over a quiet river.',
      createdAt: '2026-01-09T10:00:00Z',
    },
    {
      id: 'art-005',
      title: 'Signal Bloom',
      artistId: 'artist-01',
      category: 'digital-art',
      priceCents: 18000,
      image: '/artworks/art-005.svg',
      description: 'Radio waves drawn as unfolding petals.',
      createdAt: '2026-01-08T10:00:00Z',
    },
    {
      id: 'art-006',
      title: 'Copper Doorway',
      artistId: 'artist-02',
      category: 'photography',
      priceCents: 9200,
      image: '/artworks/art-006.svg',
      description: 'A weathered entrance photographed in low afternoon light.',
      createdAt: '2026-01-07T10:00:00Z',
    },
    {
      id: 'art-007',
      title: 'Hollow Moon Station',
      artistId: 'artist-03',
      category: '3d-render',
      priceCents: 32000,
      image: '/artworks/art-007.svg',
      description: 'An orbital habitat built inside a pale crescent.',
      createdAt: '2026-01-06T10:00:00Z',
    },
    {
      id: 'art-008',
      title: 'Fern Study',
      artistId: 'artist-04',
      category: 'illustration',
      priceCents: 7800,
      image: '/artworks/art-008.svg',
      description: 'Botanical linework of unfurling fern fronds.',
      createdAt: '2026-01-05T10:00:00Z',
    },
    {
      id: 'art-009',
      title: 'Static Tide',
      artistId: 'artist-01',
      category: 'digital-art',
      priceCents: 14500,
      image: '/artworks/art-009.svg',
      description: 'Pixel waves breaking against a dark grid.',
      createdAt: '2026-01-04T10:00:00Z',
    },
    {
      id: 'art-010',
      title: 'Ferry at First Light',
      artistId: 'artist-02',
      category: 'photography',
      priceCents: 11000,
      image: '/artworks/art-010.svg',
      description: 'A long exposure of a ferry leaving a misty pier.',
      createdAt: '2026-01-03T10:00:00Z',
    },
    {
      id: 'art-011',
      title: 'Marble Atrium',
      artistId: 'artist-03',
      category: '3d-render',
      priceCents: 28000,
      image: '/artworks/art-011.svg',
      description: 'A rendered hall of veined stone and skylights.',
      createdAt: '2026-01-02T10:00:00Z',
    },
    {
      id: 'art-012',
      title: 'Owl and Compass',
      artistId: 'artist-04',
      category: 'illustration',
      priceCents: 8900,
      image: '/artworks/art-012.svg',
      description: 'A storybook owl perched on a brass compass.',
      createdAt: '2026-01-01T10:00:00Z',
    },
  ];
  return items.slice(0, count);
}
