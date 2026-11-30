export interface PayoutCopy {
  languageIndex: number;
  title: string;
  exportLabel: string;
  pendingStatus: string | null;
}

export interface PayoutCopyByLocale {
  'en-US': PayoutCopy & { pendingStatus: string };
  'pl-PL': PayoutCopy;
  'de-DE': PayoutCopy;
}

export function createPayoutCopy(): PayoutCopyByLocale {
  return {
    'en-US': {
      languageIndex: 0,
      title: 'Payout settings',
      exportLabel: 'Export CSV',
      pendingStatus: 'Pending clearance',
    },
    'pl-PL': {
      languageIndex: 1,
      title: 'Ustawienia wypłat',
      exportLabel: 'Eksportuj CSV',
      pendingStatus: 'Oczekuje na rozliczenie',
    },
    'de-DE': {
      languageIndex: 2,
      title: 'Auszahlungseinstellungen',
      exportLabel: 'CSV exportieren',
      pendingStatus: null,
    },
  };
}
