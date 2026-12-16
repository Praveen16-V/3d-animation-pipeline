// Segment Zero's in-scene infographics, our version: cyan hologram boxes around the key object (translucent glowing fill +
// bright edges, pops in with a flicker), a hologram map of the Indian Ocean (shot 4) and a funnel-silhouette panel (shot 21).
// Everything here is additive and lives on FX_LAYER. Tamil text on canvas needs the Catamaran font loaded first.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { PAL, seg, easeOutBack, easeInOut, hash1, clamp01, fxLayer, ctex, mix } from './core.js';

const RES = new THREE.Vector2(1080, 1920);
const holoCol = new THREE.Color(PAL.holo), edgeCol = new THREE.Color(PAL.holoEdge);

// dark translucent glass behind additive panels: lines stay readable on a bright sky
function backing(w, h) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x041A20, transparent: true, opacity: .62,
    depthWrite: false, fog: false }));
  m.position.z = -.02; m.renderOrder = -1; return m;
}

// pop-in/out envelope with a short deterministic flicker at the start
export function holoEnv(t, t0, t1) {
  const k = seg(t, t0, t0 + .25), out = seg(t, t1 - .16, t1);
  let op = clamp01(k * 2.2) * (1 - out);
  if (t - t0 < .14) op *= .45 + .55 * (hash1(Math.floor(t * 30) * 7.1 + t0) > .35 ? 1 : 0);
  return { op, scale: .9 + .1 * easeOutBack(k) };
}

// ---------- hologram box ----------
export function makeHoloBox({ w = 1, h = 1, d = 1, lineWidth = 3 } = {}) {
  const group = new THREE.Group();
  const inner = new THREE.Group(); group.add(inner);
  const fillMat = new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(0x2FE3D2).multiplyScalar(1.1) }, op: { value: 1 }, t: { value: 0 } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ vec4 wp = modelMatrix * vec4(position, 1.); vP = position; vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform vec3 col; uniform float op, t; varying vec3 vN; varying vec3 vV; varying vec3 vP;
      void main(){ float f = pow(1. - abs(dot(normalize(vN), vV)), 2.);
        float scan = .5 + .5 * sin(vP.y * 18. - t * 5.);
        float a = op * (.20 + .30 * f + .04 * scan);
        gl_FragColor = vec4(col * (1. + .8 * f), a); }`,
    transparent: true, depthWrite: false, blending: THREE.NormalBlending, side: THREE.DoubleSide });
  const fill = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), fillMat); inner.add(fill);
  const edgeMat = new LineMaterial({ color: new THREE.Color(0xE8FFFB).multiplyScalar(1.4), linewidth: lineWidth, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, resolution: RES });
  const edges = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1))), edgeMat);
  inner.add(edges);
  inner.scale.set(w, h, d); fxLayer(group); group.visible = false;
  function update(t, t0, t1) {
    group.visible = t >= t0 && t < t1; if (!group.visible) return;
    const e = holoEnv(t, t0, t1); fillMat.uniforms.op.value = e.op; fillMat.uniforms.t.value = t; edgeMat.opacity = e.op;
    group.scale.setScalar(e.scale);
  }
  return { group, update, setSize(a, b, c) { inner.scale.set(a, b, c); } };
}

// ---------- geography (rough coastlines, lon/lat; stylized, not survey-exact) ----------
const COAST = {
  india: [[66.9,25.0],[68.5,23.6],[70.2,22.9],[69.0,22.4],[70.5,20.8],[72.6,21.4],[72.8,19.0],[73.2,17.0],[73.8,15.4],[74.8,12.9],
    [75.8,11.2],[76.3,9.9],[77.5,8.1],[78.2,8.8],[79.3,10.3],[79.9,10.3],[79.8,11.9],[80.3,13.1],[80.1,15.5],[81.2,16.4],[82.3,17.0],
    [83.3,17.7],[85.1,19.3],[86.7,20.4],[87.0,21.5],[88.2,21.7],[89.0,21.9],[90.5,22.2],[91.8,22.3],[92.3,20.8],[93.5,19.4],[94.3,17.0],
    [94.6,16.0],[95.5,15.8],[96.2,16.8],[97.6,16.5],[98.2,14.5],[98.6,12.5],[98.6,10.0],[98.3,8.0],[99.6,6.5],[100.3,5.4],[101.0,3.0],
    [102.5,2.0],[103.5,1.4],[104.2,1.4],[103.4,3.9],[103.4,5.4],[102.3,6.2],[101.0,6.9],[100.3,8.3],[99.9,9.9],[99.2,10.9],[100.0,12.8],
    [100.9,13.5],[102.0,12.5],[103.0,11.0],[104.5,10.4],[105.2,8.8],[106.7,10.4],[108.5,11.5],[109.3,13.5],[108.0,16.0],[106.5,17.5],[107.5,21.0]],
  lanka: [[79.9,9.7],[80.6,9.4],[81.2,8.6],[81.8,7.4],[81.6,6.4],[80.6,5.9],[80.0,6.6],[79.8,7.0],[79.8,8.0],[79.9,9.0],[79.9,9.7]],
  sumatra: [[95.3,5.6],[97.5,5.2],[98.7,3.8],[100.4,2.0],[101.6,1.7],[103.7,-1.0],[105.8,-5.8],[104.5,-5.9],[102.3,-4.0],[100.4,-1.0],[98.6,1.7],[97.0,3.0],[95.3,5.6]],
  java: [[105.2,-6.8],[106.8,-6.1],[108.5,-6.6],[110.4,-6.9],[112.7,-6.9],[114.4,-7.8],[114.5,-8.7],[111.0,-8.2],[108.0,-7.8],[106.4,-7.0],[105.2,-6.8]],
  borneo: [[108.9,1.5],[109.6,-1.0],[110.3,-2.9],[111.8,-3.5],[114.6,-3.6],[116.2,-2.5],[116.0,1.0],[117.8,1.0],[117.5,4.5],[116.0,6.5],[115.0,5.0],[113.0,3.2],[111.0,1.8],[108.9,1.5]],
  arabia: [[56.4,26.2],[57.3,23.9],[58.8,23.4],[59.8,22.4],[58.5,20.4],[57.8,19.0],[56.5,18.0],[55.0,17.0],[52.2,15.6],[49.0,14.3],[45.0,12.8],[43.5,12.7]],
  africa: [[43.3,11.5],[44.5,10.4],[47.5,11.1],[51.2,11.8],[51.0,10.4],[49.0,6.0],[47.0,3.0],[44.0,-1.0],[41.5,-2.0],[40.0,-4.0],[39.3,-7.0],[40.0,-10.5],[40.5,-15.0]],
  madagascar: [[49.3,-12.0],[50.4,-15.5],[49.5,-17.0],[48.0,-21.5],[47.0,-25.0],[45.2,-25.5],[43.6,-22.0],[44.3,-19.0],[44.0,-17.0],[46.5,-15.5],[48.0,-13.5],[49.3,-12.0]],
  australia: [[113.5,-22.0],[114.2,-21.8],[116.7,-20.6],[121.0,-19.5],[122.3,-17.0],[124.0,-16.3],[125.5,-14.5],[127.0,-14.0],[129.5,-14.9],[130.5,-12.4],[132.5,-11.5]],
};
const DOTS = { andaman: [92.7, 11.7], maldives: [73.5, 4.2], cocos: [96.82, -11.83], diego: [72.4, -7.3] };
export const PLACES = { madras: [80.29, 13.08], penang: [100.33, 5.41], calcutta: [88.3, 22.4], colombo: [79.85, 6.93], cocos: [96.82, -11.83] };

// ---------- hologram map ----------
// makeHoloMap({ width, lon:[a,b], lat:[c,d] }) → { group, toLocal(lon,lat) → Vector3 on the panel, update(t, { op, track, trackPts }) }
export function makeHoloMap({ width = 16, lon = [62, 110], lat = [-15, 26], labels } = {}) {
  const aspect = (lon[1] - lon[0]) / (lat[1] - lat[0]);
  const W = 2048, H = Math.round(2048 / aspect), height = width / aspect;
  const px = (lo, la) => [(lo - lon[0]) / (lon[1] - lon[0]) * W, (1 - (la - lat[0]) / (lat[1] - lat[0])) * H];
  const LABELS = labels || [
    ['இந்தியா', 78.5, 19.0, 64], ['இலங்கை', 80.8, 4.6, 40], ['வங்காள விரிகுடா', 89.0, 15.0, 38],
    ['இந்தியப் பெருங்கடல்', 80.0, -6.5, 58], ['மெட்ராஸ்', 80.29, 13.08, 40, 'dot'], ['பினாங்', 100.33, 5.41, 36, 'dot']];
  const base = ctex(W, H, (g) => {
    g.strokeStyle = 'rgba(107,217,208,0.12)'; g.lineWidth = 2;
    for (let lo = Math.ceil(lon[0] / 5) * 5; lo <= lon[1]; lo += 5) { const [x] = px(lo, 0); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
    for (let la = Math.ceil(lat[0] / 5) * 5; la <= lat[1]; la += 5) { const [, y] = px(0, la); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    const poly = (pts, close) => { g.beginPath(); pts.forEach(([lo, la], i) => { const [x, y] = px(lo, la); i ? g.lineTo(x, y) : g.moveTo(x, y); }); if (close) g.closePath(); };
    for (const [k, pts] of Object.entries(COAST)) {
      const closed = ['lanka', 'sumatra', 'java', 'borneo', 'madagascar'].includes(k);
      if (closed) { poly(pts, true); g.fillStyle = 'rgba(107,217,208,0.16)'; g.fill(); }
      for (const [lw, a] of [[18, .10], [9, .22], [4, .95]]) { poly(pts, closed); g.strokeStyle = `rgba(146,247,230,${a})`; g.lineWidth = lw; g.lineJoin = 'round'; g.stroke(); }
    }
    // India's land fill: close the outline through the interior (top edge of the map)
    poly([...COAST.india, [110, 27], [62, 27]], true); g.fillStyle = 'rgba(107,217,208,0.13)'; g.fill();
    for (const [lo, la] of Object.values(DOTS)) { const [x, y] = px(lo, la); g.fillStyle = 'rgba(146,247,230,.8)'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [txt, lo, la, size, kind] of LABELS) {
      let [x, y] = px(lo, la);
      if (kind === 'dot') { g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x, y, 11, 0, 7); g.fill(); g.strokeStyle = 'rgba(146,247,230,.9)'; g.lineWidth = 4;
        g.beginPath(); g.arc(x, y, 22, 0, 7); g.stroke(); x += 0; y -= 46; }
      g.font = `800 ${size}px Catamaran`; g.lineWidth = 10; g.strokeStyle = 'rgba(4,24,30,.85)'; g.strokeText(txt, x, y);
      g.fillStyle = 'rgba(218,255,236,.95)'; g.fillText(txt, x, y);
    }
  }, [1, 1]);
  base.wrapS = base.wrapT = THREE.ClampToEdgeWrapping;
  const group = new THREE.Group();
  const panelMat = new THREE.MeshBasicMaterial({ map: base, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 1, fog: false });
  panelMat.color.setScalar(.9);
  const back = backing(width, height); group.add(back);
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), panelMat); group.add(panel);
  const frameMat = new LineMaterial({ color: edgeCol.clone().multiplyScalar(1.5), linewidth: 3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, resolution: RES });
  const fr = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(new THREE.PlaneGeometry(width, height))), frameMat);
  group.add(fr);
  const toLocal = (lo, la) => new THREE.Vector3(((lo - lon[0]) / (lon[1] - lon[0]) - .5) * width, ((la - lat[0]) / (lat[1] - lat[0]) - .5) * height, .02);
  // the ship's track: a bright line that draws itself, with a glowing head
  const trackMat = new LineMaterial({ color: new THREE.Color(0xFFE7A8).multiplyScalar(1.8), linewidth: 7, transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, resolution: RES, dashed: false });
  let trackLine = null;
  const head = new THREE.Mesh(new THREE.CircleGeometry(height * .012, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xFFF2C8).multiplyScalar(3),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  head.position.z = .04; group.add(head);
  const icons = [];
  fxLayer(group);
  function trackPoint(pts, u) {   // u 0..1 along the polyline by length
    const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); L.push(d); tot += d; }
    let want = u * tot; for (let i = 1; i < pts.length; i++) { if (want <= L[i - 1]) return { i, p: pts[i - 1].clone().lerp(pts[i], want / L[i - 1]) }; want -= L[i - 1]; }
    return { i: pts.length - 1, p: pts[pts.length - 1].clone() };
  }
  // icons: small ship marks that pop in at given times (sunk merchant ships), [{ lon, lat, t0 }]
  function update(t, { op = 1, trackLL = [], u = 0, iconsLL = [] } = {}) {
    panelMat.opacity = op; frameMat.opacity = op; back.material.opacity = .62 * op;
    if (trackLL.length > 1) {
      const pts = trackLL.map(([lo, la]) => toLocal(lo, la));
      const { i, p } = trackPoint(pts, clamp01(u));
      const shown = [...pts.slice(0, i), p]; if (shown.length < 2) shown.unshift(pts[0].clone());
      const flat = []; shown.forEach(v => flat.push(v.x, v.y, .03));
      if (trackLine) { group.remove(trackLine); trackLine.geometry.dispose(); }
      const geo = new LineGeometry(); geo.setPositions(flat); trackLine = new Line2(geo, trackMat); fxLayer(trackLine); group.add(trackLine);
      trackMat.opacity = op; head.position.set(p.x, p.y, .04); head.visible = u > 0 && u < 1.001;
      head.scale.setScalar(1 + .25 * Math.sin(t * 14));
    } else head.visible = false;
    while (icons.length < iconsLL.length) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(height * .045, height * .03), new THREE.MeshBasicMaterial({ map: shipIcon(), transparent: true,
        depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); fxLayer(m); group.add(m); icons.push(m);
    }
    icons.forEach((m, k) => { const ic = iconsLL[k]; if (!ic) { m.visible = false; return; } const e = holoEnv(t, ic.t0, 1e9);
      m.visible = t >= ic.t0; m.material.opacity = e.op * op; m.position.copy(toLocal(ic.lon, ic.lat)); m.position.z = .05; m.scale.setScalar(e.scale * (1 + .3 * (1 - seg(t, ic.t0, ic.t0 + .2)))); });
  }
  return { group, toLocal, update, width, height };
}

let _shipIcon = null;
function shipIcon() {
  return _shipIcon || (_shipIcon = ctex(256, 170, (g, w, h) => {
    g.fillStyle = 'rgba(255,120,90,1)'; g.strokeStyle = 'rgba(255,220,200,1)'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(20, 100); g.lineTo(236, 100); g.lineTo(206, 150); g.lineTo(50, 150); g.closePath(); g.fill();
    g.fillRect(105, 52, 46, 48); g.fillRect(118, 18, 20, 36);
    g.beginPath(); g.moveTo(40, 40); g.lineTo(216, 160); g.moveTo(216, 40); g.lineTo(40, 160); g.stroke();   // ✕ = sunk
  }));
}

// ---------- funnel silhouettes (shot 21): Emden with 3 funnels → a 4th fake one → matches a British 4-funnel cruiser ----------
// Portrait panel (fits the 9:16 frame). draw(k1, k2, op): k1 0..1 the fake funnel rises (with a "போலி" box),
// k2 0..1 the British outline slides up from below onto the Emden's. fakeIndex: where the fake goes (0 = front .. 3 = back).
export function makeSilhouettePanel({ width = 9, fakeIndex = 3, labelFake = 'போலி', labelBrit = 'பிரிட்டிஷ் கப்பல்', labelEmden = 'எம்டன்' } = {}) {
  const CW = 1600, CH = 2000; const height = width * CH / CW;
  const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const back = backing(width, height);
  const group = new THREE.Group(); group.add(back, new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat)); fxLayer(group);
  const poly = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  function ship(x0, y, len, { fakeAt = -1, kFake = 0, funnels = 3, col = [146, 247, 230], glow = 1 } = {}) {
    const s = len / 1000, P = (x, yy) => [x0 + x * s, y + yy * s], C = a => `rgba(${col[0]},${col[1]},${col[2]},${a})`;
    g.lineJoin = 'round'; g.lineCap = 'round';
    const hull = [P(0, 0), P(60, 60), P(940, 60), P(1000, 10), P(980, -10), P(820, -10), P(800, -40), P(200, -40), P(180, -10), P(20, -20)];
    poly(hull); g.fillStyle = C(.14); g.fill();
    for (const [lw, a] of [[24, .10 * glow], [11, .24 * glow], [5, 1]]) {
      g.strokeStyle = C(a); g.lineWidth = lw; poly(hull); g.stroke();
      g.beginPath(); g.moveTo(...P(250, -40)); g.lineTo(...P(250, -100)); g.lineTo(...P(330, -100)); g.lineTo(...P(330, -40)); g.stroke();
      g.beginPath(); g.moveTo(...P(230, -40)); g.lineTo(...P(215, -330)); g.moveTo(...P(800, -40)); g.lineTo(...P(815, -300)); g.stroke();
    }
    const slots = [370, 470, 570, 670], real = funnels === 4 ? slots : [400, 525, 650];
    const xs = fakeAt >= 0 ? slots : real;
    xs.forEach((fx, i) => {
      const fake = i === fakeAt; if (fake && kFake <= 0) return;
      const hgt = 150 * (fake ? easeInOut(kFake) : 1), fc = fake ? [255, 214, 140] : col, F = a => `rgba(${fc[0]},${fc[1]},${fc[2]},${a})`;
      const quad = [P(fx - 28, -40), P(fx + 5, -40 - hgt), P(fx + 55, -40 - hgt), P(fx + 28, -40)];
      poly(quad); g.fillStyle = F(.18); g.fill(); g.setLineDash(fake ? [22, 16] : []);
      for (const [lw, a] of [[16, .12 * glow], [5, 1]]) { g.strokeStyle = F(a); g.lineWidth = lw; poly(quad); g.stroke(); }
      g.setLineDash([]);
      if (fake && kFake > .55) {
        const a = seg(kFake, .55, 1), [bx, by] = P(fx - 70, -40 - 150 - 45), bw = 195 * s, bh = (150 + 70) * s;
        g.strokeStyle = `rgba(255,214,140,${a})`; g.lineWidth = 6; g.strokeRect(bx, by, bw, bh);
        g.font = '800 92px Catamaran'; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.lineWidth = 14; g.strokeStyle = `rgba(4,24,30,${.85 * a})`;
        g.strokeText(labelFake, bx + bw / 2, by - 14); g.fillStyle = `rgba(255,230,180,${a})`; g.fillText(labelFake, bx + bw / 2, by - 14);
      }
    });
  }
  function label(txt, x, y, rgb, a) {
    g.font = '800 96px Catamaran'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 16; g.strokeStyle = `rgba(4,24,30,${.85 * a})`;
    g.strokeText(txt, x, y); g.fillStyle = `rgba(${rgb},${a})`; g.fillText(txt, x, y);
  }
  function draw(k1, k2, op = 1) {
    g.clearRect(0, 0, CW, CH);
    back.material.opacity = .62 * op;
    g.globalAlpha = op;
    const L = 1400, x0 = (CW - L) / 2, yE = 820, yB0 = 1560, kk = easeInOut(k2), yB = mix(yB0, yE, kk);
    label(labelEmden, CW / 2, 300, '146,247,230', 1);
    ship(x0, yE, L, { fakeAt: fakeIndex, kFake: k1 });
    if (k2 > 0) {
      g.globalAlpha = op * clamp01(k2 * 3);
      ship(x0, yB, L, { funnels: 4, col: [255, 255, 255], glow: .7 });
      label(labelBrit, CW / 2, yB + 210, '255,255,255', 1 - kk * .25);
      g.globalAlpha = op;
    }
    g.globalAlpha = 1; tex.needsUpdate = true;
  }
  draw(0, 0);
  return { group, draw, width, height };
}

export const mixLL = (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k)];
