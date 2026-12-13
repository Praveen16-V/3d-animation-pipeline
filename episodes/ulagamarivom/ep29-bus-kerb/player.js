import './scene.js';
const params = new URLSearchParams(location.search);
if (!params.has('render')) {
  document.body.classList.add('preview');
  const get = id => document.getElementById(id);
  const stage = get('stage'), voice = get('voice'), play = get('play'), scrub = get('scrub');
  function fit() {
    const scale = Math.min((innerHeight - 64) / 1920, innerWidth / 1080);
    stage.style.transform = 'scale(' + scale + ')';
    stage.style.marginLeft = Math.max(0, (innerWidth - 1080 * scale) / 2) + 'px';
  }
  fit(); addEventListener('resize', fit);
  const last = Math.round(window.DURATION * 30) - 1;
  scrub.max = last;
  let frame = -1;
  function show(index) {
    const next = Math.max(0, Math.min(last, index));
    if (next === frame) return;
    frame = next;
    window.renderAt(frame / 30);
    scrub.value = frame;
    get('time').textContent = (frame / 30).toFixed(1) + ' / ' + window.DURATION.toFixed(1) + ' s';
  }
  function seek(index) {
    voice.pause(); show(index); voice.currentTime = frame / 30;
  }
  async function toggle() {
    if (!voice.paused) { voice.pause(); return; }
    if (voice.ended || frame === last) seek(0);
    try { await voice.play(); } catch { play.textContent = 'Retry audio'; }
  }
  play.textContent = '▶ Play with sound';
  play.onclick = toggle;
  voice.onplay = () => play.textContent = '⏸ Pause';
  voice.onpause = () => play.textContent = '▶ Play with sound';
  get('prev').onclick = () => seek(frame - 1);
  get('next').onclick = () => seek(frame + 1);
  scrub.oninput = () => seek(Number(scrub.value));
  addEventListener('keydown', event => {
    if (event.code === 'Space') { event.preventDefault(); toggle(); }
    if (event.code === 'ArrowRight') { event.preventDefault(); seek(frame + 1); }
    if (event.code === 'ArrowLeft') { event.preventDefault(); seek(frame - 1); }
  });
  seek(Math.round((Number(params.get('t')) || 0) * 30));
  function tick() {
    if (!voice.paused) show(Math.floor(voice.currentTime * 30));
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
