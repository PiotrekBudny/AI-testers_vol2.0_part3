import { expect, test } from '../src/fixtures/test';
import { createInsightCopy } from '../src/mocks/insightCopy';
import { createInsightMocks } from '../src/mocks/insightMocks';
import { mockInsightsApi } from '../src/mocks/mockInsightsApi';
import { LOCALE_PROJECT_OPTIONS } from '../src/support/environment.mjs';

const copy = createInsightCopy();

for (const [project, { locale }] of Object.entries(LOCALE_PROJECT_OPTIONS)) {
  test.describe(`Creator insights in ${locale}`, { tag: `@${project}` }, () => {
    const expected = copy[locale];
    const language = locale.split('-')[0];
    const otherLanguage = copy[language === 'en' ? 'pl-PL' : 'en-US'];

    test.beforeEach(async ({ page, insightsPage }) => {
      await insightsPage.fixDate();
      await mockInsightsApi(page, createInsightMocks());
      await insightsPage.goto();
      await insightsPage.languagePicker.select(expected.languageIndex);
      await expect(insightsPage.heading).toHaveText(expected.title);
    });

    test('shows localized header and filters', async ({ insightsPage }) => {
      await expect(insightsPage.job).toHaveText(new RegExp(`^${expected.jobLabel}: [0-9A-F]+$`));
      await expect(insightsPage.lead).toHaveText(expected.lead);
      await expect(insightsPage.filterLabels).toHaveText(expected.filterLabels);
      await expect(insightsPage.filterOptions).toHaveText(expected.filterOptions);
      await expect(insightsPage.applyButton).toHaveText(expected.applyLabel);
    });

    test('shows localized summary cards and table headings', async ({ insightsPage }) => {
      await expect(insightsPage.cardLabels).toHaveText(expected.cardLabels);
      await expect(insightsPage.totalViews).toHaveText(expected.totalViews);
      await expect(insightsPage.period).toHaveText(expected.period);
      await expect(insightsPage.generated).toHaveText(expected.generated);
      await expect(insightsPage.summary).toHaveText(expected.summary);
      await expect(insightsPage.sectionHeadings).toHaveText(expected.sectionHeadings);
      await expect(insightsPage.columnHeaders).toHaveText(expected.columnHeaders);
    });

    test('page matches its screenshot baseline', async ({ page, insightsPage }) => {
      await expect(page).toHaveScreenshot('insights.png', { fullPage: true, mask: insightsPage.dynamicMasks });
    });

    test.fixme('formats the reporting period in the selected language', {
      annotation: { type: 'bug', description: 'Dates and times follow the browser locale, not the selected language.' },
    }, async ({ insightsPage }) => {
      await insightsPage.languagePicker.select(otherLanguage.languageIndex);
      await expect(insightsPage.heading).toHaveText(otherLanguage.title);
      await expect(insightsPage.period).toHaveText(otherLanguage.period);
    });

    if (language !== 'en') {
      test.fixme('has no horizontal scroll at 320px', {
        annotation: { type: 'bug', description: 'The artwork table overflows its card at 320px.' },
      }, async ({ page, insightsPage }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await expect
          .poll(() => insightsPage.document.evaluate((element) => element.scrollWidth - element.clientWidth))
          .toBe(0);
      });
    }

    test.describe('accessibility and localization', { tag: '@aria' }, () => {
      test('main content matches its accessibility snapshot', async ({ insightsPage }) => {
        await expect(insightsPage.main).toMatchAriaSnapshot({ name: 'insights.aria.yml' });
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
        async ({ insightsPage }) => {
          await expect(insightsPage.document).toHaveAttribute('lang', new RegExp(`^${language}(?:-|$)`, 'i'));
        },
      );
    });
  });
}
