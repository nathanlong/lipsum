import { expect, type Page, test } from '@playwright/test';
import { display, HINT, open, readClipboard, status } from './helpers.ts';

const row = (page: Page, id: string) => page.locator(`.key--row[data-type="${id}"]`);
const tape = (page: Page, id: string) => row(page, id).locator('.tape__value');
/** The value a row will copy (its accessible name is "Type, value"). */
const value = async (page: Page, id: string) =>
  ((await row(page, id).getAttribute('aria-label')) ?? '').replace(/^[^,]+, /, '');

const EMAIL = /^[a-z][a-z0-9._]*@example\.(com|net|org)$/;
const PHONE = /^\(\d{3}\) 555-01\d{2}$/;

test.describe('side by side (desktop)', () => {
  test('both panels show at once, with every data type previewed', async ({ page }) => {
    await open(page);
    await expect(page.getByRole('tablist')).toHaveCount(0);
    await expect(page.locator('.key--row')).toHaveCount(12);
    await expect(page.locator('[role="option"]').first()).toBeVisible();
    expect(await tape(page, 'email').textContent()).toMatch(EMAIL);
    expect(await tape(page, 'phone').textContent()).toMatch(PHONE);
    expect(await tape(page, 'full-address').textContent()).toMatch(/\n.+, [A-Z]{2} \d{5}$/);
  });

  test('hover lights the row and names it on the display; leaving restores the hint', async ({
    page,
  }) => {
    await open(page);
    await row(page, 'email').hover();
    await expect(display(page)).toContainText('Copy email');
    await expect(row(page, 'email')).toHaveClass(/is-lit/);
    await page.mouse.move(5, 5);
    await expect(display(page).locator('.display__text')).toHaveText(HINT);
    await expect(row(page, 'email')).not.toHaveClass(/is-lit/);
  });

  test('click copies exactly the preview, announces it, then the row gets a new value', async ({
    page,
    browserName,
  }) => {
    await open(page);
    const before = await value(page, 'email');
    expect(before).toMatch(EMAIL);
    await row(page, 'email').click();
    await expect(display(page)).toContainText('Copied email');
    await expect(status(page)).toHaveText('Copied email');
    const clip = await readClipboard(page, browserName);
    if (clip !== null) expect(clip).toBe(before);
    await expect.poll(() => value(page, 'email')).not.toBe(before);
    await expect.poll(() => tape(page, 'email').textContent()).toBe(await value(page, 'email'));
  });

  test('the full address copies on two lines', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'reads the clipboard');
    await open(page);
    const preview = await tape(page, 'full-address').textContent();
    await row(page, 'full-address').click();
    await expect(status(page)).toHaveText('Copied full address');
    expect(await readClipboard(page, browserName)).toBe(preview);
    expect(preview?.split('\n')).toHaveLength(2);
  });

  test('keyboard: one tab stop, arrows/Home/End move, R renews, Enter copies', async ({
    page,
    browserName,
  }) => {
    await open(page);
    await row(page, 'full-name').focus();
    await expect(display(page)).toContainText('Copy full name');
    await expect(page.locator('[data-display-tag]')).toHaveText('R new');
    await expect(page.locator('.key--row[tabindex="0"]')).toHaveCount(1);

    await page.keyboard.press('ArrowDown');
    await expect(row(page, 'first-name')).toBeFocused();
    await page.keyboard.press('End');
    await expect(row(page, 'full-address')).toBeFocused();
    await page.keyboard.press('Home');
    await expect(row(page, 'full-name')).toBeFocused();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown');
    await expect(row(page, 'phone')).toBeFocused();
    await expect(page.locator('.key--row[tabindex="0"]')).toHaveAttribute('data-type', 'phone');

    // R: a new value, nothing copied or announced.
    const before = await value(page, 'phone');
    await page.keyboard.press('r');
    await expect.poll(() => value(page, 'phone')).not.toBe(before);
    await expect(status(page)).toHaveText('');

    const now = await value(page, 'phone');
    await page.keyboard.press('Enter');
    await expect(status(page)).toHaveText('Copied phone');
    const clip = await readClipboard(page, browserName);
    if (clip !== null) expect(clip).toBe(now);
    await expect(row(page, 'phone')).toBeFocused();
  });

  test('the accessible name is the type and the value; the list has a key hint', async ({
    page,
  }) => {
    await open(page);
    const email = await value(page, 'email');
    await expect(row(page, 'email')).toHaveAccessibleName(`Email, ${email}`);
    await expect(row(page, 'email')).toHaveAccessibleDescription(
      'Enter to copy. R for a new value.',
    );
  });

  test('the knob shuffles every row and turns a quarter', async ({ page }) => {
    await open(page);
    const ids = ['full-name', 'email', 'phone', 'street', 'full-address'];
    const before = await Promise.all(ids.map((id) => value(page, id)));
    const knob = page.getByRole('button', { name: 'Shuffle all values' });
    await knob.click();
    await expect(knob).toHaveAttribute('data-turn', '90');
    const after = await Promise.all(ids.map((id) => value(page, id)));
    expect(after.filter((v, i) => v !== before[i]).length).toBeGreaterThanOrEqual(4);
    await expect(status(page)).toHaveText('');
  });

  test('hovering Data takes the display from a Text selection, and gives it back', async ({
    page,
  }) => {
    await open(page);
    await page.getByRole('option', { name: '3 words', exact: true }).focus();
    await expect(display(page)).toContainText('Copy 3 words');
    await row(page, 'city').hover();
    await expect(display(page)).toContainText('Copy city');
    await page.mouse.move(5, 5);
    await expect(display(page)).toContainText('Copy 3 words');
  });
});

test.describe('tabs (narrow window)', () => {
  test.use({ viewport: { width: 600, height: 900 } });

  test('the Data chunk loads only when its tab opens; the hash follows', async ({ page }) => {
    const chunks: string[] = [];
    page.on('request', (r) => {
      if (/\/assets\/panel-.*\.js$/.test(r.url())) chunks.push(r.url());
    });
    await open(page);
    await expect(page.getByRole('tab', { name: 'text' })).toHaveAttribute('aria-selected', 'true');
    expect(chunks).toEqual([]);

    await page.getByRole('tab', { name: 'data' }).click();
    await expect(page.getByRole('tabpanel', { name: 'data' })).toBeVisible();
    await expect(page.locator('.key--row')).toHaveCount(12);
    expect(chunks).toHaveLength(1);
    expect(new URL(page.url()).hash).toBe('#data');
    await expect(page.getByRole('tabpanel', { name: 'text' })).toBeHidden();
    await expect(display(page).locator('.display__text')).toHaveText('Choose a value');
  });

  test('arrow keys switch tabs (automatic activation), without history entries', async ({
    page,
  }) => {
    await open(page);
    const length = await page.evaluate(() => history.length);
    await page.getByRole('tab', { name: 'text' }).focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'data' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'data' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.key--row').first()).toBeVisible();
    await page.keyboard.press('ArrowLeft');
    await expect(page.getByRole('tabpanel', { name: 'text' })).toBeVisible();
    expect(await page.evaluate(() => history.length)).toBe(length);
  });

  test('/#data opens the Data tab; with no hash, the last-used tab', async ({ page }) => {
    await page.goto('./#data');
    await expect(page.getByRole('tab', { name: 'data' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('.key--row').first()).toBeVisible();

    await page.getByRole('tab', { name: 'text' }).click(); // remembered
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
    await expect(page.getByRole('tab', { name: 'text' })).toHaveAttribute('aria-selected', 'true');

    await page.evaluate(() => {
      location.hash = '#data'; // a hand-edited URL
    });
    await expect(page.getByRole('tab', { name: 'data' })).toHaveAttribute('aria-selected', 'true');
  });

  test('each tab keeps its own state; switching never copies', async ({ page }) => {
    await open(page);
    await page.getByRole('option', { name: '2 sentences', exact: true }).focus();
    await page.getByRole('tab', { name: 'data' }).click();
    await expect(page.locator('.key--row').first()).toBeVisible();
    await page.getByRole('tab', { name: 'text' }).click();
    await expect(page.getByRole('option', { name: '2 sentences', exact: true })).toHaveAttribute(
      'tabindex',
      '0',
    );
    await expect(status(page)).toHaveText('');
  });

  test('if the chunk can’t load, the display says so and retry recovers', async ({ page }) => {
    await page.route(/\/assets\/panel-.*\.js$/, (route) => route.abort());
    await page.goto('./#data');
    await expect(display(page)).toContainText('Couldn’t load');
    await expect(page.getByText('couldn’t load the data')).toBeVisible();
    await page.unroute(/\/assets\/panel-.*\.js$/);
    await page.getByRole('button', { name: 'retry' }).click();
    await expect(page.locator('.key--row')).toHaveCount(12);
    await page.mouse.move(5, 5); // the rows appeared under the pointer
    await expect(display(page).locator('.display__text')).toHaveText('Choose a value');
  });
});
