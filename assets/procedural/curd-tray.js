// Steel tray with curd (thayir) in a steel kinnam + ice block; curd can turn sour via setState(0..1).
import * as THREE from 'three';
import { mulberry32, TEX, MAT, shadowAll, box, lathe } from '/engine/materials.js';

export function makeCurdTray() {
  const tray = new THREE.Group();
  const steel = MAT.steel(0.22);
  tray.add(lathe([[0, 0], [0.2, 0], [0.225, 0.012], [0.235, 0.022], [0.238, 0.026], [0.233, 0.027]], 64, steel));
  const curd = new THREE.Group(); curd.position.set(-0.095, 0.006, 0); tray.add(curd);
  curd.add(lathe([[0, 0], [0.055, 0], [0.058, 0.004], [0.095, 0.04], [0.112, 0.074], [0.118, 0.082], [0.121, 0.084], [0.116, 0.084], [0.11, 0.077], [0.09, 0.044], [0.05, 0.01], [0, 0.01]], 64, steel));
  const curdMat = new THREE.MeshPhysicalMaterial({ color: '#fbf8ee', roughness: 0.42, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.15, 0.15) });
  const curdTop = new THREE.Mesh(new THREE.CircleGeometry(0.104, 48), curdMat); curdTop.rotation.x = -Math.PI / 2; curdTop.position.y = 0.068; curd.add(curdTop);
  const whey = new THREE.Mesh(new THREE.CircleGeometry(0.045, 32), new THREE.MeshPhysicalMaterial({ color: '#d8cf7a', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.85 }));
  whey.rotation.x = -Math.PI / 2; whey.position.set(0.02, 0.0695, 0.015); whey.scale.set(1.3, 0.8, 1); curd.add(whey);
  const bubbles = new THREE.Group(); curd.add(bubbles);
  const bm = new THREE.MeshPhysicalMaterial({ color: '#f3ecb5', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.75 });
  const rb = mulberry32(77);
  for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.004 + rb() * 0.006, 12, 8), bm); const a = rb() * Math.PI * 2, r = rb() * 0.085; b.position.set(Math.cos(a) * r, 0.069, Math.sin(a) * r); b.scale.y = 0.6; bubbles.add(b); }
  const ice = new THREE.Group(); ice.position.set(0.115, 0.006, 0); tray.add(ice);
  const iceMat = new THREE.MeshPhysicalMaterial({ color: '#cdeeff', map: TEX.frost(), roughness: 0.12, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.9, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.35, 0.35), emissive: new THREE.Color('#4fb4e6'), emissiveIntensity: 0.12 });
  const iceBlock = box(0.15, 0.11, 0.11, iceMat, 0.022, 4); iceBlock.position.y = 0.055; ice.add(iceBlock);
  const water = new THREE.MeshPhysicalMaterial({ color: '#bfe6fb', roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.6, normalMap: TEX.rough(), normalScale: new THREE.Vector2(0.4, 0.4) });
  const drops = new THREE.Group(); tray.add(drops);
  for (let i = 0; i < 9; i++) { const dd = new THREE.Mesh(new THREE.SphereGeometry(0.006 + rb() * 0.005, 12, 8), water); dd.scale.y = 0.45; dd.position.set(0.04 + rb() * 0.16, 0.009, -0.09 + rb() * 0.18); drops.add(dd); }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.11, 48), water); puddle.rotation.x = -Math.PI / 2; puddle.scale.set(1.15, 0.85, 1); puddle.position.set(0.105, 0.0085, 0.005); tray.add(puddle);
  const sliver = box(0.03, 0.012, 0.022, iceMat, 0.005); sliver.position.set(0.12, 0.014, 0.01); sliver.rotation.y = 0.5; tray.add(sliver);
  shadowAll(tray); puddle.castShadow = false; drops.traverse(o => (o.castShadow = false));
  return {
    group: tray, curd, ice, iceBlock, puddle, drops, sliver, whey, bubbles, curdMat,
    setState(melt) {
      const m = THREE.MathUtils.clamp(melt, 0, 1);
      ice.visible = m < 0.98; iceBlock.scale.set(1 - m * 0.75, 1 - m * 0.85, 1 - m * 0.75); iceBlock.position.y = 0.055 * (1 - m * 0.85);
      puddle.visible = m > 0.05; puddle.scale.set(0.5 + m * 0.75, 0.4 + m * 0.5, 1);
      sliver.visible = m >= 0.98; whey.visible = m > 0.5; bubbles.visible = m > 0.5;
      curdMat.color.set('#fbf8ee').lerp(new THREE.Color('#e9d98d'), m);
    },
  };
}
