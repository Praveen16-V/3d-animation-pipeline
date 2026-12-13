import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeSedan} from './sedan.js';
import {makeRoadside} from './roadside.js';
import {terminal} from './terminal.js';
export function makeStage(renderer){
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,9/16,.016,250);
scene.background=new T.Color(0x052134);
const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
scene.environment=pm.fromScene(room,.025).texture;room.dispose();pm.dispose();
const sun=new T.DirectionalLight(0xffca89,3.2);sun.position.set(4,9,-5);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.3,far:30});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(renderer.domElement.width===1080?3072:1536,renderer.domElement.width===1080?3072:1536);sun.shadow.normalBias=.002;sun.shadow.bias=-.00008;
const hemi=new T.HemisphereLight(0xd7f1ff,0x513934,.9),rim=new T.DirectionalLight(0x6acfff,2.8);rim.position.set(-4,3,3);
const floor=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshStandardMaterial({color:0x01050a,roughness:.81,metalness:.02,envMapIntensity:.016}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
const shadowTex=document.createElement('canvas');shadowTex.width=shadowTex.height=256;
const sc=shadowTex.getContext('2d'),gradient=sc.createRadialGradient(128,128,12,128,128,128);
gradient.addColorStop(0,'#000912ed');gradient.addColorStop(.62,'#00070edc');gradient.addColorStop(1,'#00081100');
sc.fillStyle=gradient;sc.fillRect(0,0,256,256);
const shadow=new T.Mesh(new T.PlaneGeometry(6,2.95),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTex),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
const road=makeRoadside(),car=makeSedan(),rail=terminal(scene);
scene.add(sun,hemi,rim,floor,road,car.group);
scene.add(sun.target);
const nightFog=new T.FogExp2(0x032435,.068),dayFog=new T.FogExp2(0xa9c6d8,.024);
return function paint([h,xray,cut,eye,at,fov,roll=0],studio,mark=false){
 const offset=Math.max(0,h);
 road.visible=!studio;floor.visible=studio;
 scene.fog=studio?nightFog:dayFog;
 scene.environmentIntensity=studio?.88:.44;
 sun.intensity=studio?2.35:2.9;rim.intensity=studio?3.25:.65;
 shadow.position.set(h-2.2,.008,0);car.pose(h-.025,xray);rail.pose(offset,cut,mark,h>=0);
 camera.position.set(...eye);camera.position.x+=offset;
 camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(at[0]+offset,at[1],at[2]);camera.rotateZ(roll);
 sun.position.x=offset+4;sun.target.position.x=offset;
 rail.halo.quaternion.copy(camera.quaternion);
 renderer.render(scene,camera);
 return {camera,rail};
}
}
