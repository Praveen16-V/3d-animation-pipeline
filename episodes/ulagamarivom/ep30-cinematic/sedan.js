import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeWheel} from './wheel.js';

// Four-door crash-test sedan. Axes: front +X, ground Y=0, width along Z.
// Front bumper is at X=0; every other part remains behind that plane.
export function makeSedan() {
  const group=new THREE.Group();
  const paint=new THREE.MeshPhysicalMaterial({color:0xe9edea,roughness:.5,metalness:.18,clearcoat:.08,clearcoatRoughness:.18,side:THREE.DoubleSide});
  const roofPaint=paint.clone(); const glass=new THREE.MeshPhysicalMaterial({color:0x344e5c,roughness:.12,metalness:.08,transparent:true,opacity:.67,side:THREE.DoubleSide,depthWrite:false});
  const chrome=new THREE.MeshStandardMaterial({color:0xb9c6cb,metalness:.8,roughness:.25});
  const rubber=new THREE.MeshStandardMaterial({color:0x11191c,roughness:.92});
  const dark=new THREE.MeshStandardMaterial({color:0x1b2429,roughness:.72});
  const steel=new THREE.MeshStandardMaterial({color:0x67777e,metalness:.75,roughness:.42});
  const engineMetal=new THREE.MeshStandardMaterial({color:0x626d6e,metalness:.7,roughness:.48});
  const seatMat=new THREE.MeshStandardMaterial({color:0x373c3d,roughness:.88});
  const dummyMat=new THREE.MeshStandardMaterial({color:0xe1aa39,roughness:.5});
  const lampMat=new THREE.MeshPhysicalMaterial({color:0xeaf6ff,roughness:.12,metalness:.22,clearcoat:1});
  const redLamp=new THREE.MeshPhysicalMaterial({color:0xa4131d,roughness:.18,metalness:.12,clearcoat:1});
  const shellMats=[paint,roofPaint,glass];
  const reveal={value:0};
  for(const m of shellMats)m.onBeforeCompile=shader=>{
    shader.uniforms.reveal=reveal;
    shader.fragmentShader='uniform float reveal;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float fresnel=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.3);
      outgoingLight+=vec3(.13,.93,1.)*(.035+fresnel*1.65)*reveal;
      diffuseColor.a=min(1.,diffuseColor.a+reveal*fresnel*.38);
      #include <opaque_fragment>`);
  };
  const mesh=(geometry,material,parent=group)=>{const o=new THREE.Mesh(geometry,material);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
  const box=(w,h,d,m,x,y,z,parent=group)=>{const o=mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(.042,.33*Math.min(w,h,d))),m,parent);o.position.set(x,y,z);return o;};
  const cylinder=(r,h,m,x,y,z,axis='y')=>{const o=mesh(new THREE.CylinderGeometry(r,r,h,24),m);o.position.set(x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;};
  // Pressed side stamping with real wheel openings cut into the silhouette.
  function sideShape(){const s=new THREE.Shape();s.moveTo(-4.54,.34);s.lineTo(-4.54,.71);s.quadraticCurveTo(-4.48,.98,-4.25,1.02);s.lineTo(-3.54,1.05);s.lineTo(-1.24,1.04);s.quadraticCurveTo(-.52,1.01,-.15,.82);s.lineTo(-.05,.55);s.lineTo(-.05,.34);s.lineTo(-.63,.34);s.absarc(-1.04,.34,.43,0,Math.PI,false);s.lineTo(-3.21,.34);s.absarc(-3.64,.34,.43,0,Math.PI,false);s.lineTo(-4.54,.34);return s;}
  for(const sign of [-1,1]){const geo=new THREE.ExtrudeGeometry(sideShape(),{depth:.045,bevelEnabled:true,bevelSize:.012,bevelThickness:.012,bevelSegments:2,curveSegments:24});const side=mesh(geo,paint);side.position.z=sign*.87-(sign<0?.045:0);}
  // Swept surfaces across the bonnet and rear deck; dished shoulders catch light.
  function surface(stations,material){const v=[],ind=[];for(const [x,y,width] of stations)for(let i=0;i<=12;i++){const q=i/6-1;v.push(x,y+.065*(1-q*q),q*width);}for(let j=0;j<stations.length-1;j++)for(let i=0;i<12;i++){const n=j*13+i;ind.push(n,n+13,n+1,n+1,n+13,n+14);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setIndex(ind);g.computeVertexNormals();return mesh(g,material);}
  surface([[-1.9,1.04,.78],[-1.55,1.02,.87],[-.8,1.0,.88],[-.22,.85,.84],[-.07,.69,.8]],paint);
  surface([[-4.5,.81,.78],[-4.3,.99,.86],[-3.65,1.04,.87],[-3.33,1.05,.77]],paint);
  // Roof is curved across the car and tapered into the glazing.
  surface([[-3.39,1.34,.65],[-3.16,1.49,.68],[-2.8,1.53,.69],[-2.2,1.52,.69],[-1.93,1.42,.66]],roofPaint);
  // Glazing uses actual quadrilateral planes with substantial framing.
  function quad(points,material){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return mesh(g,material);}

  quad([[-3.38,1.34,.65],[-3.38,1.34,-.65],[-3.78,1.04,-.83],[-3.78,1.04,.83]],glass);
  for(const side of [-1,1]){
    const z=side*.75;
    quad([[-3.76,1.05,side*.85],[-3.14,1.48,side*.69],[-2.69,1.51,side*.69],[-2.69,1.05,side*.86]],glass);
    quad([[-2.64,1.06,side*.86],[-2.64,1.51,side*.69],[-1.94,1.4,side*.68],[-1.41,1.05,side*.86]],glass);
    // Black gasket/B-pillar, bright sill, and small functional details.
    box(.07,.4,.035,dark,-2.66,1.26,side*.77);box(2.05,.035,.035,chrome,-2.52,1.05,side*.873);
    box(.26,.035,.025,chrome,-2.36,.89,side*.929);box(.24,.035,.025,chrome,-3.24,.89,side*.929);
    box(.37,.035,.06,dark,-2.36,.38,side*.9);box(2.08,.035,.05,dark,-2.67,.39,side*.895);
    const mirror=box(.25,.15,.19,dark,-1.75,1.08,side*.97);mirror.rotation.z=-.2;
    // Subtle door shut lines follow panel curvature.
    for(const x of [-2.68,-1.57])box(.006,.64,.012,dark,x,.72,side*.927);
  }
  
  function trim(points,m,r){
    const curve=new THREE.CatmullRomCurve3(points.map(a=>new THREE.Vector3(...a)));
    mesh(new THREE.TubeGeometry(curve,36,r,8,false),m);
  }
  for(const q of [-1,1]){
    trim([[-3.82,1.04,q*.82],[-3.19,1.49,q*.68],[-2.5,1.54,q*.68],[-1.94,1.42,q*.66],[-1.39,1.035,q*.83]],roofPaint,.037);
    trim([[-4.4,.98,q*.9],[-3.45,1.055,q*.91],[-1.44,1.065,q*.9],[-.31,.905,q*.865]],paint,.023);
    trim([[-.18,.84,q*.61],[-.72,.987,q*.64],[-1.44,1.047,q*.64]],chrome,.006);
    for(const x of [-1.04,-3.64])trim(Array.from({length:19},(_,i)=>[x+.427*Math.cos(i*Math.PI/18),.34+.427*Math.sin(i*Math.PI/18),q*.918]),roofPaint,.016);
  }
  surface([[-1.94,1.42,.66],[-1.4,1.035,.83]],glass);
  const bumper=paint.clone();bumper.color.set(0xe5e3db);
  box(.12,.36,1.72,bumper,-.133,.57,0);
  box(.035,.222,.85,dark,-.058,.704,0);
  for(let i=-9;i<=9;i++)box(.01,.20,.012,chrome,-.036,.704,.041*i);
  for(let i=0;i<19;i++)box(.01,.012,1.02,steel,-.165,.39+i*.024,0);
  // Bumpers and front fascia: broad lower grille with narrow separate bars.
  box(.14,.20,1.68,bumper,-.08,.45,0);box(.045,.19,1.31,dark,-.01,.45,0);
  for(let i=0;i<5;i++)box(.02,.018,1.25,chrome,-.014,.38+i*.033,0);
  box(.035,.09,.36,chrome,-.005,.62,0);box(.05,.06,.32,whitePlate(),-.004,.41,0);
  function whitePlate(){return new THREE.MeshStandardMaterial({color:0xf2ede0,roughness:.5});}
  for(const s of [-1,1]){
    const housing=box(.08,.16,.39,dark,-.105,.77,s*.62);housing.rotation.x=s*.12;
    const lamp=box(.032,.11,.34,steel,-.057,.79,s*.62);lamp.rotation.x=s*.12;
    for (let j of [.52,.69]){cylinder(.049,.025,chrome,-.035,.798,s*j,"x");cylinder(.035,.028,dark,-.029,.798,s*j,"x");cylinder(.022,.03,lampMat,-.024,.798,s*j,"x");}
    box(.035,.014,.33,lampMat,-.035,.755,s*.62);box(.02,.012,.28,lampMat,-.031,.826,s*.62);
    box(.02,.015,.075,new THREE.MeshStandardMaterial({color:0xe49337,roughness:.3,metalness:.15}),-.029,.772,s*.79);
    box(.07,.10,.30,redLamp,-4.51,.77,s*.66);
    box(.1,.07,.19,lampMat,-.08,.32,s*.66);
  }
  box(.11,.2,1.65,dark,-4.53,.43,0);
  // Solid internals stay legible throughout the transparent-shell reveal.
  box(4.05,.10,1.32,steel,-2.27,.34,0);
  for(const z of [-.64,.64])box(3.55,.12,.10,steel,-2.32,.44,z);
  box(.58,.47,.77,engineMetal,-.86,.65,0);box(.35,.15,.62,dark,-.89,.865,0);
  for(let i=0;i<5;i++)box(.04,.035,.55,chrome,-1.13+i*.13, .95,0);
  box(.07,.47,1.06,steel,-.24,.615,0);for(let i=0;i<10;i++)box(.018,.37,.025,dark,-.19,.606,-.45+i*.1);
  for(const z of [-.4,.4]){box(.52,.16,.48,seatMat,-2.66,.57,z);const back=box(.15,.68,.48,seatMat,-2.94,.88,z);back.rotation.z=-.12;box(.16,.19,.23,seatMat,-3.02,1.32,z);
    for(const dz of [-.16,.16]){box(.34,.008,.01,dark,-2.64,.655,z+dz);box(.012,.41,.012,dark,-2.85,.91,z+dz);}}
  box(.28,.20,1.27,dark,-1.79,1.03,0);
  const steering=new THREE.Mesh(new THREE.TorusGeometry(.16,.022,10,32),dark);steering.position.set(-1.96,1.02,.39);steering.rotation.y=Math.PI/2;group.add(steering);
  cylinder(.052,.05,dark,-1.96,1.02,.39,'x');box(.014,.025,.25,steel,-1.99,1.02,.39);box(.014,.14,.025,steel,-1.99,1.05,.39);
  // Dashboard vents, centre display and centre console remain visible in X-ray.
  box(.018,.095,.24,steel,-1.94,1.065,-.06);box(.02,.075,.20,dark,-1.957,1.065,-.06);
  for(const z of [-.51,-.28,.55]){box(.025,.055,.16,steel,-1.945,1.065,z);for(let i=0;i<3;i++)box(.03,.008,.14,dark,-1.963,1.047+i*.017,z);}
  box(.55,.12,.18,dark,-2.38,.58,0);box(.08,.13,.05,steel,-2.23,.69,0);
  // Driver dummy is deliberately opaque as a scale cue in the cutaway.
  const torso=mesh(new THREE.CapsuleGeometry(.157,.21,8,20),dummyMat);torso.position.set(-2.63,.98,.4);torso.rotation.z=-.13;
  const head=mesh(new THREE.SphereGeometry(.15,20,14),dummyMat);head.position.set(-2.55,1.30,.4);
  for(const z of [.28,.52]){const leg=box(.46,.12,.1,dummyMat,-2.36,.70,z);leg.rotation.z=.1;trim([[-2.59,1.09,z],[-2.36,.96,z],[-2.00,1.06,z]],dummyMat,.048);mesh(new THREE.SphereGeometry(.061,16,12),dummyMat).position.set(-2.01,1.06,z);}
  // Crash-test registration marks on the head.
  const mark=mesh(new THREE.CircleGeometry(.069,32),dark);mark.position.set(-2.55,1.30,.550);
  const markGold=new THREE.MeshStandardMaterial({color:0xf2d65b,roughness:.55});
  for(let i=0;i<4;i++){const g=new THREE.CircleGeometry(.058,16,i*Math.PI/2,Math.PI/2);const quarter=mesh(g,i%2===0?markGold:dark);quarter.position.set(-2.55,1.30,.552);}
  for(const z of [.28,.52]){cylinder(.07,.018,steel,-2.50,.98,z,'z');cylinder(.052,.02,dark,-2.50,.98,z,'z');}
  // Diagonal restraint is anchored to the body side and visible over the dummy.
  trim([[-2.92,1.28,.57],[-2.70,1.15,.568],[-2.44,.87,.565]],dark,.018);
  // Separate the outer fascia from the radiator, chassis and wheel assemblies.
  const skins=new Set(shellMats);
  const ghosts=[];
  for(const part of group.children.slice()){
    if(!part.isMesh)continue;
    const o=part.position;
    if(o.x>-.18 && o.y>.24 && !skins.has(part.material)){
      const m=part.material=part.material.clone();m.transparent=true;
      ghosts.push([part,m]);
    }
    if(skins.has(part.material)&&part.geometry.type!=='TubeGeometry'){
      const contour=new THREE.LineSegments(new THREE.EdgesGeometry(part.geometry,32),
        new THREE.LineBasicMaterial({color:0x95faff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
      contour.renderOrder=4;part.add(contour);
    }
  }
  const internal=[];
  for(const part of group.children){
    const q=part.position;
    if(part.isMesh&&q.x<-.14&&q.x>-1.42&&q.y>.35&&q.y<1.08&&Math.abs(q.z)<.58){
      const m=part.material=part.material.clone();m.transparent=true;internal.push(m);
    }
  }
  const wheels=[];
  for(const x of [-3.64,-1.04])for(const sign of [-1,1]){const result=makeWheel();const wheel=result?.group||result;wheel.position.set(x,.34,sign*.80);if(sign<0)wheel.rotation.y=Math.PI;group.add(wheel);wheels.push({wheel,sign});}
  function pose(distance=0,xray=0,section=0){for(const m of internal){m.opacity=1-.925*section;m.depthWrite=section<.1;}reveal.value=xray;
  for(const [part,m] of ghosts){m.opacity=1-xray*.9;m.depthWrite=xray<.1;part.castShadow=xray<.15;}
  for(const part of group.children)if(skins.has(part.material)){
    part.castShadow=xray<.15;
    for(const outline of part.children)outline.material.opacity=.52*xray;
  }group.position.x=distance;const amount=THREE.MathUtils.clamp(xray,0,1);for(const m of shellMats){m.transparent=amount>0||m===glass;m.opacity=m===glass?THREE.MathUtils.lerp(.67,.10,amount):THREE.MathUtils.lerp(1,.074,amount);m.depthWrite=amount<.01;m.color.set(m===glass?0x344e5c:amount>.01?0x79d8ed:0xe9edea);}for(const {wheel,sign} of wheels)wheel.rotation.z=-sign*distance/.34;}
  pose(0,0);return {group,pose};
}
