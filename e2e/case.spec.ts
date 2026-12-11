/**
 * Open the case (spec/extras.md → M10): the screws or the keyboard key open
 * it, SW1 unlocks and steps the secret firmwares, and the choice sticks.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { display, open, readClipboard, status, tabIntoKeys } from './helpers.ts';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];
const device = (page: Page) => page.locator('[data-device]');
const sw1 = (page: Page) => page.getByRole('button', { name: 'SW1: next firmware' });
const isOpen = (page: Page) => expect(device(page)).toHaveAttribute('data-case', 'open');
const isClosed = (page: Page) => expect(device(page)).not.toHaveAttribute('data-case');
const storedPrefs = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('lipsum:prefs') ?? '{}'));

/** Click every screw until it falls out. */
async function unscrewAll(page: Page) {
  for (const corner of ['tl', 'tr', 'bl', 'br']) {
    const screw = page.locator(`.screw--${corner}`);
    for (let i = 0; i < 10; i++) {
      if (await screw.evaluate((s) => (s as HTMLElement).dataset.out !== undefined)) break;
      await screw.click();
    }
  }
}

/**
 * Tab to the keyboard-only key (the last stop on the front plate). WebKit
 * only tabs to buttons with Option held, like Safari's default.
 */
async function tabToCaseKey(page: Page) {
  const tab = page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press(tab);
    if (await page.evaluate(() => document.activeElement?.matches('[data-case-key]'))) return;
  }
  throw new Error('Tab never reached the case key');
}

test('unscrewing all four opens the case, without changing the device box', async ({ page }) => {
  await open(page);
  const before = await device(page).boundingBox();
  await unscrewAll(page);
  await isOpen(page);
  await expect(sw1(page)).toBeFocused();
  await expect(status(page)).toHaveText('Case open. Press SW1 to change firmware.');
  await expect(page.locator('[data-case-text]')).toHaveText('Lorem firmware');
  await expect(page.locator('[data-case-tag]')).toHaveText('1/5');
  expect(await device(page).boundingBox()).toEqual(before);
  // The front plate is out of the way and out of the tab order.
  await expect(page.locator('[data-front]')).toHaveJSProperty('inert', true);
  await expect(page.locator('[data-front]')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(
    await page.evaluate(() => innerHeight),
  );
});

test('opening alone unlocks nothing', async ({ page }) => {
  await open(page);
  await unscrewAll(page);
  await isOpen(page);
  await page.keyboard.press('Escape');
  await isClosed(page);
  expect((await storedPrefs(page)).unlocked).toBeUndefined();
  await page.reload();
  await page.getByRole('button', { name: 'Preferences' }).click();
  await expect(page.getByRole('group', { name: 'firmware' })).toHaveCount(0);
});

test('the keyboard key turns out the screws and opens the case', async ({ page, browserName }) => {
  await open(page);
  // At rest it's clipped away; it shows only while focused.
  const caseKey = page.getByRole('button', { name: 'Open the case' });
  expect((await caseKey.boundingBox())?.width ?? 0).toBeLessThanOrEqual(1);
  await tabToCaseKey(page);
  expect((await caseKey.boundingBox())?.width ?? 0).toBeGreaterThan(40);
  await page.keyboard.press('Enter');
  await isOpen(page);
  await expect(page.locator('.screw__head:visible')).toHaveCount(0);
  await expect(sw1(page)).toBeFocused();
  // Inside: SW1, then close case.
  await page.keyboard.press(browserName === 'webkit' ? 'Alt+Tab' : 'Tab');
  await expect(page.getByRole('button', { name: 'close case' })).toBeFocused();
});

test('SW1 unlocks and steps the firmwares; the choice sticks across reloads', async ({
  page,
  browserName,
}) => {
  await open(page);
  await tabToCaseKey(page);
  await page.keyboard.press('Enter');
  await expect(sw1(page)).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText('Secret firmwares unlocked. Service firmware.');
  await expect(page.locator('[data-case-text]')).toHaveText('Service firmware');
  await expect(page.locator('[data-case-tag]')).toHaveText('2/5');
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText('Quest firmware');
  expect(await storedPrefs(page)).toMatchObject({ unlocked: true, firmware: 'quest' });

  // Close: focus goes back to the keys, which now copy quest text.
  await page.keyboard.press('Escape');
  await isClosed(page);
  await expect(status(page)).toHaveText('Case closed');
  await expect(page.getByRole('listbox')).toHaveAccessibleName('Amount to copy, quest firmware');
  await expect(page.locator('[role="listbox"] :focus')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText(/^Copied 1 sentence/);
  const text = await readClipboard(page, browserName);
  if (text !== null) expect(text).not.toMatch(/lorem|ipsum/i);

  // Reload: the boot message names it, then the prompt; prefs show the row.
  await page.reload();
  await expect(display(page)).toContainText('Quest firmware');
  await expect(display(page)).not.toContainText('Quest firmware', { timeout: 4000 });
  await page.getByRole('button', { name: 'Preferences' }).click();
  const row = page.getByRole('group', { name: 'firmware' });
  await expect(row.getByRole('radio', { name: 'quest' })).toBeChecked();
  await row.getByRole('radio', { name: 'lorem' }).check();
  expect((await storedPrefs(page)).firmware).toBe('lorem');
});

test('a key press skips the boot message', async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem(
      'lipsum:prefs',
      JSON.stringify({ version: 1, unlocked: true, firmware: 'painter' }),
    ),
  );
  await open(page);
  await expect(display(page)).toContainText('Painter firmware');
  await page.mouse.move(10, 10); // incidental movement doesn't count
  await expect(display(page)).toContainText('Painter firmware');
  await tabIntoKeys(page);
  await expect(display(page)).not.toContainText('Painter firmware');
});

test('closing puts the screws back, and they open the case again', async ({ page }) => {
  await open(page);
  await unscrewAll(page);
  await isOpen(page);
  await page.getByRole('button', { name: 'close case' }).click();
  await isClosed(page);
  await expect(page.locator('.screw__head:visible')).toHaveCount(4);
  await expect(page.locator('.screw[data-out]')).toHaveCount(0);
  await unscrewAll(page);
  await isOpen(page);
});

test('resizing within a layout keeps the case open and re-places the parts', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  await unscrewAll(page);
  await isOpen(page);
  await page.setViewportSize({ width: 1100, height: 800 });
  await page.waitForTimeout(200);
  await isOpen(page);
  const board = await page.locator('[data-part="board"]').boundingBox();
  expect(board?.width ?? 0).toBeGreaterThan(100);
  await expect(sw1(page)).toBeVisible();
});

test('crossing a breakpoint while open resets the case', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page);
  await unscrewAll(page);
  await isOpen(page);
  await page.setViewportSize({ width: 390, height: 760 });
  await isClosed(page);
  await expect(page.locator('[data-front]')).toBeVisible();
  await expect(page.locator('[data-front]')).toHaveJSProperty('inert', false);
  await expect(page.locator('.screw__head:visible')).toHaveCount(4);
  // And it opens again in the new layout.
  await unscrewAll(page);
  await isOpen(page);
  const board = await page.locator('[data-part="board"]').boundingBox();
  expect(board?.width ?? 0).toBeGreaterThan(100);
});

test('reduced motion: crossfades open and closed', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await tabToCaseKey(page);
  await page.keyboard.press('Enter');
  await isOpen(page);
  await expect(sw1(page)).toBeFocused({ timeout: 1000 });
  await expect(page.locator('.int-board__design:not([hidden]) .int-led')).toHaveCSS(
    'animation-name',
    'none',
  );
  await page.keyboard.press('Escape');
  await isClosed(page);
});

for (const scheme of ['light', 'dark'] as const) {
  test(`axe: case open (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await open(page);
    await unscrewAll(page);
    await expect(sw1(page)).toBeFocused();
    const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
    expect(violations).toEqual([]);
  });
}

test('the Data rows speak the active firmware, and switch with SW1', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) < 860, 'needs both panels on screen');
  await page.addInitScript(() =>
    localStorage.setItem(
      'lipsum:prefs',
      JSON.stringify({ version: 1, unlocked: true, firmware: 'quest' }),
    ),
  );
  await open(page);
  const email = page.locator('.key--row[data-type="email"]');
  const named = (host: RegExp) =>
    expect(email).toHaveAttribute('aria-label', new RegExp(`^Email, [a-z._0-9]+@${host.source}`));
  // A quest hold under a reserved domain; the phone keeps its fiction range.
  await named(
    /(harrowmere|emberhold|hourspire|thornwood|caerodhrain|weepingwold|ashenfells|drownedvale)\.example\./,
  );
  await expect(page.locator('.key--row[data-type="phone"]')).toHaveAttribute(
    'aria-label',
    /^Phone, \(\d{3}\) 555-01\d{2}$/,
  );

  // SW1: quest → hacker, and every row changes voice.
  await unscrewAll(page);
  await isOpen(page);
  await sw1(page).click();
  await expect(status(page)).toHaveText('Hacker firmware');
  await named(/(mainframe|grid|backdoor|sysop|rootshell|zeroday|bbs|wetware)\.example\./);
});
