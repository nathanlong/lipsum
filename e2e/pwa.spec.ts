import { expect, test } from '@playwright/test';
import { display, key, open, readClipboard, sentenceCount } from './helpers.ts';

test.use({ serviceWorkers: 'allow' });

test.beforeEach(({ browserName }, info) => {
  test.skip(
    browserName !== 'chromium' || !!info.project.use.hasTouch,
    'service worker and installability checked in desktop Chromium',
  );
});

test('works offline after the first visit: page, fonts, textures, copying', async ({
  page,
  context,
  browserName,
}) => {
  await open(page);
  // The service worker installs, precaches, and takes control.
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null), {
      timeout: 15_000,
    })
    .toBe(true);

  await context.setOffline(true);
  const failed: string[] = [];
  page.on('requestfailed', (r) => failed.push(r.url()));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ready', 'true');
  await page.evaluate(() => document.fonts.ready);
  expect(failed).toEqual([]);

  const loaded = await page.evaluate(() => ({
    jost: document.fonts.check('16px Jost'),
    mono: document.fonts.check('16px "Departure Mono"'),
    grain: performance.getEntriesByType('resource').filter((e) => e.name.includes('grain-')).length,
  }));
  expect(loaded).toEqual({ jost: true, mono: true, grain: 2 });

  // Both panels show on desktop: the lazily loaded Data chunk came from the cache.
  await expect(page.locator('.key--row')).toHaveCount(12);

  await key(page, '2 sentences').click();
  await expect(display(page)).toContainText('Copied 2 sentences');
  const clip = await readClipboard(page, browserName);
  if (clip !== null) expect(sentenceCount(clip)).toBe(2);
});

test('is installable: manifest, icons, no installability errors', async ({ page, request }) => {
  await open(page);
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null), {
      timeout: 15_000,
    })
    .toBe(true);

  const cdp = await page.context().newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  expect(installabilityErrors).toEqual([]);

  const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(manifestHref).toBe('/lipsum/manifest.webmanifest');
  const manifest = await (await request.get(new URL(manifestHref ?? '', page.url()).href)).json();
  expect(manifest).toMatchObject({
    name: 'Lipsum',
    start_url: '/lipsum/',
    scope: '/lipsum/',
    display: 'standalone',
  });

  // Every icon exists at its declared size.
  const links = await page
    .locator('link[rel~="icon"], link[rel="apple-touch-icon"]')
    .evaluateAll((ls) => ls.map((l) => (l as HTMLLinkElement).href));
  const icons = [
    ...manifest.icons.map((i: { src: string; sizes: string }) => ({
      url: new URL(i.src, new URL(manifestHref ?? '', page.url())).href,
      size: Number(i.sizes.split('x')[0]),
    })),
    ...links.filter((u) => u.endsWith('.png')).map((url) => ({ url, size: 0 })),
  ];
  for (const { url, size } of icons) {
    const natural = await page.evaluate(async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    }, url);
    if (size) expect(natural, url).toEqual([size, size]);
    else expect(natural[0], url).toBeGreaterThan(0);
  }
  const ico = await request.get(new URL('/lipsum/favicon.ico', page.url()).href);
  expect(ico.ok()).toBe(true);
  expect((await ico.body()).readUInt16LE(2)).toBe(1); // an .ico, not an HTML fallback
});
