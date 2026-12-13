import {Vector3,MathUtils} from 'three';
import {makeStage} from './stage.js';
const {smoothstep,clamp}=MathUtils;
const $=id=>document.getElementById(id);
const segment=(t,a,b)=>clamp((t-a)/(b-a),0,1);
function tag(camera,anchor,title,alpha){
 const label=$('partName'),leader=$('leader');
 label.style.opacity=leader.style.opacity=alpha;
 leader.style.display=alpha?'block':'none';
 if(!alpha)return;
 const p=anchor.project(camera),x=540*(1+p.x),y=960*(1-p.y);
 const tx=clamp(x-85,275,665),ty=clamp(y-240,430,650);
 label.textContent=title;label.style.left=tx+'px';label.style.top=ty+'px';
 $('line').setAttribute('d','M'+tx+' '+(ty+30)+' L'+tx+' '+(ty+78)+' L'+x+' '+y);
 $('pin').setAttribute('cx',x);$('pin').setAttribute('cy',y);
}
export function createScene(renderer){
 const paint=makeStage(renderer);
 return function draw(b,u,t){
  let h,eye,aim,fov,roll=0,cut=0,xray=0,studio=false;
  const ease=smoothstep(u,0,1);
  if(b===0){
   h=1.53+1.31*u;studio=true;xray=.74-.34*ease;cut=.79-.38*ease;
   eye=[4.18-.7*u,1.42+.4*u,.82+1.78*u];aim=[-.29+.52*u,.73,.04+.48*u];fov=48-5*u;roll=-.14+.12*ease;
  }else if(b===1){
   h=2.84-5.84*smoothstep(u,0,.52);
   eye=[3.48+1.1*u,1.82+.8*Math.sin(u*3.14),2.6+2.2*u];aim=[.23-.68*u,.73,.52-.47*u];fov=43+4*u;
  }else if(b===2){
   h=-3;eye=[-2.07+1.85*u,.85+.54*u,2.31+.41*u];aim=[.26+.29*u,.62,.04];fov=43-6*u;
  }else if(b===3){
   const hit=12.65;
   h=t<hit?-3*(hit-t)/(hit-10.933):2.12*segment(t,hit,17.033);
   const q=Math.max(h,0);
   if(t<13.37){
    eye=[3.44-q,1.13+.24*u,5.26];aim=[-.31-q,.66,.03];fov=44-6*u;
   }else{
    const s=segment(t,13.37,17.033);
    eye=[1.65+.58*s,1.59+.42*s,3.66-.69*s];aim=[.24+.76*s,.61,.19];fov=43-5*s;
   }
  }else if(b===4){
   h=2.12+.86*u;
   const q=smoothstep(u,.19,.61);studio=u>.25;cut=q;xray=.42*q;
   eye=[2.23-.82*u,2.01-.24*u,2.97-1.54*u];aim=[1-.52*u,.64,.07];fov=38-4*u;
  }else if(b===5){
   const s=segment(u,0,.56);
   h=2.98+.59*u+.71*u*u;cut=1-smoothstep(u,.45,.72);xray=.42*cut;studio=u<.64;
   eye=[1.41+2.17*u,1.77+1.01*u,1.43+2.35*u];aim=[.48-.25*s,.64,.07+.7*u];fov=34+8*u;
  }else if(b===6){
   // One roadside reference frame. Travel per second falls as the strip grows.
   h=4.28+2.78*(2*u-u*u);
   eye=[8.2-h,5.75+.62*u,11.6];aim=[5.55-h,.67,1.14];fov=53-3*u;
  }else{
   // Replay the same contact, then follow the exit during the recap.
   const r=segment(u,0,.52);
   h=1.53+5.53*r*(2-r);
   if(u<.52){
    eye=[4.3-.85*r,2.58+.51*r,5.37-.65*r];aim=[-.11,.68,.44+.58*r];fov=43+3*r;
   }else{
    const s=segment(u,.52,1);
    eye=[3.45+1.7*s,3.09+2.2*s,4.72+3.45*s];aim=[-.11-.42*s,.68,1.02+.4*s];fov=46-4*s;
   }
  }
  const mark=smoothstep(t,17.04,17.42)*(1-smoothstep(t,25.4,25.94));
  const {camera}=paint([h,xray,cut,eye,aim,fov,roll],studio,mark);
  const a=smoothstep(t,7.28,7.56)*(1-smoothstep(t,10.3,10.72));
  tag(camera,new Vector3(.63,.77,.105),'IMPACT HEAD',a);
  const pulse=(s,w)=>Math.max(0,1-Math.abs(t-s)/w);
  $('effect').style.opacity=.62*Math.max(pulse(3.267,.12),pulse(18.367,.14),pulse(24.671,.14),pulse(32.733,.1));
 };
}
