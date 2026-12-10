import { expect, type Page, test } from '@playwright/test';
import { display, key, open, paragraphCount, readClipboard } from './helpers.ts';

const prefsKey = (page: Page) => page.getByRole('button', { name: 'Preferences' });
const dialog = (page: Page) => page.getByRole('dialog', { name: 'preferences' });

async function openPrefs(page: Page) {
  await prefsKey(page).click();
  await expect(dialog(page)).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await open(page);
});

test('opens as a modal back panel; Escape and close return focus to ⚙', async ({ page }) => {
  await prefsKey(page).focus();
  await page.keyboard.press('Enter');
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog(page)).toBeHidden();
  await expect(prefsKey(page)).toBeFocused();

  await openPrefs(page);
  await dialog(page).getByRole('button', { name: 'close' }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(prefsKey(page)).toBeFocused();
});

test('clicking the backdrop closes it', async ({ page }) => {
  await openPrefs(page);
  await page.mouse.click(5, 5);
  await expect(dialog(page)).toBeHidden();
});

test('preferences change the copied text', async ({ page, browserName }) => {
  await openPrefs(page);
  await dialog(page)
    .getByRole('switch', { name: /Start with/ })
    .click();
  await dialog(page)
    .getByRole('switch', { name: /Wrap paragraphs/ })
    .click();
  await page.keyboard.press('Escape');

  await key(page, '3 words').click();
  await expect(display(page)).toContainText('Copied 3 words');
  const words = await readClipboard(page, browserName);
  if (words !== null) expect(words).toBe('Lorem Ipsum Dolor');

  await key(page, '2 paragraphs').click();
  await expect(display(page)).toContainText('Copied 2 paragraphs');
  const html = await readClipboard(page, browserName);
  if (html !== null) {
    expect(html.split('\n')).toHaveLength(2);
    for (const line of html.split('\n')) expect(line).toMatch(/^<p>.+<\/p>$/);
    expect(html.startsWith('<p>Lorem ipsum dolor sit amet, consectetur adipiscing elit.')).toBe(
      true,
    );
  }
});

test('defaults: random text (no Lorem ipsum opening), plain paragraphs', async ({
  page,
  browserName,
}) => {
  await key(page, '2 paragraphs').click();
  await expect(display(page)).toContainText('Copied 2 paragraphs');
  const text = await readClipboard(page, browserName);
  if (text !== null) {
    expect(text.startsWith('Lorem ipsum dolor sit amet, consectetur adipiscing elit.')).toBe(false);
    expect(paragraphCount(text)).toBe(2);
    expect(text).not.toContain('<p>');
  }
});

test('theme and accent apply immediately, persist, and paint before the app loads', async ({
  page,
}) => {
  await openPrefs(page);
  await dialog(page).getByRole('radio', { name: 'graphite' }).check();
  await dialog(page).getByRole('radio', { name: 'ochre' }).check();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-theme', 'graphite');
  await expect(html).toHaveAttribute('data-accent', 'ochre');

  // Reload with the app's JavaScript blocked: only the inline pre-paint
  // script can have applied the theme, so the first paint is already right.
  await page.route(/\/assets\/.*\.js$/, (route) => route.abort());
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', 'graphite');
  await expect(html).toHaveAttribute('data-accent', 'ochre');
  const metas = await page
    .locator('meta[name="theme-color"]')
    .evaluateAll((ms) => ms.map((m) => m.getAttribute('content')));
  expect(metas).toEqual(['#161616', '#161616']);
  await expect(html).not.toHaveAttribute('data-ready');

  // Back to system: the attribute goes and each scheme gets its own color again.
  await page.unroute(/\/assets\/.*\.js$/);
  await page.reload();
  await openPrefs(page);
  await dialog(page).getByRole('radio', { name: 'system' }).check();
  await expect(html).not.toHaveAttribute('data-theme');
  const systemMetas = await page
    .locator('meta[name="theme-color"]')
    .evaluateAll((ms) => ms.map((m) => m.getAttribute('content')));
  expect(systemMetas).toEqual(['#e4e4e1', '#161616']);
});

test('the dialog reflects saved preferences when reopened', async ({ page }) => {
  await openPrefs(page);
  await dialog(page)
    .getByRole('switch', { name: /Key click/ })
    .click();
  await page.keyboard.press('Escape');
  await page.reload();
  await openPrefs(page);
  await expect(dialog(page).getByRole('switch', { name: /Key click/ })).not.toBeChecked();
  await expect(dialog(page).getByRole('switch', { name: /Start with/ })).not.toBeChecked();
  await expect(dialog(page).getByRole('radio', { name: 'orange' })).toBeChecked();
});

test('key clicks play by default and stop when switched off', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { clicks: number }).clicks = 0;
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      override createBufferSource() {
        (window as unknown as { clicks: number }).clicks++;
        return super.createBufferSource();
      }
    };
  });
  await page.reload();
  const clicks = () => page.evaluate(() => (window as unknown as { clicks: number }).clicks);

  await key(page, '1 word').click();
  await expect.poll(clicks).toBeGreaterThanOrEqual(2); // down and up

  await openPrefs(page);
  await dialog(page)
    .getByRole('switch', { name: /Key click/ })
    .click();
  await page.keyboard.press('Escape');
  const before = await clicks();
  await key(page, '2 words').click();
  await expect(page.locator('[data-display]')).toContainText('Copied 2 words');
  await page.waitForTimeout(200);
  expect(await clicks()).toBe(before);
});

test('the ⚙ key and the panel controls click too', async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { clicks: number }).clicks = 0;
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      override createBufferSource() {
        (window as unknown as { clicks: number }).clicks++;
        return super.createBufferSource();
      }
    };
  });
  await page.reload();
  const clicks = () => page.evaluate(() => (window as unknown as { clicks: number }).clicks);

  await openPrefs(page);
  await expect.poll(clicks).toBe(2); // ⚙ down and up

  await dialog(page).getByRole('radio', { name: 'navy' }).check();
  await expect.poll(clicks).toBe(4);
  await dialog(page)
    .getByRole('switch', { name: /Wrap paragraphs/ })
    .click();
  await expect.poll(clicks).toBe(6);

  // Keyboard too: arrow through the radios, Space on a switch.
  await dialog(page).getByRole('radio', { name: 'navy' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(clicks).toBe(8);
  await expect(dialog(page).getByRole('radio', { name: 'ochre' })).toBeChecked();

  await dialog(page).getByRole('button', { name: 'close' }).click();
  await expect.poll(clicks).toBe(10);
});

test('blocked storage: still works with defaults, changes still apply', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await openPrefs(page);
  await dialog(page).getByRole('radio', { name: 'navy' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-accent', 'navy');
});
