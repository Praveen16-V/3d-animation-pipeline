// Shared parallel NVENC MP4 renderer — LOCKED until the owner approves the browser preview.
//
// Usage:
//   node engine/render.mjs <projectDir> --approved [--platform yt|ig|fb] [--workers N] [--out <path>] [--audio <path>] [--video-only]
//   node engine/render.mjs <projectDir> --bench 30 [--platform yt|ig|fb]
import puppeteer from 'puppeteer-core';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PIPELINE_ROOT, startServer as sharedStartServer } from './server.mjs';

const args = process.argv.slice(2);
const has = n => args.includes(n);
const arg = (n, d) => {
  const i = args.indexOf(n);
  return i < 0 ? d : args[i + 1];
};
const VAL_FLAGS = new Set(['--workers', '--bench', '--out', '--audio', '--platform']);
const projectArg = args.find((a, idx) => !a.startsWith('-') && !VAL_FLAGS.has(args[idx - 1]));
if (!projectArg) {
  console.error('Usage: node engine/render.mjs <projectDir> --approved [--platform yt|ig|fb] [--workers N] [--bench N] [--out <path>] [--audio <path>] [--video-only]');
  process.exit(1);
}

const project = path.resolve(projectArg);
const platform = (arg('--platform', '') || '').toLowerCase();
const query = platform ? `?render=1&platform=${encodeURIComponent(platform)}` : '?render=1';
const bench = has('--bench') ? Number(arg('--bench', 60)) : 0;
if (!has('--approved') && !bench) {
  console.log(`Render is locked: review the browser preview first (node engine/server.mjs "${project}").`);
  console.log(`When the owner approves, run:  node engine/render.mjs "${project}" --approved`);
  process.exit(1);
}

const epPath = path.join(project, 'episode.json');
if (!existsSync(epPath)) {
  console.error(`No episode.json in ${project}`);
  process.exit(1);
}
const ep = JSON.parse(readFileSync(epPath, 'utf8'));
const epOutDir = path.join(PIPELINE_ROOT, 'out', ep.channel, ep.episode);
const defaultOutName = platform ? `${ep.episode}-${platform}.mp4` : `${ep.episode}.mp4`;
const out = path.resolve(arg('--out', path.join(epOutDir, defaultOutName)));

const chrome = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!chrome) throw new Error('Chrome not found');

const cacheDir = path.join(project, '.cache');
mkdirSync(path.join(cacheDir, 'segments'), { recursive: true });

const projectServe = path.join(project, 'serve.mjs');
const server = existsSync(projectServe)
  ? await (await import(pathToFileURL(projectServe))).startServer(0)
  : await sharedStartServer(project, 0);
const actualPort = server.address().port;

async function probeScene() {
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: true,
    userDataDir: path.join(cacheDir, 'chrome-probe'),
    args: [
      '--no-sandbox',
      '--ignore-gpu-blocklist',
      '--enable-gpu-rasterization',
      '--use-angle=d3d11',
      '--force_high_performance_gpu',
    ],
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${actualPort}/${query}`, { waitUntil: 'networkidle0', timeout: 120000 });
    await page.waitForFunction('window.sceneReady === true', { timeout: 120000 });
    return await page.evaluate(() => ({
      duration: Number(window.DURATION),
      fps: Number(window.FPS || 30),
      gpu: String(window.gpuInfo || ''),
    }));
  } finally {
    await browser.close();
  }
}

try {
  const meta = await probeScene();
  const FPS = meta.fps || 30;
  const TOTAL = bench || Math.max(1, Math.round(meta.duration * FPS));
  const WORKERS = Math.max(1, Math.min(Number(arg('--workers', Math.min(5, Math.max(1, Math.floor(os.cpus().length / 4))))), TOTAL));

  console.log('GPU:', meta.gpu);
  if (!/nvidia/i.test(meta.gpu)) console.warn('WARNING: not running on the NVIDIA GPU — rendering will be slow.');

  const ENC = ['-c:v', 'h264_nvenc', '-preset', 'p5', '-tune', 'hq', '-rc', 'vbr', '-cq', '18', '-b:v', '0', '-pix_fmt', 'yuv420p'];
  const srcHash = createHash('sha1');
  for (const name of readdirSync(project).sort()) {
    if (/\.(html|js|mjs|css|json)$/i.test(name)) {
      srcHash.update(name);
      srcHash.update(readFileSync(path.join(project, name)));
    }
  }
  for (const engFile of ['materials.js', 'look.js', 'hud.css']) {
    const p = path.join(PIPELINE_ROOT, 'engine', engFile);
    if (existsSync(p)) {
      srcHash.update(engFile);
      srcHash.update(readFileSync(p));
    }
  }
  srcHash.update(JSON.stringify(ENC) + FPS + TOTAL + platform);
  const SRC = srcHash.digest('hex').slice(0, 12);

  const ranges = Array.from({ length: WORKERS }, (_, w) => [
    Math.floor((TOTAL * w) / WORKERS),
    Math.floor((TOTAL * (w + 1)) / WORKERS),
  ]);
  const t0 = Date.now();
  let done = 0;

  async function worker(w, [a, b]) {
    const seg = path.join(cacheDir, 'segments', `${SRC}_${a}-${b}.mp4`);
    if (!bench && existsSync(seg)) {
      done += b - a;
      return seg;
    }
    const browser = await puppeteer.launch({
      executablePath: chrome,
      headless: true,
      userDataDir: path.join(cacheDir, `chrome-w${w}`),
      args: [
        '--no-sandbox',
        '--ignore-gpu-blocklist',
        '--enable-gpu-rasterization',
        '--use-angle=d3d11',
        '--force_high_performance_gpu',
        '--disable-background-timer-throttling',
        '--disable-renderer-backgrounding',
      ],
    });
    try {
      const page = await browser.newPage();
      await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
      await page.goto(`http://127.0.0.1:${actualPort}/${query}`, { waitUntil: 'networkidle0', timeout: 120000 });
      await page.waitForFunction('window.sceneReady === true', { timeout: 120000 });
      const cdp = await page.createCDPSession();
      const tLoop = Date.now();
      console.log(`worker ${w}: ready after ${((tLoop - t0) / 1000).toFixed(1)} s, frames ${a}-${b - 1}`);
      const ff = bench
        ? null
        : spawn(
            'ffmpeg',
            ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', ...ENC, seg],
            { stdio: ['pipe', 'inherit', 'inherit'] }
          );
      const ffDone = ff && new Promise((res, rej) => ff.on('close', c => (c === 0 ? res() : rej(new Error('ffmpeg failed on segment ' + w)))));
      for (let i = a; i < b; i++) {
        await page.evaluate(t => window.renderAt(t), i / FPS);
        const { data } = await cdp.send('Page.captureScreenshot', {
          format: 'jpeg',
          quality: 95,
          optimizeForSpeed: true,
          clip: { x: 0, y: 0, width: 1080, height: 1920, scale: 1 },
        });
        if (ff && !ff.stdin.write(Buffer.from(data, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
        if (++done % 30 === 0) console.log(`${done}/${TOTAL} frames  ${((Date.now() - t0) / 1000).toFixed(1)} s`);
      }
      if (ff) {
        ff.stdin.end();
        await ffDone;
      }
      console.log(`worker ${w}: ${((Date.now() - tLoop) / (b - a)).toFixed(0)} ms per frame`);
      return seg;
    } finally {
      await browser.close();
    }
  }

  const segs = await Promise.all(ranges.map((r, w) => worker(w, r)));
  const secs = (Date.now() - t0) / 1000;
  console.log(`${TOTAL} frames in ${secs.toFixed(1)} s = ${(TOTAL / secs).toFixed(1)} frames/s with ${WORKERS} workers`);

  if (!bench) {
    mkdirSync(path.dirname(out), { recursive: true });
    const list = path.join(cacheDir, `concat_${SRC}.txt`);
    writeFileSync(list, segs.map(s => `file '${s.replace(/\\/g, '/')}'`).join('\n'));
    const videoOnlyPath = path.join(cacheDir, `video_${SRC}.mp4`);
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', videoOnlyPath], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('concat failed');

    const audioArg = arg('--audio', '');
    const defaultAudio = path.join(epOutDir, 'audio-v2', 'mix.wav');
    const audioPath = !has('--video-only') ? (audioArg ? path.resolve(audioArg) : existsSync(defaultAudio) ? defaultAudio : '') : '';

    if (audioPath && existsSync(audioPath)) {
      const m = spawnSync(
        'ffmpeg',
        ['-hide_banner', '-loglevel', 'error', '-y', '-i', videoOnlyPath, '-i', audioPath, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out],
        { stdio: 'inherit' }
      );
      if (m.status !== 0) throw new Error('audio mux failed');
      console.log('Saved (with audio)', out);
    } else {
      renameSync(videoOnlyPath, out);
      console.log('Saved (video only)', out);
    }
  }
} finally {
  server.close();
}
