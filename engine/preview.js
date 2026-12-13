// Shared browser preview player: plays the scene live on the GPU, scaled to the window.
// Nothing is written to disk. Open http://127.0.0.1:5181/ (add ?t=7.5 to start paused at a time).
const params = new URLSearchParams(location.search);
const platform = (params.get('platform') || '').toLowerCase();
if (platform) document.body.dataset.platform = platform;

if (!params.has('render')) {
  document.body.classList.add('preview');
  const stage = document.getElementById('stage');
  const fit = () => {
    const s = Math.min((innerHeight - 64) / 1920, innerWidth / 1080);
    stage.style.transform = `scale(${s})`;
    stage.style.marginLeft = `${Math.max(0, (innerWidth - 1080 * s) / 2)}px`;
  };
  addEventListener('resize', fit);
  fit();

  const wait = () => new Promise(r => {
    const c = () => (window.sceneReady ? r() : setTimeout(c, 30));
    c();
  });
  await wait();
  const FPS = window.FPS;
  const N = Math.max(1, Math.round(window.DURATION * FPS));
  const $ = id => document.getElementById(id);
  $('scrub').max = N - 1;
  let frame = params.has('t') ? Math.max(0, Math.min(N - 1, Math.round(Number(params.get('t')) * FPS))) : 0;
  let playing = !params.has('t');
  let last = performance.now();
  let acc = 0;
  let drawn = 0;
  let fpsT = performance.now();

  const voice = $('voice');
  const seekVoice = sec => {
    if (!voice) return;
    try {
      if (voice.readyState >= 1) voice.currentTime = sec;
    } catch {
      // ignore if audio not loaded yet
    }
  };
  const show = () => {
    window.renderAt(frame / FPS);
    drawn++;
    $('scrub').value = frame;
    $('time').textContent = `${(frame / FPS).toFixed(2)} s · f${frame}`;
  };
  const setPlaying = p => {
    playing = p;
    $('play').textContent = p ? '⏸ Pause' : '▶ Play';
    last = performance.now();
    acc = 0;
    if (!voice) return;
    if (p) {
      seekVoice(frame / FPS);
      voice.play().catch(() => {});
    } else {
      voice.pause();
    }
  };

  $('play').onclick = () => setPlaying(!playing);
  $('prev').onclick = () => {
    setPlaying(false);
    frame = (frame - 1 + N) % N;
    seekVoice(frame / FPS);
    show();
  };
  $('next').onclick = () => {
    setPlaying(false);
    frame = (frame + 1) % N;
    seekVoice(frame / FPS);
    show();
  };
  $('scrub').oninput = e => {
    setPlaying(false);
    frame = Number(e.target.value);
    seekVoice(frame / FPS);
    show();
  };
  addEventListener('keydown', e => {
    if (e.code === 'Space') { e.preventDefault(); setPlaying(!playing); }
    if (e.code === 'ArrowLeft') $('prev').click();
    if (e.code === 'ArrowRight') $('next').click();
  });

  setPlaying(playing);
  show();

  const tick = now => {
    if (playing) {
      acc += ((now - last) / 1000) * FPS;
      last = now;
      if (acc >= 1) {
        const nextFrame = (frame + Math.floor(acc)) % N;
        if (nextFrame < frame && voice) seekVoice(nextFrame / FPS);
        frame = nextFrame;
        acc -= Math.floor(acc);
        show();
      }
    }
    if (now - fpsT > 1000) {
      const gpu = String(window.gpuInfo || '').replace(/ANGLE \(|\)$/g, '').split(',').slice(0, 2).join(',');
      $('fps').textContent = `${((drawn * 1000) / (now - fpsT)).toFixed(0)} fps${gpu ? ' · ' + gpu : ''}`;
      drawn = 0;
      fpsT = now;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
