// Prints the on-screen box of the problem tag at a given time (debug helper).
import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';
import { startServer } from './serve.mjs';
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const server = await startServer(5191);
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist'], defaultViewport: { width: 1080, height: 1920 } });
try {
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:5191/index.html?render=1', { waitUntil: 'load' });
  await page.waitForFunction('window.sceneReady === true', { timeout: 120000 });
  for (const t of process.argv.slice(2).map(Number)) {
    await page.evaluate(tt => window.renderAt(tt), t);
    const r = await page.evaluate(() => { const el = document.getElementById('failTag'); const b = el.getBoundingClientRect(); const s = document.getElementById('stage').getBoundingClientRect(); return { t: el.style.left, top: el.style.top, op: el.style.opacity, x0: Math.round(b.left - s.left), x1: Math.round(b.right - s.left), y0: Math.round(b.top - s.top), y1: Math.round(b.bottom - s.top), text: el.textContent.trim() }; });
    console.log(t, JSON.stringify(r));
  }
} finally { await browser.close(); server.close(); }
