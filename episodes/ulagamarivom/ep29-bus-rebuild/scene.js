import {finishScene} from '/engine/ulag-light.js';
import * as THREE from 'three';

// A slow, constant-radius left turn. The rear axle follows the inner circle;
// the front axle follows the tangent, so the longer front path is real geometry.
export function createScene(renderer) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xa7c9d3);
  scene.fog = new THREE.Fog(0xa7c9d3, 45, 110);
  const camera = new THREE.PerspectiveCamera(37, 9 / 16, 0.1, 180);
  const hemi = new THREE.HemisphereLight(0xd5eaf3, 0x7c6952, 2.0); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe3b7, 3.2); sun.position.set(-16, 24, 8); scene.add(sun);
  const mat = (color, roughness = .7, metalness = 0) => new THREE.MeshStandardMaterial({color, roughness, metalness});
  const road = mat(0x454c4d), pavement = mat(0x99968b), curbmat = mat(0xc9c1aa), yellow = mat(0xf2c53c), red = mat(0x9f3025), cream = mat(0xe7d8ad), dark = mat(0x202b2c), glass = new THREE.MeshPhysicalMaterial({color:0x263c3e,roughness:.16,metalness:.08,transparent:true,opacity:.76}), tire = mat(0x1a1c1b,.96), hub = mat(0x969995,.45,.55), chrome=mat(0xc7c5b8,.35,.65), lamp=mat(0xffe8a3,.28), white=mat(0xe8e6d9);
  const box=(parent,w,h,d,m,x=0,y=0,z=0)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;};
  const cylinder=(parent,r,h,m,x,y,z,segments=48)=>{const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),m);o.position.set(x,y,z);parent.add(o);return o;};
  // A fine, deterministic asphalt map gives real roughness without glitter.
  const grit=document.createElement('canvas');grit.width=256;grit.height=256;const gc=grit.getContext('2d');gc.fillStyle='#555a58';gc.fillRect(0,0,256,256);let seed=74621;for(let i=0;i<18000;i++){seed=(seed*1664525+1013904223)>>>0;const x=seed%256;seed=(seed*1664525+1013904223)>>>0;const y=seed%256;const v=65+(seed%55);gc.fillStyle=`rgba(${v},${v},${v},.28)`;gc.fillRect(x,y,1,1);}const gritTex=new THREE.CanvasTexture(grit);gritTex.wrapS=gritTex.wrapT=THREE.RepeatWrapping;gritTex.repeat.set(100,100);gritTex.colorSpace=THREE.SRGBColorSpace;road.map=gritTex;road.color.set(0xc4c4c4);
  const ground=box(scene,150,.12,150,road,0,-.1,0);
  // The raised kerb begins part-way through the turn: the rear tyre is
  // initially on the road and reaches the yellow corner during the replay.
  const start=.54,end=1.7;
  function sector(radius,height,material){const s=new THREE.Shape();s.moveTo(0,0);for(let i=0;i<=96;i++){const a=start+(end-start)*i/96;s.lineTo(radius*Math.cos(a),-radius*Math.sin(a));}s.lineTo(0,0);const g=new THREE.ExtrudeGeometry(s,{depth:height,bevelEnabled:false});g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,material);scene.add(m);return m;}
  sector(6.39,.15,curbmat);const top=sector(6.23,.008,pavement);top.position.y=.15;
  const linePoints=[];for(let i=0;i<=96;i++){const a=start+(end-start)*i/96;linePoints.push(new THREE.Vector3(6.28*Math.cos(a),.16,6.28*Math.sin(a)));}scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePoints),new THREE.LineBasicMaterial({color:0xffcc30})));
  // Roadside detail is deliberately quiet around the action.
  const buildingMats=[mat(0xe1c8a0),mat(0xcfa888),mat(0xc7d2c8),mat(0xe2d7be)];
  for(let i=0;i<11;i++) {const a=i*Math.PI*2/11+.08, r=28+(i%3)*3, h=5+(i%4)*2.4; const b=box(scene,6,h,5,buildingMats[i%4],Math.cos(a)*r,h/2,Math.sin(a)*r);b.rotation.y=-a;for(let k=-1;k<=1;k++)for(let j=0;j<Math.floor(h/2.3);j++){const win=box(b,.8,1.1,.08,dark,k*1.7,-h/2+1.5+j*2.2,2.54);}}
  const bus=new THREE.Group();scene.add(bus);
  // Soft grounded contact patch; independent from vehicle height and body.
  const sh=document.createElement('canvas');sh.width=128;sh.height=128;const sc=sh.getContext('2d');const grad=sc.createRadialGradient(64,64,5,64,64,62);grad.addColorStop(0,'rgba(15,18,15,.52)');grad.addColorStop(.55,'rgba(15,18,15,.22)');grad.addColorStop(1,'rgba(15,18,15,0)');sc.fillStyle=grad;sc.fillRect(0,0,128,128);const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4.6,10.3),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sh),transparent:true,depthWrite:false,opacity:.72}));shadow.rotation.x=-Math.PI/2;shadow.position.set(0,.017,2.5);bus.add(shadow);
  const body=new THREE.Group();bus.add(body);
  box(body,2.42,.45,8.05,dark,0,.76,2.45);
  box(body,2.43,1.38,8.05,red,0,1.49,2.45);
  box(body,2.44,.20,8.08,cream,0,2.16,2.45);
  box(body,2.42,1.12,8.05,cream,0,2.82,2.45);
  box(body,2.46,.19,8.12,red,0,3.45,2.45);
  box(body,2.45,.08,8.12,red,0,3.58,2.45);
  for(const z of [.55,3.25]){box(body,1.16,.055,1.0,dark,0,3.65,z);box(body,1.04,.035,.87,cream,0,3.69,z);}
  for(let i=0;i<8;i++)box(body,.82,.04,.045,dark,0,3.69,4.65+i*.12);
  for(const x of [-1.08,1.08])box(body,.05,.045,7.7,chrome,x,3.66,2.45);
  // Side windows, dividers, stripe and visible door.
  for(const side of [-1,1]) {
    for(let i=0;i<7;i++) {const z=-.82+i*1.08;box(body,.035,.82,.91,glass,side*1.226,2.83,z);box(body,.04,.045,.91,chrome,side*1.25,2.83,z);}
    box(body,.03,.11,7.95,cream,side*1.232,1.18,2.46);
    for(const z of [-.62,4.58]){box(body,.07,.79,1.52,dark,side*1.24,.97,z);}
    if(side===-1){box(body,.055,2.1,.88,dark,-1.245,1.83,4.8);box(body,.065,1.05,.75,glass,-1.28,2.22,4.8);box(body,.07,.06,.75,chrome,-1.29,1.68,4.8);}
  }
  // Front face, windscreen, destination display and grille.
  box(body,2.18,.9,.04,glass,0,2.79,6.49);box(body,.08,.92,.07,cream,0,2.79,6.52);
  box(body,1.8,.31,.06,dark,0,3.33,6.51);
  box(body,1.8,.28,.08,dark,0,1.17,6.52);
  for(let i=0;i<5;i++)box(body,1.7,.025,.09,chrome,0,1.08+i*.05,6.57);
  for(const x of [-.91,.91]) {box(body,.27,.25,.1,lamp,x,1.46,6.56);box(body,.26,.18,.1,white,x,.91,6.56);box(body,.18,.1,.18,dark,x*1.38,2.98,6.25);box(body,.05,.05,.55,dark,x*1.25,2.95,6.02);}
  box(body,2.48,.14,.22,chrome,0,.76,6.58);
  // Window lettering is texture-rendered so no font assets are required.
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#e5c75b';ctx.font='bold 66px sans-serif';ctx.textAlign='center';ctx.fillText('M T C   •   CHENNAI',512,84);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(1.65,.22),new THREE.MeshBasicMaterial({map:texture,transparent:true}));sign.position.set(0,3.34,6.56);body.add(sign);
  const wheels=[];
  for(const z of [0,5.2]) for(const x of [-1.1,1.1]) {
    const pivot=new THREE.Group();pivot.position.set(x,.61,z);bus.add(pivot);
    const wheel=new THREE.Group();pivot.add(wheel);
    const rubber=new THREE.Mesh(new THREE.CylinderGeometry(.61,.61,.37,40),tire);rubber.rotation.z=Math.PI/2;wheel.add(rubber);
    const disk=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.39,32),hub);disk.rotation.z=Math.PI/2;wheel.add(disk);
    for(let k=0;k<8;k++){const a=k*Math.PI/4;const bolt=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),dark);bolt.position.set(x<0?-.21:.21,Math.cos(a)*.23,Math.sin(a)*.23);wheel.add(bolt);}
    wheels.push({pivot,wheel,z,x});
  }
  // Compact car used for the same-turn comparison (shorter wheelbase).
  const car=new THREE.Group();scene.add(car);box(car,1.75,.57,3.65,mat(0x617f84,.42,.2),0,.79,1.1);box(car,1.58,.58,1.9,glass,0,1.31,1.15);box(car,1.65,.12,2.0,mat(0x536e74,.55),0,1.65,1.15);
  for(const z of [0,2.4])for(const x of [-.85,.85]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.25,24),tire);w.rotation.z=Math.PI/2;w.position.set(x,.37,z);car.add(w);}
  for(const x of [-.6,.6])box(car,.28,.15,.05,lamp,x,.85,2.95);
  // X-ray: ghost the body and expose chassis/steering geometry in place.
  const works=new THREE.Group();bus.add(works); const axleMat=mat(0xc88b40,.38,.5), steel=mat(0x899798,.45,.55);
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(2.42,2.75,8.05)),new THREE.LineBasicMaterial({color:0x57cfdf,transparent:true,opacity:.65}));outline.position.set(0,2.2,2.45);works.add(outline);
  for(const z of [0,5.2]) box(works,2.1,.16,.18,steel,0,.61,z);
  for(const x of [-.69,.69]) box(works,.12,.16,6.1,steel,x,.8,2.6);
  box(works,1.85,.09,.1,axleMat,0,.7,5.04);box(works,.13,.11,2.6,axleMat,-.78,.77,3.9);
  works.visible=false;
  const trailGroup=new THREE.Group();scene.add(trailGroup);
  const line=(pts,color)=>{const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,.105,6,false);const obj=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color}));trailGroup.add(obj);};
  let trailRadius=null;
  function trails(R, upto=1.18) {
    if(trailRadius!==R){for(const o of trailGroup.children){o.geometry.dispose();o.material.dispose();}trailGroup.clear(); const L=car.visible?2.4:5.2;const front=[],rear=[];
    for(let i=0;i<=120;i++){const a=-1.18+2.36*i/120,c=Math.cos(a),s=Math.sin(a);rear.push(new THREE.Vector3((R-1.1)*c,.2,(R-1.1)*s));front.push(new THREE.Vector3((R-1.1)*c-L*s,.21,(R-1.1)*s+L*c));}
    line(front,0xffc63c);line(rear,0x31deec);trailRadius=R;}
    for(const o of trailGroup.children)o.geometry.setDrawRange(0,Math.floor(120*Math.min(1,(upto+1.18)/2.36))*6*6);
  }
  const target=new THREE.Vector3(), pos=new THREE.Vector3();
  const smooth=u=>u*u*(3-2*u);
  function pose(R,a) {bus.position.set(R*Math.cos(a),0,R*Math.sin(a));bus.rotation.y=-a;const lift=R<8?THREE.MathUtils.smoothstep(a,start-.04,start+.09)*.14:0;body.position.y=lift*.24;for(const w of wheels){w.pivot.rotation.y=w.z>0?-Math.atan(5.2/R):0;w.wheel.rotation.x=-(a*R)/.61;w.pivot.position.y=.61+(w.z===0&&w.x<0?lift:0);}}
  function draw(beat,u,t) {
    beat=Math.max(0,Math.min(7,beat|0));u=THREE.MathUtils.clamp(u,0,1);
    const R=beat>=6?9.4:7.2;
    let a=0.25+u*.62;
    if(beat===0)a=.35+u*.34;
    if(beat===1)a=.8-u*.58;
    if(beat===2||beat===4||beat===5)a=.1+u*.82;
    if(beat===3)a=.38+u*.24;
    if(beat===6)a=.15+u*.79;
    if(beat===7)a=.65+u*.66;
    if(beat===5)a=.10+(u%0.5)*1.64;
    pose(R,a);
    car.visible=beat===5&&u<.5; if(car.visible){const carR=8.5;const ca=.10+u*1.64;car.position.set(carR*Math.cos(ca),0,carR*Math.sin(ca));car.rotation.y=-ca;} bus.visible=!(beat===5&&u<.5);
    works.visible=beat===3;
    body.visible=beat!==3;
    trailGroup.visible=beat===2||beat===4||beat===5||beat===6;
    if(trailGroup.visible)trails(car.visible?8.75:R,a);
    const cx=bus.position.x,cz=bus.position.z;
    if(beat===1||beat===2||beat===4||beat===5||beat===6){const f=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));target.copy(car.visible?car.position:bus.position).addScaledVector(f,beat===4?-.4:1.3);target.y=.2;pos.copy(target).add(new THREE.Vector3(.02,beat===4?25+u*4:beat===2?32-5*u:32,.02));camera.up.copy(f).applyAxisAngle(new THREE.Vector3(0,1,0),.25*(u-.5));}
    else if(beat===3){const f=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));target.copy(bus.position).addScaledVector(f,2.3);target.y=1.2;pos.copy(target).add(new THREE.Vector3(12,13,12));}
    else if(beat===0){const side=new THREE.Vector3(Math.cos(a),0,Math.sin(a));const forward=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));const wheelTarget=bus.position.clone().addScaledVector(side,-1.1).addScaledVector(forward,u<.48?5.2:0);target.copy(wheelTarget).add(new THREE.Vector3(0,.8,0));pos.copy(target).addScaledVector(side,-9).addScaledVector(forward,5);pos.y=3.2;}
    else {const f=new THREE.Vector3(-Math.sin(a),0,Math.cos(a));target.copy(bus.position).addScaledVector(f,2.5);target.y=1.7;pos.copy(target).addScaledVector(f,14+3*u).add(new THREE.Vector3(-7*Math.cos(a),3+u*3,-7*Math.sin(a)));}
    if(!(beat===1||beat===2||beat===4||beat===5||beat===6))camera.up.set(0,1,0);camera.position.copy(pos);camera.lookAt(target);camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  // Curved lane divider and paving joints give the overhead view a stationary reference.
  for(let k=-16;k<19;k++){
    const angle=k*.18;
    const dash=box(scene,.12,.012,1.22,white,12.1*Math.cos(angle),.001,12.1*Math.sin(angle));
    dash.rotation.y=-angle;
  }
  for(let k=0;k<10;k++){
    const a=start+k*.116;
    const strip=box(scene,1.85,.009,.022,curbmat,5.28*Math.cos(a),.163,5.28*Math.sin(a));
    strip.rotation.y=-a;
  }
  renderer.domElement.style.transform='scaleX(-1)';
  ctx.clearRect(0,0,1024,128);ctx.translate(1024,0);ctx.scale(-1,1);
  ctx.fillText('M T C   •   CHENNAI',512,84);texture.needsUpdate=true;
  finishScene(renderer,scene,sun);
  return draw;
}
