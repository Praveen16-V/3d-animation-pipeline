// Final MP4 render — LOCKED until the owner approves the browser preview.
//
//   node render.mjs --approved                full 10 s MP4 (parallel, NVIDIA GPU, NVENC)
//   node render.mjs --approved --workers 6    choose how many parallel Chrome workers
//   node render.mjs --bench 60                speed test: renders 60 frames in memory, writes nothing
//
// Speed-ups vs v1:
//   • forces the NVIDIA GPU (v1 could land on the Radeon iGPU) and checks it at start-up
//   • N workers render different frame ranges at the same time (CPU cores + GPU queue stay busy)
//   • frames go straight from Chrome to ffmpeg through a pipe (no temp JPEG files on disk)
//   • NVENC hardware encoding per segment, then a lossless concat (-c copy)
//   • caches: per-worker Chrome profile keeps the compiled-shader cache between runs;
//     finished segments are cached by a hash of the scene files, so a re-run after a crash
//     or an unchanged scene reuses them instantly
import puppeteer from 'puppeteer-core';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const has = n => process.argv.includes(n);
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const bench = has('--bench') ? Number(arg('--bench', 60)) : 0;
if (!has('--approved') && !bench) {
  console.log('Render is locked: review the browser preview first (node serve.mjs → http://127.0.0.1:5181/).');
  console.log('When the owner approves, run:  node render.mjs --approved');
  process.exit(1);
}
const FPS = 30, TOTAL = bench || 2160;   // 72 s episode (was 300 for the 10 s sample)
const WORKERS = Math.max(1, Math.min(Number(arg('--workers', Math.min(5, Math.max(1, Math.floor(os.cpus().length / 4))))), TOTAL));
// every episode renders into its own folder: <pipeline>/out/<channel>/<episode>/
const ep = JSON.parse(readFileSync(path.join(here, 'episode.json'), 'utf8'));
const out = path.resolve(here, arg('--out', `../../out/${ep.channel}/${ep.episode}/${ep.episode}.mp4`));
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!chrome) throw new Error('Chrome not found');
const cacheDir = path.join(here, '.cache'); mkdirSync(path.join(cacheDir, 'segments'), { recursive: true });

const ENC = ['-c:v', 'h264_nvenc', '-preset', 'p5', '-tune', 'hq', '-rc', 'vbr', '-cq', '18', '-b:v', '0', '-pix_fmt', 'yuv420p'];
const srcHash = createHash('sha1');
for (const f of ['index.html', 'scene.js', 'assets.js']) srcHash.update(readFileSync(path.join(here, f)));
srcHash.update(JSON.stringify(ENC) + FPS);
const SRC = srcHash.digest('hex').slice(0, 12);

const server = await startServer(5182);
const ranges = Array.from({ length: WORKERS }, (_, w) => [Math.floor(TOTAL * w / WORKERS), Math.floor(TOTAL * (w + 1) / WORKERS)]);
const t0 = Date.now(); let done = 0;

async function worker(w, [a, b]) {
  const seg = path.join(cacheDir, 'segments', `${SRC}_${a}-${b}.mp4`);
  if (!bench && existsSync(seg)) { done += b - a; return seg; }
  const browser = await puppeteer.launch({
    executablePath: chrome, headless: true, userDataDir: path.join(cacheDir, `chrome-w${w}`),
    args: ['--no-sandbox', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--use-angle=d3d11', '--force_high_performance_gpu', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    await page.goto('http://127.0.0.1:5182/?render=1', { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForFunction('window.sceneReady === true', { timeout: 120000 });
    if (w === 0) {
      const gpu = await page.evaluate('window.gpuInfo');
      console.log('GPU:', gpu);
      if (!/nvidia/i.test(gpu)) console.warn('WARNING: not running on the NVIDIA GPU — rendering will be slow.');
    }
    const cdp = await page.createCDPSession();
    const tLoop = Date.now();
    console.log(`worker ${w}: ready after ${((tLoop - t0) / 1000).toFixed(1)} s, frames ${a}-${b - 1}`);
    const ff = bench ? null : spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', ...ENC, seg], { stdio: ['pipe', 'inherit', 'inherit'] });
    const ffDone = ff && new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg failed on segment ' + w)))));
    for (let i = a; i < b; i++) {
      await page.evaluate(t => window.renderAt(t), i / FPS);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 95, optimizeForSpeed: true, clip: { x: 0, y: 0, width: 1080, height: 1920, scale: 1 } });
      if (ff && !ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      if (++done % 30 === 0) console.log(`${done}/${TOTAL} frames  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    }
    if (ff) { ff.stdin.end(); await ffDone; }
    console.log(`worker ${w}: ${((Date.now() - tLoop) / (b - a)).toFixed(0)} ms per frame`);
    return seg;
  } finally { await browser.close(); }
}

try {
  const segs = await Promise.all(ranges.map((r, w) => worker(w, r)));
  const secs = (Date.now() - t0) / 1000;
  console.log(`${TOTAL} frames in ${secs.toFixed(1)} s = ${(TOTAL / secs).toFixed(1)} frames/s with ${WORKERS} workers`);
  if (!bench) {
    mkdirSync(path.dirname(out), { recursive: true });
    const list = path.join(cacheDir, `concat_${SRC}.txt`);
    writeFileSync(list, segs.map(s => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('concat failed');
    console.log('Saved', out);
  }
} finally { server.close(); }
