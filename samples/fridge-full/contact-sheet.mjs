// Builds a contact sheet of the preview stills: node contact-sheet.mjs <file.jpg> ...
import puppeteer from 'puppeteer-core';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const previews = path.resolve(here, '../../out/ulagamarivom/fridge-full/previews');
const files = process.argv.slice(2);
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const cells = files.map(f => `<figure><img src="${pathToFileURL(path.join(previews, f)).href}"><figcaption>${f}</figcaption></figure>`).join('');
const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;background:#111;color:#eee;font:20px Segoe UI,Arial}
main{display:grid;grid-template-columns:repeat(${Math.min(6, files.length)},360px);gap:8px;padding:8px}
figure{margin:0}img{width:360px;height:640px;object-fit:cover;display:block}figcaption{font-size:16px;padding:4px 0}</style><main>${cells}</main>`;
const htmlPath = path.join(previews, 'contact-sheet.html');
writeFileSync(htmlPath, html);
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'], defaultViewport: { width: 2200, height: 1400 } });
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await page.evaluate(() => Promise.all([...document.images].map(i => i.decode().catch(() => 0))));
  const out = path.join(previews, 'contact-sheet.jpg');
  await page.screenshot({ path: out, type: 'jpeg', quality: 90, fullPage: true });
  console.log('wrote', out);
} finally { await browser.close(); }
