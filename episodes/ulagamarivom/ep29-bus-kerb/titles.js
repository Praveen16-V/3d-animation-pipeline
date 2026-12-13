import { MathUtils } from 'three';

// Word groups anchored directly to the measured speech pauses in segment-0..8.wav
const phrases = [
  // L1 (0.00-3.43, sp=3.16s, n=10): [0..2] முன் சக்கரம் தாண்டிடுச்சு… | [3] அட, | [4..9] பின் சக்கரம் மட்டும் எப்படி மேல ஏறுச்சு?
  [[0, 3], [1.18, 4], [1.61, 10]],
  // L2 (3.43-6.93, sp=3.22s, n=10): [0..1] ஒரு செகண்ட்… | [2..4] கொஞ்சம் பின்னாடி போவோம். | [5..9] இப்ப இந்த மஞ்சள் கோட்டைப் பாருங்க.
  [[0, 2], [0.77, 5], [2.12, 10]],
  // L3 (6.93-11.17, sp=3.98s, n=14): [0..4] இது முன் சக்கரம் போன பாதை. | [5..13] ஆனா பின் சக்கரம் அந்தக் கோட்டை விட்டுட்டு, உள்ளே வருது பாருங்க!
  [[0, 5], [1.51, 14]],
  // L4 (11.17-17.13, sp=5.70s, n=16): [0..1] ஸ்டியரிங்கைத் திருப்புனதும், | [2..10] இந்த பஸ்ல முன்னாடி இருக்குற ரெண்டு சக்கரமும் இடது பக்கம் திரும்புது. | [11..15] பின்னாடி இருக்குற சக்கரங்கள் அப்படி திரும்பாது.
  [[0, 2], [1.48, 11], [4.38, 16]],
  // L5 (17.13-26.97, sp=9.56s, n=23): [0..2] மேல இருந்து பாருங்க. | [3..9] ஒரே வளைவுல முன் சக்கரம் பெரிய வட்டத்துல போகுது. | [10..14] பின் சக்கரம் சின்ன வட்டத்துல போகுது. | [15..16] இதான் Off-tracking! | [17..22] அதனாலதான் பின் சக்கரம் நடைபாதை மேல ஏறிடுச்சு.
  [[0, 3], [1.27, 10], [4.09, 15], [6.01, 17], [6.96, 23]],
  // L6 (26.97-34.27, sp=7.04s, n=16): [0..2] காருக்கும் இப்படித்தான் நடக்கும். | [3..10] ஆனா பஸ்ல முன் சக்கரத்துக்கும் பின் சக்கரத்துக்கும் Wheelbase அதிகம். | [11..15] அதனால பாதையும் இன்னும் அதிகமா பிரியுது.
  [[0, 3], [1.48, 11], [4.90, 16]],
  // L7 (34.27-42.23, sp=7.71s, n=19): [0..4] இப்ப அதே பஸ், அதே வளைவு. | [5..12] இந்த முறை டிரைவர் கொஞ்சம் முன்னாடி போயி அகலமா திருப்புறாரு. | [13] பார்த்தீங்களா? | [14..18] இப்ப பின் சக்கரத்துக்கும் இடம் கிடைச்சிடுச்சு!
  [[0, 5], [1.65, 13], [5.38, 14], [5.99, 19]],
  // L8 (42.23-46.50, sp=4.00s, n=12)
  [[0, 12]],
  // L9 (46.50-51.80, sp=5.04s, n=14)
  [[0, 9], [3.10, 14]],
];

export function makeTitles(timing, camera) {
  const el = id => document.getElementById(id);
  const word = el('word'), name = el('partName'), pin = el('pin'), leader = el('leader'), metricEl = el('metric');
  const captions = [];

  timing.lines.forEach((line, i) => {
    const tokens = line.text.split(/\s+/);
    let first = 0;
    phrases[i].forEach(([start, count], j) => {
      const next = phrases[i][j + 1];
      const end = next ? next[0] : line.speechSeconds;
      const limit = next ? count : tokens.length;
      const group = tokens.slice(first, limit);
      const weights = group.map(token => Math.sqrt(token.length + 1));
      const unit = (end - start) / weights.reduce((a, b) => a + b, 0);
      let time = line.start + start;
      group.forEach((token, k) => {
        captions.push({ token, time, end: time + weights[k] * unit });
        time += weights[k] * unit;
      });
      first = limit;
    });
  });

  return function update(t, { tag = null, metric = null, marker = null, flash = 0 } = {}) {
    // Episode 28 V2 subscribe pill + animated tap cursor + ringing bell synced to Line 9
    const beat = t - timing.lines[8].start; // line 9 starts at 46.50 s, ends 51.80 s (duration 52.20 s)
    const sub = el('sub');
    const show = MathUtils.smoothstep(beat, 2.0, 2.38);
    const pressed = beat >= 3.55;
    const ring = Math.max(0, beat - 3.92);
    const down = Math.exp(-Math.pow((beat - 3.55) / 0.088, 2));
    sub.style.opacity = show;
    sub.style.transform = 'translate(-50%,-50%) scale(' + (0.78 + 0.22 * show - 0.069 * down) + ')';
    el('subscribeLabel').classList.toggle('done', pressed);
    el('subscribeLabel').textContent = pressed ? '✓ SUBSCRIBED' : 'SUBSCRIBE';
    el('tap').style.opacity = MathUtils.smoothstep(beat, 2.82, 3.10) * (1 - MathUtils.smoothstep(beat, 3.95, 4.15));
    const move = MathUtils.smoothstep(beat, 3.62, 3.92);
    el('tap').style.transform = 'translate(' + (move * 207) + 'px,' + (84 * (1 - MathUtils.smoothstep(beat, 2.82, 3.48)) - 19 * move) + 'px)';
    el('bell').style.transform = 'rotate(' + (Math.sin(26 * ring) * 33 * Math.exp(-3.1 * ring)) + 'deg)';
    el('bell').style.color = ring ? '#d38b0d' : '#163042';
    el('chime').style.opacity = ring ? 1 : 0;

    el('effect').style.opacity = flash;
    el('hook').style.opacity = 1 - MathUtils.smoothstep(t, 2.15, 2.55);

    // One-word low safe-area Tamil captions with semantic colour highlights
    const active = captions.find(c => c.time <= t && t < c.end);
    word.textContent = active?.token ?? '';
    word.style.color = /ஏறு|மஞ்சள்|Off-tracking|Wheelbase|பெரிய|அகலமா|கிடைச்சிடுச்சு|இடம்/.test(word.textContent)
      ? '#ffce57'
      : /பின்|சின்ன|உள்ளே|திரும்பாது/.test(word.textContent)
        ? '#72e5ff'
        : 'white';
    word.style.transform = 'scale(' + (active ? 1 + 0.06 * (1 - MathUtils.smoothstep(t - active.time, 0, 0.1)) : 1) + ')';

    // Outcome checkmark / cross badge
    const result = el('result');
    result.textContent = marker?.[0] ?? '';
    result.style.opacity = marker ? 1 : 0;
    if (marker) {
      result.style.left = marker[1] + 'px';
      result.style.top = marker[2] + 'px';
      result.style.color = marker[0] === '×' ? '#ff6152' : '#5ef0aa';
    }

    // Floating metric badge (e.g., "Car 2.5 m · Bus 5.8 m", "Off-tracking: 2.3 m")
    if (metric && metric[3] > 0.01) {
      metricEl.textContent = metric[0];
      metricEl.style.left = metric[1] + 'px';
      metricEl.style.top = metric[2] + 'px';
      metricEl.style.opacity = metric[3];
    } else {
      metricEl.style.opacity = 0;
    }

    // Part label with tracking leader line + gold pin ring
    name.style.opacity = leader.style.opacity = 0;
    if (!tag) return;
    const [text, target, x, y, opacity] = tag;
    if (opacity <= 0.01) return;
    const p = target.clone().project(camera);
    const tx = (1 + p.x) * 540;
    const ty = (1 - p.y) * 960;
    if (tx < 45 || tx > 920 || ty < 220 || ty > 1360 || p.z > 1) return;
    name.style.opacity = leader.style.opacity = opacity;
    name.textContent = text;
    name.style.left = x + 'px';
    name.style.top = y + 'px';
    pin.setAttribute('cx', tx);
    pin.setAttribute('cy', ty);
    el('line').setAttribute('d', 'M' + x + ' ' + y + ' V' + (y + (ty - y) * 0.34) + ' L' + tx + ' ' + ty);
  };
}
