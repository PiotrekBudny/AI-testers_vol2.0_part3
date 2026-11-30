import { expect, test } from '@playwright/test';
import { PayoutsPage } from '../src/pages/PayoutsPage';
import { LOCALE_PROJECT_OPTIONS } from '../src/support/environment.mjs';

const copy = {
  'en-US': {
    languageLabel: 'English',
    title: 'Payout settings',
    exportLabel: 'Export CSV',
    pendingStatus: 'Pending clearance',
  },
  'pl-PL': {
    languageLabel: 'Polski',
    title: 'Ustawienia wypłat',
    exportLabel: 'Eksportuj CSV',
    pendingStatus: 'Oczekuje na rozliczenie',
  },
  'de-DE': {
    languageLabel: 'Deutsch',
    title: 'Auszahlungseinstellungen',
    exportLabel: 'CSV exportieren',
    pendingStatus: null,
  },
};

for (const [project, { locale }] of Object.entries(LOCALE_PROJECT_OPTIONS)) {
  test.describe(`Payout settings in ${locale}`, { tag: `@${project}` }, () => {
    const { languageLabel, title, exportLabel, pendingStatus } = copy[locale];
    const language = locale.split('-')[0];
    let payouts: PayoutsPage;

    test.beforeEach(async ({ page }) => {
      payouts = new PayoutsPage(page);
      await payouts.fixDate();
      await payouts.goto();
      await payouts.selectLanguage(languageLabel);
      await expect(payouts.heading).toHaveText(title);
    });

    test('shows the export control', async () => {
      await expect(payouts.exportControl).toBeVisible();
      await expect(payouts.exportControl).toHaveText(exportLabel);
    });

    if (pendingStatus) {
      test('shows the localized pending clearance status', async () => {
        await expect(payouts.pendingStatus).toHaveText(pendingStatus);
      });
    } else {
      test.fixme('shows the localized pending clearance status', {
        annotation: { type: 'bug', description: 'German payouts show Pending clearance.' },
      }, async () => {
        await expect(payouts.pendingStatus).toHaveText(/\S/);
        await expect(payouts.pendingStatus).not.toHaveText('Pending clearance');
      });
    }

    test('page matches its screenshot baseline', async ({ page }) => {
      await expect(page).toHaveScreenshot('payouts.png', { fullPage: true, mask: payouts.dynamicMasks });
    });

    test.describe('accessibility and localization', { tag: '@aria' }, () => {
      test('main content matches its accessibility snapshot', async () => {
        await expect(payouts.main).toMatchAriaSnapshot({ name: 'payouts.aria.yml' });
      });

      const documentLanguageTest = language === 'en' ? test : test.fixme;
      documentLanguageTest(
        'declares the selected document language',
        {
          annotation:
            language === 'en'
              ? []
              : { type: 'bug', description: 'The document keeps lang="en" after changing language.' },
        },
        async () => {
          await expect(payouts.document).toHaveAttribute('lang', new RegExp(`^${language}(?:-|$)`, 'i'));
        },
      );

      test.fixme('Export CSV is a native button reachable by Tab', {
        annotation: { type: 'bug', description: 'Export CSV is a clickable div without a button role or Tab stop.' },
      }, async ({ page }) => {
        const exportButton = payouts.exportControl;
        await expect(exportButton).toHaveRole('button');
        await expect(exportButton).toHaveAccessibleName(exportLabel);
        await expect(exportButton).toHaveJSProperty('tagName', 'BUTTON');
        await payouts.saveButton.focus();
        await page.keyboard.press('Tab');
        await expect(exportButton).toBeFocused();
      });
    });
  });
}
