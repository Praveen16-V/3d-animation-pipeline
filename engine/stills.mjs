// Gate A stills: renders chosen frames of a scene in Chrome (no video written).
// Usage: node engine/stills.mjs <projectDir> [t1 t2 ...] [--port 0] [--platform yt|ig|fb]
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PIPELINE_ROOT, startServer as sharedStartServer } from './server.mjs';

const args = process.argv.slice(2);
const positional = [];
let port = 0;
let platform = '';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port' && i + 1 < args.length) {
    port = Number(args[++i]);
  } else if (args[i] === '--platform' && i + 1 < args.length) {
    platform = String(args[++i]).toLowerCase();
  } else {
    positional.push(args[i]);
  }
}

if (!positional.length) {
  console.error('Usage: node engine/stills.mjs <projectDir> [t1 t2 ...] [--port N] [--platform yt|ig|fb]');
  process.exit(1);
}

const project = path.resolve(positional[0]);
const times = positional.slice(1).map(Number);

const epPath = path.join(project, 'episode.json');
if (!existsSync(epPath)) {
  console.error(`No episode.json in ${project}`);
  process.exit(1);
}
const ep = JSON.parse(readFileSync(epPath, 'utf8'));
const outDir = process.env.STILLS_DIR
  ? path.resolve(process.env.STILLS_DIR)
  : path.join(PIPELINE_ROOT, 'out', ep.channel, ep.episode, 'previews');
mkdirSync(outDir, { recursive: true });

const chrome = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!chrome) throw new Error('Chrome not found');

const projectServe = path.join(project, 'serve.mjs');
const server = existsSync(projectServe)
  ? await (await import(pathToFileURL(projectServe))).startServer(port)
  : await sharedStartServer(project, port);
const actualPort = server.address().port;

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-sandbox', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu'],
  defaultViewport: { width: 1080, height: 1920 },
});

try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PAGE ERROR', e.message));
  const query = platform ? `?render=1&platform=${encodeURIComponent(platform)}` : '?render=1';
  await page.goto(`http://127.0.0.1:${actualPort}/index.html${query}`, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction('window.sceneReady === true', { timeout: 120000 });
  const duration = await page.evaluate(() => Number(window.DURATION || 10));

  const shots = times.length
    ? times.map((t, i) => [
        process.env.STILLS_DIR ? `f${String(i).padStart(4, '0')}.jpg` : `still-${String(t).padStart(2, '0')}s.jpg`,
        t,
      ])
    : [
        ['still-frame0.jpg', 0.0],
        ['still-climax.jpg', +(duration * 0.75).toFixed(2)],
      ];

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
