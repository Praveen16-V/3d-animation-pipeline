import * as T from 'three';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {finish,unwrap} from './surfaces.js';
import {D,offset,slope} from './track.js';

let seed=2911;
const rand=()=>(seed=seed*16807%2147483647)/2147483647;

// Ballast bed, angular stones, cess, a station end with two platforms, masts and wires, trees and haze.
export function makeWorld(scene){
  const group=new T.Group();scene.add(group);
  const mesh=(g,m,x=0,y=0,z=0,parent=group)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o};
  const box=(m,x,y,z,w,h,d,r=0,parent=group)=>mesh(r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z,parent);

  const bedMat=finish('stone',0x8a837b,0,.006);
  const cessMat=finish('stone',0x7d7656,0,.008);
  const concrete=finish('stone',0xcfc8bb,0,.0012);
  const paint=c=>finish('paint',c,.04,.0005);
  const dark=paint(0x3a3c3d),galv=finish('paint',0x9aa1a3,.4,.0003),yellow=paint(0xf0c22c),white=paint(0xe9e4d8);

  // Ballast shoulders and bed under both routes.
  // single-track bed before the turnout, wide bed where the routes spread
  unwrap(mesh(new T.BoxGeometry(5.9,.2,240),bedMat,-.15,-.17,112).geometry,.5);
  unwrap(mesh(new T.BoxGeometry(11,.2,225),bedMat,D/2,-.17,-120.5).geometry,.5);
  unwrap(mesh(new T.BoxGeometry(60,.3,330),cessMat,D/2,-.34,-70).geometry,.7);
  box(new T.MeshStandardMaterial({color:0x6f6044,roughness:1}),0,-.6,-60,500,.4,500);

  // Instanced angular ballast stones, densest where the camera works.
  const chip=new T.IcosahedronGeometry(1,0),cp=chip.attributes.position;
  for(let j=0;j<cp.count;j++){const v=new T.Vector3().fromBufferAttribute(cp,j);v.multiplyScalar(.9+.28*Math.sin(13*v.x+9*v.y+5*v.z));cp.setXYZ(j,v.x,v.y,v.z)}
  chip.computeVertexNormals();
  const rock=finish('stone',0xffffff,0,.0004);rock.flatShading=true;
  const zones=[[-12,16,-2.6,2.4,52000],[16,40,-2.6,6.4,26000],[-30,-12,-2.6,2.4,9000]];
  const total=zones.reduce((a,z)=>a+z[4],0);
  const stones=new T.InstancedMesh(chip,rock,total),o=new T.Object3D(),tint=[0x928c89,0xb2a79e,0xaca7a2,0xc4b5a5,0x807976,0x6c6a69,0x9d9286];
  let n=0;
  for(const [s0,s1,x0,x1,count] of zones)for(let i=0;i<count;i++){
    const s=s0+rand()*(s1-s0),x=x0+rand()*(x1-x0);
    const a=.018+rand()*.03;
    o.position.set(x,-.098+rand()*.03,-s);o.rotation.set(rand()*6,rand()*6,rand()*6);o.scale.set(a,a*.75,a*1.2);o.updateMatrix();
    stones.setMatrixAt(n,o.matrix);stones.setColorAt(n,new T.Color(tint[n%tint.length]));n++;
  }
  stones.castShadow=stones.receiveShadow=true;group.add(stones);

  // Cess detail: concrete cable troughs, kilometre post and dry grass clumps.
  for(const x of [-3.0,D+3.1])for(let s=-80;s<160;s+=1.2){const t=box(concrete,x,-.16,-s,.36,.14,1.16,.015);t.castShadow=false}
  const grassMat=finish('stone',0x8d8a52,0,.003),grassGeo=new T.ConeGeometry(.07,.28,5);
  const tufts=new T.InstancedMesh(grassGeo,grassMat,5000);
  for(let i=0;i<5000;i++){
    const side=i%2?1:-1,s=-60+rand()*130,x=side>0?(s<8?2.95:D+3.4)+rand()*12:-3.3-rand()*12;
    o.position.set(x,-.19,-s);o.rotation.set((rand()-.5)*.5,rand()*6,(rand()-.5)*.5);const k=.6+rand()*1.3;o.scale.set(k,k*(.6+rand()),k);o.updateMatrix();tufts.setMatrixAt(i,o.matrix);
    tufts.setColorAt(i,new T.Color([0xb7ad73,0x8f9a58,0xa59a63,0x7d8a4c][i%4]));
  }
  tufts.receiveShadow=true;tufts.visible=false;group.add(tufts);// cone tufts read as toy-like; hidden until a better grass model

  // Platforms: 1 beside the straight track, 2 beside the loop.
  for(const [x0,x1] of [[-7.2,-1.68],[D+1.68,D+7.2]]){
    const cx=(x0+x1)/2,w=x1-x0,s0=58,len=190;
    unwrap(box(concrete,cx,.4,-(s0+len/2),w,.86,len).geometry,.6);
    const edge=x0<0?x1-.25:x0+.25;
    box(yellow,edge,.832,-(s0+len/2),.32,.02,len);
    for(let s=s0+18;s<s0+len;s+=7){
      const px=cx+(x0<0?-.6:.6);
      mesh(new T.CylinderGeometry(.09,.09,3.4,12),white,px,2.5,-s);
    }
    box(paint(0x9a4a35),cx,4.25,-(s0+18+(len-18)/2),w+.8,.16,len-18);
  }
  // Station board at the platform 1 ramp (generic, no station name).
  box(paint(0xf4d34a),-3.8,2.6,-58,1.8,.5,.06,.02);
  for(const x of [-4.55,-3.05])mesh(new T.CylinderGeometry(.04,.04,2.4,8),dark,x,1.2,-58);

  // Landmark: yard lamp post at the switch, banded base.
  const band=new T.CanvasTexture((()=>{const c=document.createElement('canvas');c.width=16;c.height=128;const g=c.getContext('2d');for(let i=0;i<8;i++){g.fillStyle=i%2?'#1c1d1f':'#f0c22c';g.fillRect(0,i*16,16,16)}return c})());
  band.colorSpace=T.SRGBColorSpace;
  const lamp=new T.Group();lamp.position.set(-3.45,0,-4.2);group.add(lamp);
  mesh(new T.CylinderGeometry(.16,.2,1.6,20),new T.MeshStandardMaterial({map:band,roughness:.7}),0,.6,0,lamp);
  mesh(new T.CylinderGeometry(.08,.12,8.4,16),galv,0,5,0,lamp);
  mesh(new T.CylinderGeometry(.04,.04,1.6,8),galv,.7,9,0,lamp).rotation.z=Math.PI/2.4;
  box(dark,1.45,9.3,0,.7,.16,.32,.04,lamp);

  // Home signal on the approach, with a junction route indicator.
  const signal=new T.Group();signal.position.set(-2.6,0,26);group.add(signal);
  mesh(new T.CylinderGeometry(.1,.12,6,12),white,0,3,0,signal);
  box(dark,0,6.1,0,.5,1.5,.25,.05,signal);
  // backing board with white border, lens hoods, and an arm carrying the route indicator
  mesh(new T.CylinderGeometry(.5,.5,.03,32),white,0,6.1,-.15,signal).rotation.x=Math.PI/2;
  mesh(new T.CylinderGeometry(.46,.46,.035,32),dark,0,6.1,-.14,signal).rotation.x=Math.PI/2;
  for(let i=0;i<3;i++){const h=mesh(new T.CylinderGeometry(.16,.16,.16,20,1,true,-Math.PI/2,Math.PI),dark,0,6.6-i*.45,.22,signal);h.rotation.x=Math.PI/2}
  box(dark,.45,7.25,.08,.95,.08,.06,0,signal);box(dark,.5,7.25,.1,.8,.45,.05,.03,signal);
  const aspects=[0xff3326,0xffc23a,0x48ff7d].map((c,i)=>{
    const m=new T.MeshStandardMaterial({color:0x111111,emissive:c,emissiveIntensity:0,roughness:.3});
    const lens=mesh(new T.CylinderGeometry(.13,.13,.04,20),m,0,6.55-i*.45,.14,signal);lens.rotation.x=Math.PI/2;
    return m;
  });
  const indicator=[];
  for(let i=0;i<5;i++){const m=new T.MeshStandardMaterial({color:0x222222,emissive:0xfff1c4,emissiveIntensity:0});const l=mesh(new T.SphereGeometry(.045,10,8),m,.2+i*.15,7.07+i*.08,.14,signal);indicator.push(m)}

  // Overhead line masts with cantilevers; contact wires follow both routes.
  const wireMat=new T.MeshStandardMaterial({color:0x3a3533,roughness:.6,metalness:.4});
  for(let s=-80;s<=220;s+=45){
    box(galv,-2.9,4.2,-s,.24,8.4,.24);
    mesh(new T.CylinderGeometry(.03,.03,3.1,8),galv,-1.4,6.3,-s).rotation.z=Math.PI/2;
    if(s>30){box(galv,D+2.9,4.2,-s,.24,8.4,.24);mesh(new T.CylinderGeometry(.03,.03,3.1,8),galv,D+1.4,6.3,-s).rotation.z=Math.PI/2}
  }
  const wire=(fx,y)=>{const pts=[];for(let s=-90;s<=230;s+=4)pts.push(new T.Vector3(fx(s),y,-s));mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),320,.007,5),wireMat).castShadow=false};
  wire(()=>0,5.6);wire(()=>0,6.7);wire(s=>offset(s),5.6);wire(s=>offset(s),6.7);

  // Trees and low buildings in haze.
  const leaf=finish('stone',0x58783a,0,.004),leafDark=finish('stone',0x3f5e2c,0,.004),tree=new T.IcosahedronGeometry(1,2);
  const tp=tree.attributes.position;
  for(let i=0;i<tp.count;i++){const q=new T.Vector3().fromBufferAttribute(tp,i);q.multiplyScalar(1+Math.sin(q.x*57+q.y*43+q.z*67)*.15);tp.setXYZ(i,q.x,q.y,q.z)}
  tree.computeVertexNormals();
  const trunk=finish('oxide',0x5a4636,0,.002);
  // Trees: a forked trunk, smooth noisy canopy lumps, and alpha leaf cards scattered over the crown so
  // the silhouette breaks into foliage instead of reading as low-poly balls.
  let lump=new T.IcosahedronGeometry(1,3);lump.deleteAttribute('normal');lump.deleteAttribute('uv');lump=mergeVertices(lump);
  const lp=lump.attributes.position;
  for(let i=0;i<lp.count;i++){const q=new T.Vector3().fromBufferAttribute(lp,i);q.multiplyScalar(1+Math.sin(q.x*7.1+q.y*5.3)*.07+Math.sin(q.y*13+q.z*11)*.05+Math.sin(q.z*23+q.x*19)*.03);lp.setXYZ(i,q.x,q.y,q.z)}
  lump.computeVertexNormals();
  const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=128;
  const lc=leafCanvas.getContext('2d');
  for(let k=0;k<70;k++){
    const a=rand()*6.28,r=rand()*52,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;
    lc.fillStyle=['#4d6e30','#5f8238','#3e5c27','#728f44','#55783a'][k%5];
    lc.beginPath();lc.ellipse(x,y,9+rand()*6,4+rand()*3,rand()*3.14,0,6.28);lc.fill();
  }
  const leafTex=new T.CanvasTexture(leafCanvas);leafTex.colorSpace=T.SRGBColorSpace;
  const cardMat=new T.MeshStandardMaterial({map:leafTex,alphaTest:.45,side:T.DoubleSide,roughness:.9});
  const cards=[];
  const leafMats=[finish('stone',0x4f7034,0,.003),finish('stone',0x3f5e2c,0,.003),finish('stone',0x62833f,0,.003)];
  for(let i=0;i<110;i++){
    const side=i%2?1:-1,x=side>0?D+10+rand()*32:-10-rand()*32,s=-60+rand()*260,h=4+rand()*6;
    mesh(new T.CylinderGeometry(.13,.24,h*.55,9),trunk,x,h*.27,-s);
    for(let b=0;b<3;b++){
      const a=b*2.1+rand(),br=mesh(new T.CylinderGeometry(.05,.11,h*.35,7),trunk,x+Math.cos(a)*h*.07,h*.62,-s+Math.sin(a)*h*.07);
      br.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);
    }
    const crown=2+h*.32;
    for(let k=0;k<12;k++){
      const a=rand()*6.28,r=rand()*crown*.55,y=h*.64+rand()*h*.4,sc=crown*(.28+rand()*.25);
      const cx=x+Math.cos(a)*r,cz=-s+Math.sin(a)*r;
      const c=mesh(lump,leafMats[(i+k)%3],cx,y,cz);c.scale.set(sc,sc*.8,sc);c.castShadow=false;
      for(let n=0;n<6;n++){
        const u=rand()*6.28,v=rand()*2-1,rr=Math.sqrt(1-v*v);
        cards.push([cx+Math.cos(u)*rr*sc*1.02,y+v*sc*.82,cz+Math.sin(u)*rr*sc*1.02,rand()*6.28,rand()*6.28,sc*(.55+rand()*.3)]);
      }
    }
  }
  const cardIM=new T.InstancedMesh(new T.PlaneGeometry(1,1),cardMat,cards.length),co=new T.Object3D();
  cards.forEach(([x,y,z,a,b,sc],i)=>{co.position.set(x,y,z);co.rotation.set(a,b,0);co.scale.setScalar(sc);co.updateMatrix();cardIM.setMatrixAt(i,co.matrix)});
  cardIM.receiveShadow=true;group.add(cardIM);
  const wall=[0xe1c8a0,0xcfa888,0xc7d2c8,0xe2d7be,0xd9b9a0].map(paint);
  for(let i=0;i<70;i++){
    const side=i%2?1:-1,x=side>0?D+24+rand()*40:-22-rand()*40,s=i<30?-30-rand()*150:40+rand()*240,h=4+rand()*10,w=6+rand()*8;
    const b=box(wall[i%wall.length],x,h/2,-s,w,h,5+rand()*6);
    // window rows and a parapet so blocks read as buildings through the haze
    const floors=Math.floor(h/3);
    for(let f=0;f<floors;f++)for(let k=0;k<Math.floor(w/2.2);k++){
      const wx=-w/2+1.1+k*2.2;
      box(dark,x+wx,1.6+f*3,-s+(side>0?-1:1)*0,.9,1.1,b.geometry.parameters.depth+.04);
    }
    box(wall[(i+2)%wall.length],x,h+.25,-s,w+.2,.5,b.geometry.parameters.depth+.2);
  }
  return {group,signal:{aspects,indicator},lamp};
}
