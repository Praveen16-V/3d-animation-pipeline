import * as T from 'three';
import {makeStage} from './stage.js';
const renderer=new T.WebGLRenderer({canvas:document.querySelector('canvas'),antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});
renderer.setSize(1080,1920,false);
const shots=[
 [1.53,.92,0,[4.18,1.42,.82],[-.29,.73,.04],48,-.14],
 [-1.85,0,0,[4.1,1.24,4.22],[-.23,.66,.1],46,0],
 [3.08,.35,1,[1.62,1.73,1.67],[.47,.63,.12],35,0],
 [4.05,0,0,[4.3,2.58,5.37],[-.11,.68,.44],43,0]
];
const paint=makeStage(renderer);
function show(i){
 paint(shots[i],i===0||i===2,i===2);
 document.querySelectorAll('button').forEach((b,j)=>b.classList.toggle('on',i===j));
}
document.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>show(i));
show(0);
window.selectLook=show;window.sceneReady=true;
