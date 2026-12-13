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
  if(b===-1){
   studio=true;xray=1;h=.06+1.11*(1-Math.pow(1-u,1.4));
   if(u<.46){
    eye=[3.86-.83*u,1.22+.37*u,-.84+.74*u];aim=[-.23,.66,.01];fov=49-6*u;roll=.13-.095*u;
   }else if(u<.71){
    const v=(u-.46)/.25;
    eye=[1.92-.5*v,1.15,-1.73];aim=[-.52,.68,0];fov=38;roll=.075;
   }else{
    const v=(u-.71)/.29;
    eye=[.26-.34*v,1.57,2.46-.33*v];aim=[-.55-.47*v,.68,.015];fov=39;roll=-.04;
   }
  }else if(b===0){
   h=.21+2.63*u;studio=true;xray=.94-.34*ease;cut=.86-.42*ease;
   if(u<.45){eye=[3.86-.83*u,1.22+.37*u,-.84+.74*u];aim=[-.23,.66,.01];fov=49-6*u;roll=.13-.095*u;}
   else {eye=[2.7-.85*u,1.45+.9*u,2.1+1.44*u];aim=[.12,.66,.6*u];fov=46-4*u;roll=-.09+.07*ease;}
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
   const q=smoothstep(u,.19,.61);studio=u>.25;cut=q;xray=.96*q;
   if(u<.53){eye=[2.23-.82*u,2.01-.24*u,2.97-1.54*u];aim=[1-.52*u,.64,.07];fov=38-4*u;}
   else {eye=[1.53-.45*u,1.12,.95];aim=[1.03-.46*u,.68,.045];fov=32;roll=.045;}

  }else if(b===5){
   const s=segment(u,0,.56);
   h=2.98+.59*u+.71*u*u;cut=1-smoothstep(u,.45,.72);xray=.96*cut;studio=u<.64;
   if(u<.52){eye=[.93+u*.42,2.32-.33*u,.91+1.07*u];aim=[.44-.17*s,.64,.07+.82*u];fov=32+9*u;}
   else {eye=[1.41+2.17*u,1.77+1.01*u,1.43+2.35*u];aim=[.48-.25*s,.64,.07+.7*u];fov=34+8*u;}
  }else if(b===6){
   // One roadside reference frame. Travel per second falls as the strip grows.
   h=4.28+2.78*(2*u-u*u);
   eye=[8.2-h-.72*u,5.75+1.25*u,11.6-.55*u];aim=[5.55-h,.67,1.14];fov=53-4*u;
  }else{
   // Replay the same contact, then follow the exit during the recap.
   const r=segment(u,0,.52);
   h=1.53+5.53*r*(2-r);
   if(u<.27){
    studio=true;cut=1;xray=.9;
    const v=u/.27;
    eye=[1.83-.59*v,1.45+.28*v,1.18+.26*v];aim=[.45,.65,.11+.18*v];fov=39;
   }else if(u<.52){
    eye=[4.3-.85*r,2.58+.51*r,5.37-.65*r];aim=[-.11,.68,.44+.58*r];fov=43+3*r;
   }else{
    const s=segment(u,.52,1);
    eye=[3.45+1.7*s,3.09+2.2*s,4.72+3.45*s];aim=[-.11-.42*s,.68,1.02+.4*s];fov=46-4*s;
   }
  }
  const mark=smoothstep(t,17.04,17.42)*(1-smoothstep(t,25.4,25.94));
  const {camera}=paint([h,xray,cut,eye,aim,fov,roll],studio,mark,b===-1,u);
  const a=smoothstep(t,7.28,7.56)*(1-smoothstep(t,10.3,10.72));
  if(b===-1)tag(camera,new Vector3(.29,.75,.04),'GUARDRAIL',smoothstep(u,.29,.36)*(1-smoothstep(u,.43,.46)));
  else if(b===4)tag(camera,new Vector3(3.465,.707,.046),'W-BEAM',smoothstep(u,.02,.09)*(1-smoothstep(u,.33,.47)));
  else tag(camera,new Vector3(.63,.77,.105),'IMPACT HEAD',a);
  const pulse=(s,w)=>Math.max(0,1-Math.abs(t-s)/w);
  $('effect').style.opacity=.62*Math.max(pulse(0,.105),pulse(3.267,.12),pulse(18.367,.14),pulse(24.671,.14),pulse(32.733,.1),pulse(35.154,.12));
 };
}
