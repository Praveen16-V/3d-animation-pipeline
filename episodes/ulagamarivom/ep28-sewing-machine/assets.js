import {cottonThread} from './thread.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const material = (color, roughness, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness });
const shell = material('#ded9cc', .48);
const trim = material('#37494d', .54);
const steel = material('#abb4b8', .3, .78);
const dark = material('#292b2c', .65, .24);
const red = cottonThread('#e63724');
const blue = cottonThread('#069ccd');

function mesh(parent, geometry, finish, x = 0, y = 0, z = 0) {
  const part = new THREE.Mesh(geometry, finish);
  part.position.set(x, y, z);
  part.castShadow = true;
  part.receiveShadow = true;
  parent.add(part);
  return part;
}

function block(parent, size, edge, finish, x, y, z) {
  return mesh(parent, new RoundedBoxGeometry(...size, 3, edge), finish, x, y, z);
}

function cylinder(parent, radius, height, finish, x, y, z, tip = radius) {
  return mesh(parent, new THREE.CylinderGeometry(tip, radius, height, 32), finish, x, y, z);
}

function ring(parent, radius, wire, finish, x, y, z, arc = Math.PI * 2) {
  const part = mesh(parent, new THREE.TorusGeometry(radius, wire, 12, 56, arc), finish, x, y, z);
  part.rotation.x = -Math.PI / 2;
  return part;
}

function beveledProfile(parent, shape, depth, edge, finish, x, y, z) {
  return mesh(parent, new THREE.ExtrudeGeometry(shape, {
    depth, bevelSize: edge, bevelThickness: edge, bevelSegments: 12, curveSegments: 32,
  }), finish, x, y, z);
}

function fabricMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#303e50';
  ctx.fillRect(0, 0, 128, 128);
  for (let s = 0; s < 128; s += 4) {
    ctx.fillStyle = s % 8 ? '#4a586a' : '#3b485b';
    ctx.fillRect(s, 0, 2, 128);
    ctx.fillStyle = s % 8 ? '#69737d55' : '#111b2a66';
    ctx.fillRect(0, s, 128, 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 10); texture.anisotropy = 8;
  return new THREE.MeshStandardMaterial({
    map: texture, bumpMap: texture, bumpScale: .00038, roughness: .93,
  });
}

export function makeMachine(scene) {
  const machine = new THREE.Group();
  scene.add(machine);
  const needleX = -.125;
  const needleZ = .019;
  const mouth = new THREE.Shape();
  mouth.moveTo(-.19, .189);
  mouth.quadraticCurveTo(-.205, .252, -.18, .272);
  mouth.quadraticCurveTo(-.16, .287, -.126, .287);
  mouth.lineTo(.146, .278);
  mouth.quadraticCurveTo(.191, .278, .195, .238);
  mouth.lineTo(.191, .045);
  mouth.lineTo(.098, .045);
  mouth.lineTo(.094, .158);
  mouth.quadraticCurveTo(.095, .184, .065, .183);
  mouth.lineTo(-.057, .177);
  mouth.quadraticCurveTo(-.071, .176, -.077, .155);
  mouth.lineTo(-.089, .141);
  mouth.lineTo(-.158, .141);
  mouth.quadraticCurveTo(-.19, .145, -.19, .189);
  const casing = beveledProfile(machine, mouth, .119, .009, shell, 0, 0, -.074);

  const base = new THREE.Group();
  machine.add(base);
  block(base, [.410, .013, .207], .006, dark, 0, .007, -.001);
  block(base, [.406, .050, .095], .007, shell, 0, .038, -.053);
  block(base, [.247, .050, .110], .007, shell, .080, .038, .049);
  block(base, [.037, .050, .110], .006, shell, -.184, .038, .049);
  const cover = new THREE.Group();
  machine.add(cover);
  cover.position.set(-.104, .038, .069);
  block(cover, [.121, .050, .070], .006, shell, 0, 0, 0);
  block(cover, [.053, .002, .028], .002, trim, -.020, .025, -.018);
  block(cover, [.023, .001, .002], .0004, dark, -.020, .026, -.009);
  // Tension scale and LCD stitch chart printed on the front face.
  const chart = document.createElement('canvas');
  chart.width=512; chart.height=192;
  const ink=chart.getContext('2d');
  ink.fillStyle='#b4c6ba'; ink.fillRect(0,0,512,192);
  ink.fillStyle='#324344'; ink.font='62px monospace'; ink.fillText('01',24,83);
  ink.font='26px monospace'; ink.fillText('2.5   0.0',24,148);
  ink.lineWidth=4; ink.strokeStyle='#324344'; ink.beginPath();
  for(let i=0;i<9;i++){const px=282+i*21, py=58+(i%2)*66; if(i)ink.lineTo(px,py);else ink.moveTo(px,py)}
  ink.stroke();
  const lcdMap=new THREE.CanvasTexture(chart);
  lcdMap.colorSpace=THREE.SRGBColorSpace;
  mesh(machine,new THREE.PlaneGeometry(.034,.018),new THREE.MeshStandardMaterial({map:lcdMap,roughness:.42}),.137,.238,.0583);
  // The faceplate seam and vents give the head a readable front and side.
  for(let row=0;row<5;row++) block(machine,[.022,.0011,.001],.0004,trim,-.161,.249-row*.003,.056);
  const handwheel = cylinder(machine, .041, .025, trim, .205, .226, -.015);
  handwheel.rotation.z = Math.PI / 2;
  const cap = cylinder(machine, .027, .003, shell, .219, .226, -.015);
  cap.rotation.z = Math.PI / 2;
  for (let i = 0; i < 30; i++) {
    const angle = i * Math.PI / 15;
    const rib = block(machine, [.020, .0018, .0022], .0007, trim,
      .207, .226 + .041 * Math.cos(angle), -.015 + .041 * Math.sin(angle));
    rib.rotation.x = angle;
  }
  block(machine, [.047, .033, .003], .005, trim, .137, .235, .055);
  block(machine, [.035, .020, .002], .002, material('#7a9c9e', .31), .137, .238, .057);
  for (const y of [.188, .175]) {
    for (const x of [.122, .14, .158]) {
      block(machine, [.011, .007, .004], .002, trim, x, y, .054);
    }
  }
  cylinder(machine, .011, .029, red, -.019, .302, -.014);
  for (const y of [.287, .318]) cylinder(machine, .012, .002, dark, -.019, y, -.014);
  block(machine, [.006, .038, .012], .003, dark, -.151, .217, .055);
  for (let i = 0; i < 20; i++) {
    ring(machine, .011, .00038, red, -.019, .289 + i * .0014, -.014);
  }
  const cotton = fabricMaterial();
  return { machine, casing, base, cover, cotton, needleX, needleZ, red, blue };
}
