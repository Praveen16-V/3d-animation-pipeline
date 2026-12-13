import * as THREE from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export function finishScene(renderer,scene,sun){
  const room=new RoomEnvironment(), pm=new THREE.PMREMGenerator(renderer);
  scene.environment=pm.fromScene(room,.035).texture;
  scene.environmentIntensity=.64;
  room.dispose();pm.dispose();
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  sun.target.position.set(4,0,4);
  scene.add(sun.target);
  Object.assign(sun.shadow.camera,{left:-13,right:13,bottom:-13,top:13,near:.5,far:65});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias=.014;
  sun.shadow.bias=-.00014;
  const grain=new Uint8Array(512*512);
  let seed=791;
  for(let i=0;i<grain.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    grain[i]=seed>>>24;
  }
  const tex=new THREE.DataTexture(grain,512,512,THREE.RedFormat);
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  tex.generateMipmaps=true;
  tex.minFilter=THREE.LinearMipmapLinearFilter;
  tex.magFilter=THREE.LinearFilter;
  tex.needsUpdate=true;
  const materials=new Set();
  scene.traverse(o=>{
    if(o.isHemisphereLight)o.intensity=1.32;
    if(!o.isMesh||!o.material.isMeshStandardMaterial)return;
    const geo=o.geometry,m=o.material;
    const {width:w,height:h,depth:d}=geo.parameters||{};
    o.receiveShadow=true;
    o.castShadow=!(w>25||m.opacity<.4);
    if(geo.type==='BoxGeometry'&&w<10&&Math.min(w,h,d)>.028){
      o.geometry=new RoundedBoxGeometry(w,h,d,2,Math.min(.048,.14*Math.min(w,h,d)));
    }
    if(materials.has(m))return;
    materials.add(m);
    m.onBeforeCompile=shader=>{
      shader.uniforms.grit={value:tex};
      shader.vertexShader='varying vec3 localPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPos=position;');
      shader.fragmentShader='uniform sampler2D grit; varying vec3 localPos;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=localPos.xz+vec2(.55,.85)*localPos.y;
        float fine=texture2D(grit,p*.205).r-.5;
        float wide=texture2D(grit,p*.014).r-.5;
        diffuseColor.rgb*=1.+(fine*.65+wide*.12)*pow(roughness,2.);
      `);
    };
  });
}
