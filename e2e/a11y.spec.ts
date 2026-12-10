import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { key, open } from './helpers.ts';

for (const scheme of ['light', 'dark'] as const) {
  test(`axe: no violations (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    const idle = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(idle.violations).toEqual([]);

    // With a selection, lit keys and the display tag showing.
    await page.keyboard.press('Tab');
    await page.keyboard.press('ArrowDown');
    await key(page, '1 sentence').waitFor();
    const selected = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(selected.violations).toEqual([]);
  });
}
