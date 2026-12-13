// Builds a contact sheet of preview stills for an episode:
// Usage: node engine/contact-sheet.mjs <projectDir> <file1.jpg> [file2.jpg ...]
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PIPELINE_ROOT } from './server.mjs';

const [projectArg, ...files] = process.argv.slice(2);
if (!projectArg || !files.length) {
  console.error('Usage: node engine/contact-sheet.mjs <projectDir> <file1.jpg> ...');
  process.exit(1);
}

const project = path.resolve(projectArg);
const epPath = path.join(project, 'episode.json');
if (!existsSync(epPath)) {
  console.error(`No episode.json in ${project}`);
  process.exit(1);
}
const ep = JSON.parse(readFileSync(epPath, 'utf8'));
const previews = process.env.STILLS_DIR
  ? path.resolve(process.env.STILLS_DIR)
  : path.join(PIPELINE_ROOT, 'out', ep.channel, ep.episode, 'previews');
mkdirSync(previews, { recursive: true });

const chrome = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(existsSync);
if (!chrome) throw new Error('Chrome not found');

const cells = files
  .map(f => `<figure><img src="${pathToFileURL(path.join(previews, f)).href}"><figcaption>${f}</figcaption></figure>`)
  .join('');
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#111;color:#eee;font:20px Segoe UI,Arial}
main{display:grid;grid-template-columns:repeat(${Math.min(6, files.length)},360px);gap:8px;padding:8px}
figure{margin:0}img{width:360px;height:640px;object-fit:cover;display:block}figcaption{font-size:16px;padding:4px 0}</style><main>${cells}</main>`;
const htmlPath = path.join(previews, 'contact-sheet.html');
writeFileSync(htmlPath, html);

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files'],
  defaultViewport: { width: 2200, height: 1400 },
});
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
  const out = path.join(previews, 'contact-sheet.jpg');
  await page.screenshot({ path: out, type: 'jpeg', quality: 90, fullPage: true });
  console.log('wrote', out);
} finally {
  await browser.close();
}
