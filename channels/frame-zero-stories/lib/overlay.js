// The 2D layer over the 3D frame: word captions, pill labels, watermark. Pure function of t (DOM state is rewritten
// every frame). Spec: style.md §3 / §9 — Montserrat + Catamaran 800, ~70 px, fill #FDFCFD, 14 px outside stroke #0D0908,
// one line centred at x 540 in the band y≈1284–1394, pop 110%→100% over ~2–3 frames, hard switch, nothing during pauses.
import { seg, easeOutBack, clamp01, PAL } from './core.js';

export const OVERLAY_CSS = `
#ov{position:absolute;left:0;top:0;width:1080px;height:1920px;pointer-events:none;overflow:hidden}
#cap{position:absolute;left:0;width:1080px;top:1284px;height:110px;display:flex;align-items:center;justify-content:center}
#capt{font-family:Montserrat,Catamaran;font-weight:800;font-size:70px;line-height:1;color:${PAL.capFill};white-space:nowrap;
  -webkit-text-stroke:14px ${PAL.capStroke};paint-order:stroke fill;transform-origin:50% 55%}
#wm{position:absolute;font-family:Montserrat,Catamaran;font-weight:700;font-size:25px;letter-spacing:.06em;color:rgba(255,255,255,.66);
  text-shadow:0 1px 3px rgba(0,0,0,.35);white-space:nowrap}
.pill{position:absolute;left:0;top:0;display:flex;align-items:center;gap:12px;padding:10px 24px 10px 12px;border-radius:999px;
  background:${PAL.pillBg};color:${PAL.pillText};font-family:Montserrat,Catamaran;font-weight:800;font-size:38px;line-height:1.15;white-space:nowrap;
  box-shadow:0 6px 18px rgba(0,0,0,.35), inset 0 0 0 2px rgba(218,255,236,.18);transform-origin:50% 100%}
.pill .ic{width:46px;height:46px;border-radius:50%;background:#DAFFEC;color:#1E2622;display:flex;align-items:center;justify-content:center;
  font-size:26px;font-weight:900;flex:none}
.pill.noic{padding-left:24px}
`;
export const OVERLAY_HTML = '<div id="ov"><div id="cap"><span id="capt"></span></div><div id="wm"></div><div id="pills"></div></div>';

// timeline: the tts timeline.json ({ chunks: [{ text, start, end }] }).
// opts.gapHold: a card stays up until the next one if the gap is shorter than this (s).
export function makeOverlay(timeline, { watermark = '@theframezerostories', gapHold = .35, maxWidth = 860 } = {}) {
  const capt = document.getElementById('capt'), wm = document.getElementById('wm'), pillBox = document.getElementById('pills');
  wm.textContent = watermark;
  const ch = timeline.chunks;
  const cards = ch.map((c, i) => { const n = ch[i + 1]; return { text: c.text, start: c.start, end: n && n.start - c.end < gapHold ? n.start : c.end + .12 }; });
  let curText = null;
  const pillEls = [];

  function setCaption(t) {
    const c = cards.find(k => t >= k.start && t < k.end);
    if (!c) { capt.style.visibility = 'hidden'; curText = null; return; }
    capt.style.visibility = 'visible';
    if (c.text !== curText) {
      curText = c.text; capt.textContent = c.text; capt.style.fontSize = '70px';
      const w = capt.scrollWidth; if (w > maxWidth) capt.style.fontSize = (70 * maxWidth / w).toFixed(1) + 'px';
    }
    const k = seg(t, c.start, c.start + .085);
    capt.style.transform = `scale(${(1.1 - .1 * k).toFixed(4)})`;
  }

  // pills: [{ text | (t)=>text, t0, t1, at: {x, y} | (t)=>{x,y,visible}, icon?: '⚓' | '' }]; (x, y) is the pill's bottom centre in px
  function setPills(t, pills = []) {
    while (pillEls.length < pills.length) {
      const el = document.createElement('div'); el.className = 'pill'; el.innerHTML = '<span class="ic"></span><span class="tx"></span>';
      pillBox.appendChild(el); pillEls.push(el);
    }
    pillEls.forEach((el, i) => {
      const p = pills[i]; if (!p || t < p.t0 || t >= p.t1) { el.style.display = 'none'; return; }
      const at = typeof p.at === 'function' ? p.at(t) : p.at; if (!at || at.visible === false) { el.style.display = 'none'; return; }
      el.style.display = 'flex';
      const txt = typeof p.text === 'function' ? p.text(t) : p.text; const tx = el.querySelector('.tx'); if (tx.textContent !== txt) tx.textContent = txt;
      const ic = el.querySelector('.ic'); const icon = p.icon ?? ''; if (ic.textContent !== icon) ic.textContent = icon;
      el.classList.toggle('noic', !icon); ic.style.display = icon ? 'flex' : 'none';
      const kin = seg(t, p.t0, p.t0 + .28), kout = seg(t, p.t1 - .14, p.t1);
      const s = (.55 + .45 * easeOutBack(kin)) * (1 - .25 * kout);
      el.style.opacity = (clamp01(kin * 3) * (1 - kout)).toFixed(3);
      const w = el.offsetWidth, h = el.offsetHeight;
      el.style.transform = `translate(${(at.x - w / 2).toFixed(1)}px, ${(at.y - h).toFixed(1)}px) scale(${s.toFixed(4)})`;
    });
  }

  // the watermark moves between shots like the original's: corner = 'tl' | 'tr'
  function setWatermark(corner = 'tl', visible = true) {
    wm.style.display = visible ? 'block' : 'none';
    if (corner === 'tr') { wm.style.left = ''; wm.style.right = '96px'; wm.style.top = '214px'; }
    else { wm.style.right = ''; wm.style.left = '120px'; wm.style.top = '262px'; }
  }

  function update(t, { pills, watermark: wmc = 'tl', watermarkOn = true } = {}) { setCaption(t); setPills(t, pills); setWatermark(wmc, watermarkOn); }
  return { update, cards };
}
