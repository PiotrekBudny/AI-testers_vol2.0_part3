import { expect, test } from '../src/fixtures/test';
import { createPayoutCopy } from '../src/mocks/payoutCopy';
import { LOCALE_PROJECT_OPTIONS } from '../src/support/environment.mjs';

const copy = createPayoutCopy();

for (const [project, { locale }] of Object.entries(LOCALE_PROJECT_OPTIONS)) {
  test.describe(`Payout settings in ${locale}`, { tag: `@${project}` }, () => {
    const { languageIndex, title, exportLabel, pendingStatus } = copy[locale];
    const language = locale.split('-')[0];

    test.beforeEach(async ({ payoutsPage }) => {
      await payoutsPage.fixDate();
      await payoutsPage.goto();
      await payoutsPage.languagePicker.select(languageIndex);
      await expect(payoutsPage.heading).toHaveText(title);
    });

    test('shows the export control', async ({ payoutsPage }) => {
      await expect(payoutsPage.exportControl).toBeVisible();
      await expect(payoutsPage.exportControl).toHaveText(exportLabel);
    });

    if (pendingStatus) {
      test('shows the localized pending clearance status', async ({ payoutsPage }) => {
        await expect(payoutsPage.pendingStatus).toHaveText(pendingStatus);
      });
    } else {
      test.fixme('shows the localized pending clearance status', {
        annotation: { type: 'bug', description: 'German payouts show Pending clearance.' },
      }, async ({ payoutsPage }) => {
        await expect(payoutsPage.pendingStatus).toHaveText(/\S/);
        await expect(payoutsPage.pendingStatus).not.toHaveText(copy['en-US'].pendingStatus);
      });
    }

    test('page matches its screenshot baseline', async ({ page, payoutsPage }) => {
      await expect(page).toHaveScreenshot('payouts.png', { fullPage: true, mask: payoutsPage.dynamicMasks });
    });

    test.describe('accessibility and localization', { tag: '@aria' }, () => {
      test('main content matches its accessibility snapshot', async ({ payoutsPage }) => {
        await expect(payoutsPage.main).toMatchAriaSnapshot({ name: 'payouts.aria.yml' });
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
        async ({ payoutsPage }) => {
          await expect(payoutsPage.document).toHaveAttribute('lang', new RegExp(`^${language}(?:-|$)`, 'i'));
        },
      );

      test.fixme('Export CSV is a native button reachable by Tab', {
        annotation: { type: 'bug', description: 'Export CSV is a clickable div without a button role or Tab stop.' },
      }, async ({ page, payoutsPage }) => {
        const exportButton = payoutsPage.exportControl;
        await expect(exportButton).toHaveRole('button');
        await expect(exportButton).toHaveAccessibleName(exportLabel);
        await expect(exportButton).toHaveJSProperty('tagName', 'BUTTON');
        await payoutsPage.saveButton.focus();
        await page.keyboard.press('Tab');
        await expect(exportButton).toBeFocused();
      });
    });
  });
}
