import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { LanguagePicker } from './components/LanguagePicker';

export class InsightsPage extends BasePage {
  readonly path = '/insights';

  readonly languagePicker = new LanguagePicker(this.page);

  constructor(
    page: Page,
    private readonly expectedRows = 6,
  ) {
    super(page);
  }

  get panel(): Locator {
    return this.main.getByTestId('insights-panel');
  }

  get job(): Locator {
    return this.panel.getByTestId('insights-job');
  }

  get lead(): Locator {
    return this.panel.locator(':scope > p');
  }

  get filters(): Locator {
    return this.panel.getByTestId('insights-filters');
  }

  get filterLabels(): Locator {
    return this.filters.locator('label > span');
  }

  get filterOptions(): Locator {
    return this.filters.getByRole('option');
  }

  get rangeSelect(): Locator {
    return this.filters.getByRole('combobox').nth(1);
  }

  get applyButton(): Locator {
    return this.filters.getByRole('button');
  }

  get cardLabels(): Locator {
    return this.panel.locator('div[data-testid^="insights-"] > p:first-child');
  }

  get totalViews(): Locator {
    return this.panel.getByTestId('insights-views').locator('p:nth-of-type(2)');
  }

  get period(): Locator {
    return this.panel.getByTestId('insights-period').locator('p:nth-of-type(2)');
  }

  get generated(): Locator {
    return this.panel.getByTestId('insights-generated');
  }

  get summary(): Locator {
    return this.panel.getByTestId('insights-summary').locator('p:nth-of-type(2)');
  }

  get sectionHeadings(): Locator {
    return this.panel.getByRole('heading', { level: 2 });
  }

  get table(): Locator {
    return this.panel.getByTestId('insights-table');
  }

  get columnHeaders(): Locator {
    return this.table.getByRole('columnheader');
  }

  get rows(): Locator {
    return this.table.locator('tbody tr');
  }

  get chartBars(): Locator {
    return this.panel.getByTestId('insights-chart').locator('rect');
  }

  get dynamicMasks(): Locator[] {
    return [this.job];
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await expect(this.rows).toHaveCount(this.expectedRows);
    await expect(this.chartBars).toHaveCount(this.expectedRows);
    await this.relayoutSelectsWithLoadedFonts();
  }

  private async relayoutSelectsWithLoadedFonts(): Promise<void> {
    await this.page.evaluate(async () => {
      await document.fonts.ready;
    });
    await this.filters.getByRole('combobox').evaluateAll((selects: HTMLElement[]) => {
      for (const select of selects) {
        select.style.display = 'none';
        select.getBoundingClientRect();
        select.style.removeProperty('display');
      }
    });
  }
}
