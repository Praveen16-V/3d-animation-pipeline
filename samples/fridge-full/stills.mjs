// Gate A stills: renders chosen frames of the scene in Chrome (no video written).
//   node stills.mjs            -> previews/still-frame0.jpg and previews/still-climax-55s.jpg
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = process.env.STILLS_DIR || path.resolve(here, '../../out/ulagamarivom/fridge-full/previews');
mkdirSync(outDir, { recursive: true });
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!chrome) throw new Error('Chrome not found');
const PORT = 5190;
const server = await startServer(PORT);
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu'], defaultViewport: { width: 1080, height: 1920 } });
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await page.goto(`http://127.0.0.1:${PORT}/index.html?render=1`, { waitUntil: 'load' });
  await page.waitForFunction('window.sceneReady === true', { timeout: 120000 });
  const times = process.argv.slice(2).map(Number);
  const shots = times.length ? times.map((t, i) => [process.env.STILLS_DIR ? `f${String(i).padStart(4, "0")}.jpg` : `still-${String(t).padStart(2, "0")}s.jpg`, t]) : [["still-frame0.jpg", 0.0], ["still-climax-55s.jpg", 55.0]];
  for (const [file, t] of shots) {
    await page.evaluate(tt => window.renderAt(tt), t);
    const el = await page.$('#stage');
    await el.screenshot({ path: path.join(outDir, file), type: 'jpeg', quality: 92 });
    console.log('wrote', path.join(outDir, file));
  }
} finally {
  await browser.close();
  server.close();
}
