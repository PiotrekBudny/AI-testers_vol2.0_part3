import { expect, test } from '@playwright/test';
import { PayoutsPage } from '../src/pages/PayoutsPage';
import { LOCALE_PROJECT_OPTIONS } from '../src/support/environment.mjs';

const copy = {
  'en-US': { languageLabel: 'English', title: 'Payout settings', exportLabel: 'Export CSV' },
  'pl-PL': { languageLabel: 'Polski', title: 'Ustawienia wypłat', exportLabel: 'Eksportuj CSV' },
  'de-DE': { languageLabel: 'Deutsch', title: 'Auszahlungseinstellungen', exportLabel: 'CSV exportieren' },
};

for (const [project, { locale }] of Object.entries(LOCALE_PROJECT_OPTIONS)) {
  test.describe(`Payout settings in ${locale}`, { tag: `@${project}` }, () => {
    const { languageLabel, title, exportLabel } = copy[locale];
    const language = locale.split('-')[0];
    let payouts: PayoutsPage;

    test.beforeEach(async ({ page }) => {
      payouts = new PayoutsPage(page);
      await payouts.goto();
      await payouts.selectLanguage(languageLabel);
      await expect(payouts.heading).toHaveText(title);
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

      if (language !== 'en') {
        const pendingStatusTest = language === 'de' ? test.fixme : test;
        pendingStatusTest(
          'does not show the English pending clearance status',
          {
            annotation: language === 'de' ? { type: 'bug', description: 'German payouts show Pending clearance.' } : [],
          },
          async () => {
            await expect(payouts.englishPendingStatus).toHaveCount(0);
          },
        );
      }

      test.fixme('Export CSV is a native button reachable by Tab', {
        annotation: { type: 'bug', description: 'Export CSV is a clickable div without a button role or Tab stop.' },
      }, async ({ page }) => {
        const exportButton = payouts.exportButton(exportLabel);
        await expect(exportButton).toBeVisible();
        await expect(exportButton).toHaveJSProperty('tagName', 'BUTTON');
        await payouts.saveButton.focus();
        await page.keyboard.press('Tab');
        await expect(exportButton).toBeFocused();
      });
    });

    test.fixme('page matches its screenshot baseline', {
      annotation: { type: 'bug', description: 'The reference is randomized on every load and the date drifts.' },
    }, async ({ page }) => {
      await expect(page).toHaveScreenshot('payouts.png', { fullPage: true });
    });
  });
}
