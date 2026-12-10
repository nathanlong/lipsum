import { expect, type Page } from '@playwright/test';

export const key = (page: Page, name: string) => page.getByRole('option', { name, exact: true });
export const display = (page: Page) => page.locator('[data-display]');
export const status = (page: Page) => page.getByRole('status');

export async function open(page: Page) {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
}

/** Clipboard contents (Chromium only), or null where tests can't read it. */
export async function readClipboard(page: Page, browserName: string): Promise<string | null> {
  if (browserName !== 'chromium') return null; // includes touch-chromium
  return page.evaluate(() => navigator.clipboard.readText());
}

export const sentenceCount = (text: string) => text.split(/(?<=\.) (?=[A-Z])/).length;
export const paragraphCount = (text: string) => text.split('\n\n').length;

/** The idle hint: "Choose an amount" (Text tab), "… or a value" (both panels). */
export const HINT = /^Choose an amount( or a value)?$/;

/**
 * Tab until focus enters the key grid. With tabs (phones) the switch comes
 * first; side by side there's no switch.
 */
export async function tabIntoKeys(page: Page) {
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    const inKeys = await page.evaluate(
      () => document.activeElement?.closest('[role="listbox"]') !== null,
    );
    if (inKeys) return;
  }
  throw new Error('Tab never reached the key grid');
}

export const copyKey = (page: Page) => page.locator('[data-copy]');
export const copyWrap = (page: Page) => page.locator('[data-copy-wrap]');
