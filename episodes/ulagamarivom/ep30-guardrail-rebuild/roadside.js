import * as THREE from 'three';

// Self-contained, deterministic daylight test-track setting. Units are metres;
// there are deliberately no rail posts, lamps or directional lights here.
export function makeRoadside() {
  const group = new THREE.Group();
  let state = 106419; const rand = () => ((state = (1664525 * state + 1013904223) >>> 0) / 4294967296);
  const between = (a,b) => a + (b-a)*rand();
  function texture(kind) {
    const c=document.createElement('canvas'); c.width=c.height=512;
    const ctx=c.getContext('2d');
    const base={asphalt:'#38444d',grass:'#3b521f',gravel:'#746e62'}[kind];
    ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
    const count=kind==='asphalt'?26000:kind==='grass'?21000:19000;
    for(let i=0;i<count;i++){
      let x=rand()*512,y=rand()*512;
      const light=rand(), a=kind==='asphalt'?.11:kind==='grass'?.10:.15;
      ctx.fillStyle=light<.5?`rgba(24,27,23,${a})`:`rgba(236,228,202,${a})`;
      const w=kind==='gravel'?between(.8,3):between(.5,1.7),h=kind==='grass'?between(.8,3):between(.5,1.7);
      ctx.fillRect(x,y,w,h);
    }
    const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
  }
  function surface(w,d,y,z,material){
    const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),material);m.rotation.x=-Math.PI/2;m.position.set(0,y,z);m.receiveShadow=true;group.add(m);return m;
  }
  const asphalt=texture('asphalt');asphalt.repeat.set(26,3.2);
  const grass=texture('grass');grass.repeat.set(20,16);
  const gravel=texture('gravel');gravel.repeat.set(28,1.2);
  surface(160,110,-.035,0,new THREE.MeshStandardMaterial({map:grass,roughness:1}));
  surface(160,12,.002,-4.8,new THREE.MeshStandardMaterial({map:asphalt,color:0xc7d6dd,roughness:.96}));
  surface(160,.95,.006,1.67,new THREE.MeshStandardMaterial({map:gravel,roughness:1}));
  // Inward paint seams and broken lane marks. Their quiet wear does not compete
  // with the terminal or the strip.
  const paint=new THREE.MeshStandardMaterial({color:0xd9d8c7,roughness:.98});
  surface(160,.12,.012,-1.3,paint);
  for(let x=-75;x<75;x+=7){let dash=new THREE.Mesh(new THREE.PlaneGeometry(3,.12),paint);dash.rotation.x=-Math.PI/2;dash.position.set(x,.013,-4.9);dash.receiveShadow=true;group.add(dash)}
  // Shoulder survey ticks stay fixed as the test car slows.
  const ochre=new THREE.MeshStandardMaterial({color:0xf4b534,roughness:.87});
  for(let i=-4;i<=15;i++){
    const stripe=new THREE.Mesh(new THREE.PlaneGeometry(.056,i%2?.22:.42),ochre);
    stripe.rotation.x=-Math.PI/2;stripe.position.set(i,.011,1.04);stripe.receiveShadow=true;group.add(stripe);
  }
  const seamMat=new THREE.MeshStandardMaterial({color:0x383e3d,roughness:1});
  for(let x=-48;x<55;x+=13){const seam=new THREE.Mesh(new THREE.PlaneGeometry(.018,9.8),seamMat);seam.rotation.x=-Math.PI/2;seam.position.set(x,.014,-3.75);group.add(seam)}
  // Individual aggregate is deliberately sparse, concentrated by the broken
  // shoulder. Instancing keeps the stills and the 30-fps review inexpensive.
  const pebbleGeo=new THREE.DodecahedronGeometry(1,0),pebbleMat=new THREE.MeshStandardMaterial({color:0x8e897b,roughness:1});
  const pebbles=new THREE.InstancedMesh(pebbleGeo,pebbleMat,1150), transform=new THREE.Object3D(), col=new THREE.Color();
  for(let i=0;i<pebbles.count;i++){
    const z=between(1.28,2.25),s=between(.008,.035);transform.position.set(between(-28,32),.012,z);transform.rotation.set(rand()*3,rand()*3,rand()*3);transform.scale.set(s*1.5,s*.38,s);transform.updateMatrix();pebbles.setMatrixAt(i,transform.matrix);col.setHSL(.10,between(.05,.14),between(.35,.61));pebbles.setColorAt(i,col);
  }pebbles.receiveShadow=true;group.add(pebbles);
  // Small patches of upright grass vary height and colour instead of a single
  // repeated flat colour; they are behind the shoulder, never over the car.
  const bladeGeo=new THREE.BufferGeometry();bladeGeo.setAttribute("position",new THREE.Float32BufferAttribute([-.006,0,0,.007,0,0,.034,.115,.017],3));bladeGeo.computeVertexNormals();
  const bladeMat=new THREE.MeshStandardMaterial({color:0x82905e,roughness:1,side:THREE.DoubleSide});
  const blades=new THREE.InstancedMesh(bladeGeo,bladeMat,68000);
  for(let i=0;i<blades.count;i++){
    let z=between(2.15,5.3),x=between(-9,17),s=between(.24,.84);transform.position.set(x,0,z);transform.rotation.set(between(-.12,.12),rand()*Math.PI,between(-.62,.62));transform.scale.set(s,s*between(.55,1.25),1);transform.updateMatrix();blades.setMatrixAt(i,transform.matrix);col.setHSL(between(.19,.26),between(.18,.32),between(.24,.42));blades.setColorAt(i,col);
  }group.add(blades);
  // Distant tree line, softened by scene fog; branches remain well outside the
  // car, rail and ribbon paths. Shared instance geometry reduces draw calls.
  // Backlit crown atlas. Branches and leaf sprays break up the skyline.
  for(let variant=0;variant<4;variant++){
    const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');
    g.lineCap='round';
    function branch(x,y,angle,len,n){
      let xx=x+Math.cos(angle)*len, yy=y+Math.sin(angle)*len;
      g.lineWidth=n*n*.46;g.strokeStyle='#382f25';g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.stroke();
      if(n>0){
        for(let j=-1;j<=1;j++)branch(xx,yy,angle+j*between(.38,.86)+between(-.21,.21),len*between(.59,.78),n-1);
      }else{
        for(let j=0;j<48;j++){
          let dx=between(-20,20),dy=between(-17,16);
          g.fillStyle='hsl('+between(76,120)+', '+between(32,56)+'%, '+(between(10,23)-dy*.55)+'%)';
          g.beginPath();g.ellipse(xx+dx,yy+dy,between(2,6),between(2,6),rand(),0,6.29);g.fill()
        }
      }
    }
    branch(256,512,-1.57,129,6);
    const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
    const leaf=new THREE.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.12,side:THREE.DoubleSide});
    for(let i=0;i<32;i++){
      let a=rand()*Math.PI*2,r=between(20,42),height=between(5,12);
      const tree=new THREE.Mesh(new THREE.PlaneGeometry(height,height),leaf);
      tree.position.set(Math.cos(a)*r,height*.5-.2,Math.sin(a)*r);tree.rotation.y=Math.PI*.5-a;group.add(tree);
    }
  }
  // Inside-out dome with a broad daylight gradient and soft procedural clouds.
  const sky=new THREE.Mesh(new THREE.SphereGeometry(180,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 vP;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
  void main(){vec3 d=normalize(vP);float h=clamp(d.y,0.,1.);vec3 color=mix(vec3(.78,.84,.85),vec3(.36,.61,.80),smoothstep(.0,.75,h));vec2 uv=d.xz/(max(.12,d.y)+.25)*1.7;float n=noise(uv)+.5*noise(uv*2.1)+.25*noise(uv*4.2);float cloud=smoothstep(.9,1.32,n)*smoothstep(.06,.28,h)*.4;color=mix(color,vec3(.96,.96,.93),cloud);gl_FragColor=vec4(color,1.);}` }));sky.renderOrder=-100;group.add(sky);
  return group;
}
