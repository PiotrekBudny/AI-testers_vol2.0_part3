export interface InsightCopy {
  languageIndex: number;
  title: string;
  jobLabel: string;
  lead: string;
  filterLabels: string[];
  filterOptions: string[];
  applyLabel: string;
  cardLabels: string[];
  totalViews: string;
  period: string;
  generated: string;
  summary: string;
  sectionHeadings: string[];
  columnHeaders: string[];
}

export interface InsightCopyByLocale {
  'en-US': InsightCopy;
  'pl-PL': InsightCopy;
  'de-DE': InsightCopy;
}

export function createInsightCopy(): InsightCopyByLocale {
  return {
    'en-US': {
      languageIndex: 0,
      title: 'Creator insights',
      jobLabel: 'Job',
      lead: 'How your work performed in the selected period.',
      filterLabels: ['Category', 'Range'],
      filterOptions: ['All categories', 'Last 30 days', 'Last 90 days'],
      applyLabel: 'Apply filters',
      cardLabels: ['Total revenue', 'Total views', 'Reporting period', 'Revenue overview'],
      totalViews: '19,270',
      period: 'Dec 16, 2025 – Jan 15, 2026',
      generated: 'Generated 10:00:00 AM',
      summary: '6 artworks generated revenue in this period.',
      sectionHeadings: ['Views by artwork', 'Performance by artwork'],
      columnHeaders: ['Artwork', 'Views', 'Favorites', 'Revenue'],
    },
    'pl-PL': {
      languageIndex: 1,
      title: 'Statystyki twórcy',
      jobLabel: 'Zadanie',
      lead: 'Jak Twoje prace radziły sobie w wybranym okresie.',
      filterLabels: ['Kategoria', 'Zakres'],
      filterOptions: ['Wszystkie kategorie', 'Ostatnie 30 dni', 'Ostatnie 90 dni'],
      applyLabel: 'Zastosuj filtry',
      cardLabels: ['Przychód łącznie', 'Wyświetlenia łącznie', 'Okres raportowania', 'Podsumowanie przychodów'],
      totalViews: '19 270',
      period: '16 gru 2025 – 15 sty 2026',
      generated: 'Wygenerowano 10:00:00',
      summary: '6 prac wygenerowało przychód w tym okresie.',
      sectionHeadings: ['Wyświetlenia wg pracy', 'Wyniki wg pracy'],
      columnHeaders: ['Praca', 'Wyświetlenia', 'Ulubione', 'Przychód'],
    },
    'de-DE': {
      languageIndex: 2,
      title: 'Ersteller-Statistiken',
      jobLabel: 'Auftrag',
      lead: 'So haben sich Ihre Werke im ausgewählten Zeitraum geschlagen.',
      filterLabels: ['Kategorie', 'Zeitraum'],
      filterOptions: ['Alle Kategorien', 'Letzte 30 Tage', 'Letzte 90 Tage'],
      applyLabel: 'Filter anwenden',
      cardLabels: ['Gesamtumsatz', 'Aufrufe insgesamt', 'Berichtszeitraum', 'Umsatzübersicht'],
      totalViews: '19.270',
      period: '16. Dez. 2025 – 15. Jan. 2026',
      generated: 'Erstellt 10:00:00',
      summary: '6 Kunstwerke haben in diesem Zeitraum Umsatz erwirtschaftet.',
      sectionHeadings: ['Aufrufe nach Kunstwerk', 'Leistung nach Kunstwerk'],
      columnHeaders: ['Kunstwerk', 'Aufrufe', 'Favoriten', 'Umsatz'],
    },
  };
}
