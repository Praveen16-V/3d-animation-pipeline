// Browser preview player: plays the scene live on the GPU, scaled to the window.
// Nothing is written to disk. Open http://127.0.0.1:5181/ (add ?t=7.5 to start paused at a time).
const params = new URLSearchParams(location.search);
if (!params.has('render')) {
  document.body.classList.add('preview');
  const stage = document.getElementById('stage');
  const fit = () => {
    const s = Math.min((innerHeight - 64) / 1920, innerWidth / 1080);
    stage.style.transform = `scale(${s})`;
    stage.style.marginLeft = `${Math.max(0, (innerWidth - 1080 * s) / 2)}px`;
  };
  addEventListener('resize', fit); fit();

  const wait = () => new Promise(r => { const c = () => (window.sceneReady ? r() : setTimeout(c, 30)); c(); });
  await wait();
  const FPS = window.FPS, N = Math.round(window.DURATION * FPS);
  const $ = id => document.getElementById(id);
  $('scrub').max = N - 1;   // the scrub bar must cover the whole episode, not the 10 s sample
  let frame = params.has('t') ? Math.round(Number(params.get('t')) * FPS) : 0;
  let playing = !params.has('t'), last = performance.now(), acc = 0, drawn = 0, fpsT = performance.now();
  const show = () => {
    window.renderAt(frame / FPS); drawn++;
    $('scrub').value = frame; $('time').textContent = `${(frame / FPS).toFixed(2)} s · f${frame}`;
  };
  const voice = $('voice');   // narration track, locked to the picture (seek on play)
  const setPlaying = p => { playing = p; $('play').textContent = p ? '⏸ Pause' : '▶ Play'; last = performance.now(); acc = 0; if (p) { voice.currentTime = frame / FPS; voice.play().catch(() => {}); } else voice.pause(); };
  $('play').onclick = () => setPlaying(!playing);
  $('prev').onclick = () => { setPlaying(false); frame = (frame - 1 + N) % N; show(); };
  $('next').onclick = () => { setPlaying(false); frame = (frame + 1) % N; show(); };
  $('scrub').oninput = e => { setPlaying(false); frame = Number(e.target.value); show(); };
  addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
    if (e.code === 'ArrowLeft') $('prev').click();
    if (e.code === 'ArrowRight') $('next').click();
  });
  setPlaying(playing); show();
  const tick = now => {
    if (playing) {
      // real-time playback: advance by wall clock, skip frames if the GPU falls behind
      acc += (now - last) / 1000 * FPS; last = now;
      if (acc >= 1) { frame = (frame + Math.floor(acc)) % N; acc -= Math.floor(acc); show(); }
    }
    if (now - fpsT > 1000) { $('fps').textContent = `${(drawn * 1000 / (now - fpsT)).toFixed(0)} fps · ${String(window.gpuInfo).replace(/ANGLE \(|\)$/g, '').split(',').slice(0, 2).join(',')}`; drawn = 0; fpsT = now; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
