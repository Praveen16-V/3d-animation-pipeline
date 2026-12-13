// Render the sample deterministically: headless Chrome (GPU) → JPEG frames → NVENC MP4.
// Usage: node render.mjs            (full 10 s video)
//        node render.mjs --stills 0,1.5,3.8,5,7.5,9.8   (review stills only)
import puppeteer from 'puppeteer-core';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; };
const stills = arg('--stills', null);
const outDir = path.join(here, 'out'); mkdirSync(outDir, { recursive: true });
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!chrome) throw new Error('Chrome not found');

const server = await startServer(5181);
const browser = await puppeteer.launch({ executablePath: chrome, headless: true,
  args: ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=d3d11', '--enable-gpu-rasterization'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:5181/?render=1', { waitUntil: 'networkidle0', timeout: 60000 });
  await page.waitForFunction('window.sceneReady === true', { timeout: 60000 });
  const stage = await page.$('#stage');
  if (errors.length) console.warn('Page errors:', errors.join(' | '));
  if (stills) {
    for (const t of stills.split(',').map(Number)) {
      await page.evaluate(t => window.renderAt(t), t);
      await stage.screenshot({ path: path.join(outDir, `still-${t.toFixed(2)}.jpg`), type: 'jpeg', quality: 92 });
    }
    console.log('Stills saved to', outDir);
  } else {
    const fps = 30, total = 300;
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'fridge-'));
    const t0 = Date.now();
    for (let i = 0; i < total; i++) {
      await page.evaluate(t => window.renderAt(t), i / fps);
      await stage.screenshot({ path: path.join(tmp, `f_${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 95 });
      if (i % 30 === 0) console.log(`frame ${i}/${total}  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    }
    if (errors.length) console.warn('Page errors:', errors.join(' | '));
    const out = path.join(outDir, 'fridge-sample-10s.mp4');
    const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-framerate', String(fps), '-i', path.join(tmp, 'f_%04d.jpg'),
      '-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr', '-cq', '18', '-b:v', '0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' });
    if (r.status !== 0) throw new Error('ffmpeg failed');
    rmSync(tmp, { recursive: true, force: true });
    console.log('Saved', out);
  }
} finally {
  await browser.close(); server.close();
}
