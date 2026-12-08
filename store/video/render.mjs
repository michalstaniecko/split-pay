#!/usr/bin/env node
// Renders the store videos frame by frame from storyboard/index.html, then encodes them with
// ffmpeg. See store/README.md.
//
//   pnpm --filter @split-pay/store video [--only promo|preview] [--frames <dir>] [--keep-frames]
//
// - Serves store/ on localhost, so the page reads the gitignored store/screenshots/ PNGs.
// - Opens the page with ?render in headless Chromium (playwright-core), waits for fonts and
//   images, then calls window.TW.frame(t) for t = i / 30 and writes each canvas as PNG.
// - Encodes H.264 High, yuv420p, 30 fps, CRF 18, faststart, with a silent AAC track, into
//   store/video/*.mp4 (gitignored).
//
// Needs ffmpeg (FFMPEG=<path>, default on PATH) and Playwright's Chromium
// (`pnpm --filter @split-pay/store exec playwright-core install chromium`). The page loads
// Inter from Google Fonts, so the machine must be online.

import { createServer } from 'node:http';
import { readFile, mkdir, rm, writeFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const PAGE = '/video/storyboard/index.html';
const FPS = 30;

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const FRAMES = path.resolve(opt('--frames') || path.join(HERE, 'frames'));
const ONLY = opt('--only');
const KEEP = args.includes('--keep-frames');
const FFMPEG = process.env.FFMPEG || (spawnSync('which', ['ffmpeg']).stdout?.toString().trim() || '/opt/homebrew/bin/ffmpeg');

const JOBS = [
  { id: 'promo', fmt: 'land', out: 'tabwick-promo-1920x1080.mp4' },
  { id: 'preview', fmt: 'port', out: 'tabwick-app-preview-886x1920.mp4' },
].filter(j => !ONLY || j.id === ONLY);

const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
function serve() {
  const server = createServer(async (req, res) => {
    const file = path.resolve(path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    if (!file.startsWith(ROOT + path.sep)) { res.writeHead(404).end(); return; }
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
    } catch { res.writeHead(404).end(); }
  });
  return new Promise(r => server.listen(0, '127.0.0.1', () => r(server)));
}

function run(cmd, argv) {
  const r = spawnSync(cmd, argv, { stdio: ['ignore', 'inherit', 'inherit'] });
  if (r.status !== 0) throw new Error(`${cmd} exited with ${r.status}`);
}

const server = await serve();
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  for (const job of JOBS) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.error('page error:', e.message));
    await page.goto(origin + PAGE + '?render', { waitUntil: 'load' });
    const info = await page.evaluate(() => window.TW.ready);
    if (!info.fonts) console.warn('warning: Inter did not load; captions use the fallback font');
    if (info.images < 18) throw new Error(`only ${info.images} images loaded: capture store/screenshots/ios-6.3 and android-phone first`);
    const [w, h] = await page.evaluate(f => window.TW.setFmt(f), job.fmt);
    const n = Math.round(info.total * FPS);
    const dir = path.join(FRAMES, job.id);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    console.log(`${job.id}: ${w}x${h}, ${n} frames (${info.total} s) -> ${dir}`);
    for (let i = 0; i < n; i++) {
      const url = await page.evaluate(t => window.TW.frame(t), i / FPS);
      await writeFile(path.join(dir, String(i).padStart(4, '0') + '.png'), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'));
      if (i % 90 === 0) process.stdout.write(`  frame ${i}/${n}\r`);
    }
    await page.close();
    const count = (await readdir(dir)).length;
    if (count !== n) throw new Error(`expected ${n} frames, found ${count}`);
    const out = path.join(HERE, job.out);
    run(FFMPEG, [
      '-y', '-loglevel', 'error',
      '-framerate', String(FPS), '-i', path.join(dir, '%04d.png'),
      '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
      '-map', '0:v', '-map', '1:a', '-t', (n / FPS).toFixed(3),
      '-vf', 'scale=out_color_matrix=bt709:flags=lanczos,format=yuv420p',
      '-c:v', 'libx264', '-profile:v', 'high', '-preset', 'slow', '-crf', '18', '-r', String(FPS),
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '128k',
      '-movflags', '+faststart', out,
    ]);
    console.log(`  wrote ${out}`);
    if (!KEEP) await rm(dir, { recursive: true, force: true });
  }
} finally {
  await browser.close();
  server.close();
}
