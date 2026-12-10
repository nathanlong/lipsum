/**
 * Generate every favicon, app icon and the share image from the real CSS.
 *
 *   npm run icons
 *
 * Starts the Vite dev server, renders icon.html (one lit word key, silver
 * theme, orange accent) in Chromium at high resolution, downsamples in a
 * canvas, and writes the files into public/. Rerun after any style change.
 * No image libraries: the .ico is assembled by hand (it can hold PNGs as-is).
 */
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type Browser, chromium } from '@playwright/test';
import { createServer } from 'vite';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = join(ROOT, 'public');

/** Master renders are made at this many device pixels, then downsampled. */
const MASTER = 1024;

interface Source {
  /** icon.html query (without dpr). */
  query: string;
  /** Stage size in CSS px (must match `size` in the query). */
  stage: number;
}

const SOURCES = {
  /** Key on transparent: install prompts, Android launcher. */
  key: { query: 'bg=transparent&size=68', stage: 68 },
  /** Key small inside chassis metal: Android maskable (80 % safe circle). */
  maskable: { query: 'bg=chassis&size=112', stage: 112 },
  /** Key on chassis metal, opaque: iOS home screen (it turns transparency black). */
  apple: { query: 'bg=chassis&size=84', stage: 84 },
  /** Favicon variant: flat tray and cap, heavier outline, a little tighter. */
  small: { query: 'bg=transparent&size=60&small=1', stage: 60 },
} satisfies Record<string, Source>;

const OUTPUTS: { file: string; source: keyof typeof SOURCES; size: number }[] = [
  { file: 'icons/icon-512.png', source: 'key', size: 512 },
  { file: 'icons/icon-192.png', source: 'key', size: 192 },
  { file: 'icons/icon-maskable-512.png', source: 'maskable', size: 512 },
  { file: 'apple-touch-icon.png', source: 'apple', size: 180 },
  { file: 'icons/favicon-32.png', source: 'small', size: 32 },
];
const ICO_SIZES = [16, 32];
/** JPEG: opaque, and smooth gradients compress far better than as PNG. */
const SHARE = {
  file: 'og-image.jpg',
  width: 1200,
  height: 630,
  quality: 0.88,
  /** The device fills this share of the image's width… */
  deviceWidth: 0.75,
  /** …starts this share of the image's height from the top, and runs off the bottom. */
  top: 0.07,
};

async function render(browser: Browser, url: string, { query, stage }: Source) {
  const dpr = MASTER / stage;
  const page = await browser.newPage({
    viewport: { width: stage, height: stage },
    deviceScaleFactor: dpr,
  });
  await page.goto(`${url}icon.html?${query}&dpr=${dpr}`);
  await page.waitForSelector('html[data-ready]');
  const png = await page.locator('[data-capture]').screenshot({ omitBackground: true });
  await page.close();
  return png;
}

/**
 * Downsample a PNG in the browser by repeated halving, for clean small sizes.
 * Encodes PNG, or JPEG when given a quality.
 */
async function resize(
  browser: Browser,
  png: Buffer,
  width: number,
  height = width,
  jpegQuality?: number,
) {
  const page = await browser.newPage();
  const base64 = await page.evaluate(
    async ({ src, width, height, jpegQuality }) => {
      const img = new Image();
      img.src = `data:image/png;base64,${src}`;
      await img.decode();
      let canvas: HTMLCanvasElement | OffscreenCanvas = document.createElement('canvas');
      let w = img.width;
      let h = img.height;
      let source: CanvasImageSource = img;
      while (w / 2 >= width && h / 2 >= height) {
        w = Math.round(w / 2);
        h = Math.round(h / 2);
        const step = new OffscreenCanvas(w, h);
        const ctx = step.getContext('2d');
        if (!ctx) throw new Error('no 2d context');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(source, 0, 0, w, h);
        source = step;
      }
      canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no 2d context');
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(source, 0, 0, width, height);
      const url = jpegQuality
        ? canvas.toDataURL('image/jpeg', jpegQuality)
        : canvas.toDataURL('image/png');
      return url.split(',')[1] ?? '';
    },
    { src: png.toString('base64'), width, height, jpegQuality },
  );
  await page.close();
  return Buffer.from(base64, 'base64');
}

/** An .ico holding PNG images (supported by every browser that reads .ico). */
function ico(images: { size: number; png: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0); // width (0 = 256)
    entry.writeUInt8(size >= 256 ? 0 : size, 1); // height
    entry.writeUInt8(0, 2); // palette colors
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)]);
}

async function write(file: string, data: Buffer) {
  const path = join(PUBLIC, file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, data);
  console.log(`  public/${file}  ${(data.length / 1024).toFixed(1)} KB`);
}

const server = await createServer({
  root: ROOT,
  logLevel: 'error',
  server: { port: 0, strictPort: false },
});
await server.listen();
const url = server.resolvedUrls?.local[0];
const browser = await chromium.launch();
try {
  if (!url) throw new Error('dev server has no URL');
  console.log('Rendering icons from icon.html…');
  const masters = new Map<keyof typeof SOURCES, Buffer>();
  for (const [name, source] of Object.entries(SOURCES) as [keyof typeof SOURCES, Source][]) {
    masters.set(name, await render(browser, url, source));
  }
  const master = (name: keyof typeof SOURCES) => {
    const png = masters.get(name);
    if (!png) throw new Error(`no master for ${name}`);
    return png;
  };

  for (const { file, source, size } of OUTPUTS) {
    await write(file, await resize(browser, master(source), size));
  }
  const icoImages = [];
  for (const size of ICO_SIZES) {
    icoImages.push({ size, png: await resize(browser, master('small'), size) });
  }
  await write('favicon.ico', ico(icoImages));

  // Share image: a close crop of the device on its table, running off the
  // bottom edge. Rendered side by side (tall enough to be unscaled), at 2×,
  // then cropped and downsampled.
  const page = await browser.newPage({
    viewport: { width: 1200, height: 1000 },
    deviceScaleFactor: 2,
  });
  await page.goto(`${url}icon.html?mode=device&dpr=2`);
  await page.waitForSelector('html[data-ready]');
  // Both panels show: wait for the lazy Data rows.
  await page.waitForSelector('.key--row');
  await page.waitForTimeout(200); // the device refits after fonts load
  const device = await page.locator('[data-device]').boundingBox();
  if (!device) throw new Error('no device to crop');
  const width = device.width / SHARE.deviceWidth;
  const height = (width * SHARE.height) / SHARE.width;
  const shot = await page.screenshot({
    clip: {
      x: device.x + device.width / 2 - width / 2,
      y: device.y - height * SHARE.top,
      width,
      height,
    },
  });
  await page.close();
  await write(SHARE.file, await resize(browser, shot, SHARE.width, SHARE.height, SHARE.quality));

  // Replaced files: the old SVG favicon and the PNG share image.
  await rm(join(PUBLIC, 'favicon.svg'), { force: true });
  await rm(join(PUBLIC, 'og-image.png'), { force: true });
} finally {
  await browser.close();
  await server.close();
}
