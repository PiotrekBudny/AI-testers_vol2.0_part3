export interface ActivityMock {
  id: string;
  type: 'sale' | 'bid' | 'listing' | 'favorite';
  actorName: string;
  actorAvatar: string;
  artworkId: string;
  artworkTitle: string;
  createdAt: string;
}

export function createActivityMocks(count?: number): ActivityMock[] {
  const activities: ActivityMock[] = [
    {
      id: 'act-001',
      type: 'sale',
      actorName: 'Sarah Johnson',
      actorAvatar: '/avatars/avatar-01.svg',
      artworkId: 'art-001',
      artworkTitle: 'Neon Horizon',
      createdAt: '2026-01-15T09:48:00Z',
    },
    {
      id: 'act-002',
      type: 'bid',
      actorName: 'Maya Chen',
      actorAvatar: '/avatars/avatar-02.svg',
      artworkId: 'art-009',
      artworkTitle: 'Pixel Rain',
      createdAt: '2026-01-15T09:15:00Z',
    },
    {
      id: 'act-003',
      type: 'listing',
      actorName: 'Maximiliana Oyelaran-Fitzgerald',
      actorAvatar: '/avatars/avatar-03.svg',
      artworkId: 'art-010',
      artworkTitle: 'Silent Harbor at the Edge of a Very Long Winter Evening',
      createdAt: '2026-01-15T07:00:00Z',
    },
    {
      id: 'act-004',
      type: 'favorite',
      actorName: 'Zara Okonkwo',
      actorAvatar: '/avatars/avatar-04.svg',
      artworkId: 'art-008',
      artworkTitle: 'Midnight Garden',
      createdAt: '2026-01-15T02:00:00Z',
    },
    {
      id: 'act-005',
      type: 'sale',
      actorName: 'Liam Novak',
      actorAvatar: '/avatars/avatar-01.svg',
      artworkId: 'art-012',
      artworkTitle: 'Fox & Fireflies',
      createdAt: '2026-01-14T10:00:00Z',
    },
    {
      id: 'act-006',
      type: 'bid',
      actorName: 'Tomás Silva',
      actorAvatar: '/avatars/avatar-02.svg',
      artworkId: 'art-011',
      artworkTitle: 'Glass Cathedral',
      createdAt: '2026-01-12T10:00:00Z',
    },
  ];
  return activities.slice(0, count);
}
