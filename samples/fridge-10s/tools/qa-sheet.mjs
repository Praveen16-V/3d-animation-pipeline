// QA contact sheet for review (internal check only, not a video render).
// node tools/qa-sheet.mjs <outDir> 0,1.5,3.8 ...
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
const [outDir, times = '0,0.4,1.0,1.7,2.2,3.6,4.6,5.8,6.4,6.9,7.3,7.8,8.6,9.2,9.9'] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(existsSync);
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu', '--enable-gpu-rasterization'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920 });
const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text()); });
await page.goto('http://127.0.0.1:5181/?render=1', { waitUntil: 'networkidle0' });
await page.waitForFunction('window.sceneReady === true', { timeout: 60000 });
const ts = times.split(',').map(Number);
const imgs = [];
for (const t of ts) { await page.evaluate(t => window.renderAt(t), t); imgs.push(await page.$eval('#stage', () => 0) ?? 0); const b = await (await page.$('#stage')).screenshot({ type: 'jpeg', quality: 85, encoding: 'base64' }); imgs[imgs.length - 1] = b; }
// sheet: 5 per row at 270x480
const cols = 5, rows = Math.ceil(ts.length / cols);
await page.setViewport({ width: cols * 270, height: rows * 500 });
await page.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(${cols},270px)">${imgs.map((b, i) => `<div style="position:relative"><img src="data:image/jpeg;base64,${b}" style="width:270px;height:480px;display:block"><div style="color:#fff;font:14px Arial;height:20px;padding-left:4px">t=${ts[i]}</div></div>`).join('')}</body>`);
await page.screenshot({ path: path.join(outDir, 'sheet.jpg'), type: 'jpeg', quality: 85 });
for (let i = 0; i < ts.length; i++) { const fs = await import('node:fs'); fs.writeFileSync(path.join(outDir, `t${ts[i].toFixed(2)}.jpg`), Buffer.from(imgs[i], 'base64')); }
console.log(errs.length ? 'Console: ' + [...new Set(errs)].join(' | ') : 'No console errors');
await browser.close();
