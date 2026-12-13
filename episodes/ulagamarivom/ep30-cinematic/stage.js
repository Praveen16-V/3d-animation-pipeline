import {setupComposer} from '/engine/look.js';
import {impact} from './impact.js';
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeSedan} from './sedan.js';
import {makeRoadside} from './roadside.js';
import {terminal} from './terminal.js';
export function makeStage(renderer){
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.94;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,9/16,.016,250);
scene.background=new T.Color(0x052134);
const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
scene.environment=pm.fromScene(room,.025).texture;room.dispose();pm.dispose();
const sun=new T.DirectionalLight(0xffca89,3.2);sun.position.set(4,9,-5);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.3,far:30});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(renderer.domElement.width===1080?3072:1536,renderer.domElement.width===1080?3072:1536);sun.shadow.normalBias=.002;sun.shadow.bias=-.00008;
const hemi=new T.HemisphereLight(0xd7f1ff,0x513934,.9),rim=new T.DirectionalLight(0x6acfff,2.8);rim.position.set(-4,3,3);
const floor=new T.Mesh(new T.PlaneGeometry(150,150),new T.MeshStandardMaterial({color:0x01050a,roughness:.53,metalness:.02,envMapIntensity:.016}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;
const shadowTex=document.createElement('canvas');shadowTex.width=shadowTex.height=256;
const sc=shadowTex.getContext('2d'),gradient=sc.createRadialGradient(128,128,12,128,128,128);
gradient.addColorStop(0,'#000912ed');gradient.addColorStop(.62,'#00070edc');gradient.addColorStop(1,'#00081100');
sc.fillStyle=gradient;sc.fillRect(0,0,256,256);
const shadow=new T.Mesh(new T.PlaneGeometry(6,2.95),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowTex),transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;scene.add(shadow);
const road=makeRoadside(),car=makeSedan(),rig=new T.Group(),rail=terminal(rig),bare=impact(scene);
scene.add(rig);
const backLight=new T.PointLight(0x1bc8ff,5,6);scene.add(backLight);
const contactLight=new T.PointLight(0xff6837,1,2);scene.add(contactLight);
const bg=new T.Mesh(new T.SphereGeometry(115,40,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 ray;void main(){float f=exp(-5.*abs(normalize(ray).y));gl_FragColor=vec4(mix(vec3(.008,.024,.075),vec3(.004,.068,.13),f),1.);}' }));
scene.add(bg);
scene.add(sun,hemi,rim,floor,road,car.group);
scene.add(sun.target);
const nightFog=new T.FogExp2(0x012837,.021),dayFog=new T.FogExp2(0xa9c6d8,.024);
const {composer,bokeh,mblur,outline,gtao,bloom}=setupComposer({renderer,scene,camera,width:renderer.domElement.width,height:renderer.domElement.height,bloom:{strength:.17,radius:.29,threshold:.86},bokeh:{maxblur:.004}});
outline.enabled=mblur.enabled=gtao.enabled=false;
const grade=composer.passes.at(-1).material;
grade.fragmentShader=`
  uniform sampler2D tDiffuse;
  varying vec2 vUv;
  void main(){
    vec3 c=texture2D(tDiffuse,vUv).rgb;
    float l=dot(c,vec3(.2126,.7152,.0722));
    c=mix(vec3(l),c,1.14);
    c*=mix(vec3(.94,1.,1.055),vec3(1.07,1.,.95),smoothstep(.22,.68,l));
    c+=vec3(.047,.055,.069)*(1.-smoothstep(.01,.48,l));
    vec2 d=(vUv-.5)*vec2(.5625,1.);
    gl_FragColor=vec4(c*(1.-.115*smoothstep(.24,.61,length(d))),1.);
  }`;
grade.needsUpdate=true;
return function paint([h,xray,cut,eye,at,fov,roll=0],studio,mark=false,exposed=false,progress=0){
 const offset=Math.max(0,h);
 bg.visible=studio;rig.visible=!exposed;bare(exposed,h,progress);
 backLight.position.set(h-1.72,1.62,-1.53);backLight.intensity=studio?3.2:0;
 contactLight.position.set(h-.16,.74,.21);contactLight.intensity=studio?.42:0;
 road.visible=!studio;floor.visible=studio;
 scene.fog=studio?nightFog:dayFog;
 scene.environmentIntensity=studio?.55:.47;
 sun.intensity=studio?1.22:2.9;rim.intensity=studio?2.66:.65;
 shadow.position.set(h-2.2,.008,0);car.pose(h-.025,xray,exposed?T.MathUtils.smoothstep(progress,.34,.61):0);rail.pose(offset,cut,mark,h>=0);
 camera.position.set(...eye);camera.position.x+=offset;
 camera.fov=fov;camera.updateProjectionMatrix();camera.lookAt(at[0]+offset,at[1],at[2]);camera.rotateZ(roll);
 sun.position.x=offset+4;sun.target.position.x=offset;
 rail.halo.quaternion.copy(camera.quaternion);
 const focus=camera.position.distanceTo(new T.Vector3(at[0]+offset,at[1],at[2]));
 bokeh.uniforms.focus.value=focus;
 bokeh.uniforms.aperture.value=.0026/focus;
 bloom.strength=studio?.14:.105;
 composer.render();
 return {camera,rail};
}
}
