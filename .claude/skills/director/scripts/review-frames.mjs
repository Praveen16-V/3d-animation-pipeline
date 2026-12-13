// Director Gate B checker. Renders frames in memory (no video is ever written).
// Usage: node .claude/skills/director/scripts/review-frames.mjs <project folder> [--port 0]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const project = path.resolve(process.argv[2] || '.');
const pi = process.argv.indexOf('--port');
const requestedPort = pi < 0 ? 0 : Number(process.argv[pi + 1]);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const pkgPath = existsSync(path.join(root, 'package.json'))
  ? path.join(root, 'package.json')
  : path.join(project, 'package.json');
const puppeteer = createRequire(pkgPath)('puppeteer-core');
const projectServe = path.join(project, 'serve.mjs');
const sharedServe = path.join(root, 'engine', 'server.mjs');
if (!existsSync(projectServe) && !existsSync(sharedServe)) {
  console.error(`No serve.mjs in ${project} and no shared engine/server.mjs`);
  process.exit(1);
}
const server = existsSync(projectServe)
  ? await (await import(pathToFileURL(projectServe))).startServer(requestedPort)
  : await (await import(pathToFileURL(sharedServe))).startServer(project, requestedPort);
const port = server.address().port;
const chrome = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!chrome) { console.error('Chrome not found'); process.exit(1); }
// results go to the episode's own folder: <pipeline>/out/<channel>/<episode>/review/
if (!existsSync(path.join(project, 'episode.json'))) { console.error(`No episode.json in ${project} ({"channel": "...", "episode": "..."})`); process.exit(1); }
const ep = JSON.parse(readFileSync(path.join(project, 'episode.json'), 'utf8'));
const out = path.join(root, 'out', ep.channel, ep.episode, 'review'); mkdirSync(out, { recursive: true });

// 1080x1920 safe zones (research/06): top 202, bottom 451, right 194, left 54
const SAFE = { left: 54, top: 202, right: 1080 - 194, bottom: 1920 - 451 };
const SHEET_FRAMES = 24;

const browser = await (puppeteer.default || puppeteer).launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1080, height: 1920 });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`http://127.0.0.1:${port}/?render=1`, { waitUntil: 'networkidle0', timeout: 120000 });
  await page.waitForFunction('window.sceneReady === true', { timeout: 120000 });
  const { duration, fps, hudCount } = await page.evaluate(() => ({ duration: window.DURATION, fps: window.FPS, hudCount: document.querySelectorAll('[data-hud]').length }));
  const total = Math.round(duration * fps);
  const stage = await page.$('#stage');

  // --- every frame: motion (3D canvas only) and text layout
  const scan = await page.evaluate(({ total, fps, SAFE }) => {
    const src = document.querySelector('#stage canvas');
    const c = document.createElement('canvas'); c.width = 108; c.height = 192;
    const g = c.getContext('2d', { willReadFrequently: true });
    const visible = el => { for (let e = el; e && e !== document.body; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 0.5) return false; return true; };
    let prev = null; const diffs = []; const issues = {}; let frame0 = null;
    const note = (key, t) => { (issues[key] ||= { from: t, to: t, frames: 0 }); issues[key].to = t; issues[key].frames++; };
    const stageBox = document.getElementById('stage').getBoundingClientRect();
    for (let i = 0; i < total; i++) {
      const t = i / fps; window.renderAt(t);
      g.drawImage(src, 0, 0, c.width, c.height);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      if (prev) { let s = 0; for (let k = 0; k < d.length; k += 4) s += Math.abs(d[k] - prev[k]) + Math.abs(d[k + 1] - prev[k + 1]) + Math.abs(d[k + 2] - prev[k + 2]); diffs.push(s / (d.length / 4 * 3)); }
      else { let s = 0, q = 0; for (let k = 0; k < d.length; k += 4) { const l = 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]; s += l; q += l * l; } const n = d.length / 4; frame0 = { brightness: Math.round(s / n), contrast: Math.round(Math.sqrt(q / n - (s / n) ** 2)) }; }
      prev = d;
      const boxes = [];
      for (const el of document.querySelectorAll('[data-hud]')) {
        if (!visible(el) || !el.textContent.trim()) continue;
        const r = el.getBoundingClientRect();
        if (r.width < el.offsetWidth * 0.9) continue; // still popping in
        const b = { name: el.dataset.hud, x: r.left - stageBox.left, y: r.top - stageBox.top, w: r.width, h: r.height };
        boxes.push(b);
        if (b.x < SAFE.left - 2 || b.y < SAFE.top - 2 || b.x + b.w > SAFE.right + 2 || b.y + b.h > SAFE.bottom + 2) note(`outside safe zone: ${b.name}`, +t.toFixed(2));
      }
      for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) {
        const p = boxes[a], q = boxes[b];
        if (p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h) note(`overlap: ${p.name} + ${q.name}`, +t.toFixed(2));
      }
    }
    return { diffs, issues, frame0 };
  }, { total, fps, SAFE });

  const STILL = 0.35; // mean pixel change (0-255) below this counts as not moving
  let run = 0, longest = 0, longestEnd = 0, moving = 0;
  scan.diffs.forEach((d, i) => { if (d >= STILL) { moving++; run = 0; } else if (++run > longest) { longest = run; longestEnd = i + 1; } });

  // --- determinism: same time must give the same picture after drawing something else
  // (a few pixels off by 1-2 levels is normal GPU rounding, so compare with a tolerance)
  const shot = async t => { await page.evaluate(t => window.renderAt(t), t); return stage.screenshot({ type: 'png', encoding: 'base64' }); };
  const changedPixels = (a, b) => page.evaluate(async (a, b) => {
    const load = async s => { const img = new Image(); img.src = 'data:image/png;base64,' + s; await img.decode(); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
    const [p, q] = [await load(a), await load(b)]; let n = 0;
    for (let k = 0; k < p.length; k += 4) if (Math.abs(p[k] - q[k]) > 8 || Math.abs(p[k + 1] - q[k + 1]) > 8 || Math.abs(p[k + 2] - q[k + 2]) > 8) n++;
    return n;
  }, a, b);
  const nonDeterministic = [];
  for (const k of [0.1, 0.35, 0.45, 0.6, 0.8]) {
    const t = Math.round(k * total) / fps;
    await shot(0); const a = await shot(t); await shot(duration - 1 / fps); const b = await shot(t);
    if (await changedPixels(a, b) > 200) nonDeterministic.push(+t.toFixed(2));
  }

  // --- stills + contact sheet
  await page.evaluate(() => window.renderAt(0));
  await stage.screenshot({ path: path.join(out, 'frame0.jpg'), type: 'jpeg', quality: 92 });
  const times = Array.from({ length: SHEET_FRAMES }, (_, i) => +((i + 0.5) * duration / SHEET_FRAMES).toFixed(2));
  const imgs = [];
  for (const t of times) { await page.evaluate(t => window.renderAt(t), t); imgs.push(await stage.screenshot({ type: 'jpeg', quality: 85, encoding: 'base64' })); }
  const sheet = await browser.newPage();
  await sheet.setViewport({ width: 6 * 270, height: Math.ceil(SHEET_FRAMES / 6) * 500 });
  await sheet.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(6,270px)">${imgs.map((b, i) => `<div><img src="data:image/jpeg;base64,${b}" style="width:270px;height:480px;display:block"><div style="color:#fff;font:14px Arial;height:20px;padding-left:4px">${times[i]} s</div></div>`).join('')}</body>`);
  await sheet.screenshot({ path: path.join(out, 'sheet.jpg'), type: 'jpeg', quality: 85 });

  const checks = {
    duration, fps,
    pageErrors: [...new Set(errors)],
    nonDeterministicAt: nonDeterministic,
    movingFramesPercent: Math.round(moving / scan.diffs.length * 100),
    longestStillSeconds: +(longest / fps).toFixed(2),
    longestStillEndsAt: +(longestEnd / fps).toFixed(2),
    frame0: scan.frame0,
    textElementsTagged: hudCount,
    textIssues: scan.issues,
  };
  writeFileSync(path.join(out, 'checks.json'), JSON.stringify(checks, null, 2));
  const fail = [];
  if (checks.pageErrors.length) fail.push(`page errors: ${checks.pageErrors.join(' | ')}`);
  if (nonDeterministic.length) fail.push(`not deterministic at ${nonDeterministic.join(', ')} s`);
  if (checks.movingFramesPercent < 70) fail.push(`only ${checks.movingFramesPercent}% of frames move (need 70%)`);
  if (checks.longestStillSeconds > 4) fail.push(`still for ${checks.longestStillSeconds} s`);
  if (!hudCount) fail.push('no data-hud elements, so text layout was not checked');
  for (const [k, v] of Object.entries(scan.issues)) fail.push(`${k} (${v.from}-${v.to} s, ${v.frames} frames)`);
  console.log(`moving ${checks.movingFramesPercent}% · longest still ${checks.longestStillSeconds} s · frame0 brightness ${checks.frame0.brightness}, contrast ${checks.frame0.contrast}`);
  console.log(fail.length ? 'FAILS:\n - ' + fail.join('\n - ') : 'All automatic checks pass');
  console.log('Saved to', out);
} finally {
  await browser.close(); server.close();
}
