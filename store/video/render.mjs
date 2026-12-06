#!/usr/bin/env node
// Renders the Tabwick store videos frame by frame from storyboard/index.html (the same page
// and drawing code as the "Tabwick store media plan" artifact), then encodes them with ffmpeg.
//
//   node store/video/render.mjs [--frames <dir>] [--only promo|preview] [--keep-frames]
//
// - Serves storyboard/ plus ../screenshots/ (full-resolution PNGs) on localhost.
// - Opens the page with ?render in headless Chromium (Playwright), waits for fonts and images,
//   then calls window.TW.frame(t) for t = i / 30 and writes each canvas as PNG.
// - Encodes H.264 High, yuv420p, 30 fps, CRF 18, faststart, with a silent AAC track.
//
// Needs: playwright or playwright-core (resolvable from here, or PLAYWRIGHT_CORE=<path to the
// package dir>) with its Chromium installed, and ffmpeg (FFMPEG=<path>, default on PATH).
// The page loads Inter from Google Fonts, so the machine must be online.

import { createServer } from 'node:http';
import { readFile, mkdir, rm, writeFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAGE_DIR = path.join(HERE, 'storyboard');
const SHOTS_DIR = path.join(HERE, '..', 'screenshots');
const FPS = 30;

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const FRAMES = path.resolve(opt('--frames') || path.join(tmpdir(), 'tabwick-video-frames'));
const ONLY = opt('--only');
const KEEP = args.includes('--keep-frames');
const FFMPEG = process.env.FFMPEG || (spawnSync('which', ['ffmpeg']).stdout?.toString().trim() || '/opt/homebrew/bin/ffmpeg');

const JOBS = [
  { id: 'promo', fmt: 'land', out: 'tabwick-promo-1920x1080.mp4' },
  { id: 'preview', fmt: 'port', out: 'tabwick-app-preview-886x1920.mp4' },
].filter(j => !ONLY || j.id === ONLY);

async function loadChromium() {
  const tries = [];
  if (process.env.PLAYWRIGHT_CORE) tries.push(pathToFileURL(path.join(process.env.PLAYWRIGHT_CORE, 'index.mjs')).href);
  tries.push('playwright', 'playwright-core');
  for (const t of tries) {
    try { const m = await import(t); return (m.chromium || m.default.chromium); } catch {}
  }
  throw new Error('Playwright not found. Install playwright-core or set PLAYWRIGHT_CORE=<dir>.');
}

const TYPES = { '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
function serve() {
  const server = createServer(async (req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file;
    if (url === '/' || url === '/index.html') file = path.join(PAGE_DIR, 'index.html');
    else if (url.startsWith('/img/')) file = path.join(PAGE_DIR, url);
    else if (url.startsWith('/shots/')) file = path.join(SHOTS_DIR, url.slice('/shots/'.length));
    const base = url.startsWith('/shots/') ? SHOTS_DIR : PAGE_DIR;
    if (!file || !path.resolve(file).startsWith(base)) { res.writeHead(404).end(); return; }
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

const chromium = await loadChromium();
const server = await serve();
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch();
try {
  for (const job of JOBS) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.error('page error:', e.message));
    await page.goto(origin + '/?render', { waitUntil: 'load' });
    const info = await page.evaluate(() => window.TW.ready);
    if (!info.fonts) console.warn('warning: Inter did not load; captions use the fallback font');
    if (info.images < 18) throw new Error(`only ${info.images} images loaded`);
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
