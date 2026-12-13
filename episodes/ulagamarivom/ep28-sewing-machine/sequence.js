import {MathUtils} from 'three';
import {buildSleeve} from './sleeve.js';
import {buildWorks,vec} from './mechanism.js';
import {makeSection} from './section.js';
import {makeTitles} from './titles.js';

const smooth=MathUtils.smootherstep;
const unit=(t,start,end)=>MathUtils.clamp((t-start)/(end-start),0,1);
const mix=MathUtils.lerp;

// Each setup has two poses in millimetres. The target follows the active part.
// A small linear component keeps the dolly moving through the end of a sentence.
const mainShots=[
  [0,'cuff',[55,97,180],[0,52,0],[20,68,124],[0,37,0]],
  [2.55,'cuff',[-54,70,128],[-3,39,0],[-24,129,107],[0,40,0]],
  [4.53,'cuff',[43,212,107],[0,34,0],[82,294,138],[0,30,0]],
  [5.9,'cuff',[59,68,124],[-3,41,0],[39,49,100],[-3,32,0]],
  [8.94,'room',[520,354,1460],[121,149,-16],[315,287,1260],[110,147,-12]],
  [10.03,'room',[-12,93,83],[0,89,0],[14,85,62],[0,86,0]],
  [11.72,'scan',[207,163,781],[37,125,8],[47,94,292],[0,60,12]],
  [13.28,'inside',[36,84,250],[0,58,14],[14,68,169],[0,53,10]],
  [15.94,'inside',[27,55,105],[1,54,2],[-5,52,86],[0,57,1]],
  [18.52,'inside',[-34,65,152],[0,55,11],[-15,60,115],[0,52,6]],
  [20.29,'inside',[-51,57,82],[-3,48,3],[-6,52,68],[1,47,5]],
  [22.7,'inside',[53,109,181],[2,41,21],[29,126,166],[2,41,20]],
  [24.3,'inside',[24,135,183],[0,40,18],[-19,114,175],[0,39,20]],
  [26.19,'inside',[-40,82,181],[0,42,20],[-20,77,163],[0,40,21]],
  [28.36,'inside',[68,85,245],[20,37,19],[26,78,180],[0,37,19]],
  [30.39,'inside',[22,76,158],[0,35,23],[-16,69,152],[0,34,23]],
  [31.47,'overhead',[22,229,57],[0,40,22],[0,211,38],[0,40,22]],
  [33.04,'overhead',[-71,176,117],[0,42,20],[-64,158,120],[0,42,20]],
  [34.67,'inside',[52,65,175],[3,50,21],[12,52,160],[3,52,22]],
  [37.36,'scan',[45,125,462],[0,76,7],[56,239,405],[-9,175,9]],
  [38.73,'head',[-68,222,222],[-23,211,42],[-38,241,194],[-23,227,39]],
  [40.28,'inside',[27,69,183],[0,49,10],[8,62,145],[0,58,6]],
  [41.54,'section',[46,14,187],[-3,-3,0],[17,6,154],[-3,0,0]],
  [44.36,'section',[-23,19,116],[0,0,0],[-10,9,86],[0,0,0]],
  [46,'room',[56,131,144],[0,72,0],[26,113,116],[0,70,0]],
  [48.24,'room',[-15,121,104],[0,70,0],[5,111,88],[0,71,0]],
  [50.22,'feed',[63,91,127],[1,68,0],[69,80,103],[1,65,-2]],
  [52.16,'feed',[-73,70,23],[-8,65,-4],[-62,68,3],[-8,65,-8]],
  [54.58,'feed',[-94,101,106],[-8,65,-5],[-83,85,68],[-8,65,-7]],
  [56.28,'room',[61,122,-37],[0,70,-4],[13,129,-74],[0,70,-16]],
  [58.5,'room',[-33,92,208],[0,74,0],[-106,163,397],[4,92,0]],
  [59.58,'room',[374,401,1430],[119,144,0],[164,266,1207],[107,141,0]],
  [61.97,'scan',[332,327,1368],[102,143,6],[50,105,280],[0,58,8]],
  [63.95,'inside',[36,93,220],[0,50,18],[-28,81,188],[0,49,12]],
  [65.57,'section',[26,2,174],[-8,0,0],[-12,4,127],[-4,0,0]],
  [66.99,'cuff',[82,294,138],[0,30,0],[43,212,107],[0,34,0]],
  [68.55,'cuff',[22,114,124],[0,37,0],[3,88,100],[0,36,0]],
];

function motion(t){
  let phase=.09,turn=0,travel=0,miss=false,insert=0;
  if(t<11.72){
    phase=.12+.053*smooth(t,10,11.72);
  }else if(t<18.52){
    phase=.14+.285*smooth(t,11.72,13.57)+.069*smooth(t,13.6,15.65)+.28*smooth(t,16.17,18.18);
    miss=true;
  }else if(t<24.3){
    phase=.33+.10*smooth(t,18.52,19.68)+.091*smooth(t,19.68,21.52)+.08*smooth(t,21.27,23.98);
  }else if(t<31.47){
    insert=1-smooth(t,28.36,29.77);
    phase=.58+.27*smooth(t,24.3,27.64)+.15*smooth(t,27.72,28.36);
    if(t>=28.36)phase=.37+.12*smooth(t,28.36,30.83);
  }else if(t<46){
    phase=.49+.31*smooth(t,31.47,34.49)+.018*smooth(t,35,37.6)+.046*smooth(t,38.76,40.29)+.111*smooth(t,40.29,41.52);
  }else{
    let cycles;
    if(t<50.22)cycles=(t-46)*2/4.22;
    else if(t<56.28)cycles=.55+.28*smooth(t,50.22,51.98)+.16*smooth(t,52,55.17);
    else if(t<58.5)cycles=1+(t-56.28)*6/2.22;
    else if(t<69.5)cycles=7+(t-58.5)*3.9;
    else cycles=4.49+(t-69.5)*2.45;
    phase=cycles%1;
    turn=Math.floor(cycles);
    if(t>=50.22)travel=4.5*(turn+smooth(phase,.84,.975));
  }
  const feedRise=t<50.22?0:smooth(phase,.79,.85)*(1-smooth(phase,.97,1));
  return {phase,turn,miss,travel,feedRise,insert};
}

export function createSequence({scene,machine,camera,timing}){
  const sleeve=buildSleeve(machine.cotton);
  scene.add(sleeve.group);
  const works=buildWorks(machine);
  const section=makeSection(scene,machine);
  const titles=makeTitles(timing,camera);
  const recap=timing.lines[7].start, invitation=timing.lines[8].start;
  const restore=recap+2.56;
  const shots=[...mainShots,
    [recap,'inside',[-24,68,147],[0,48,22],[16,86,262],[0,58,12]],
    [recap+1.06,'scan',[16,86,262],[0,58,12],[343,348,1370],[112,148,0]],
    [restore,'room',[343,348,1370],[112,148,0],[80,267,1240],[115,145,0]],
    [invitation+1.05,'room',[92,125,-47],[0,70,-8],[16,125,-98],[0,70,-15]],
    [invitation+3.16,'room',[-386,375,1455],[122,148,0],[86,252,1245],[112,132,0]]
  ];
  const origin=vec(machine.needleX,0,machine.needleZ);
  const at=(x,y,z)=>vec(x,y,z).multiplyScalar(.001).add(origin);
  return function draw(t){
    const index=shots.findLastIndex(row=>t>=row[0]);
    const [start,view,eyeA,targetA,eyeB,targetB]=shots[index];
    const end=shots[index+1]?.[0]??timing.duration;
    const travel=unit(t,start,end);
    const u=index===shots.length-1?travel:mix(travel,MathUtils.smoothstep(travel,0,1),.35);
    const cuff=view==='cuff';
    const cross=view==='section';
    const scan=view==='scan';
    const dark=!cuff && view!=='room';
    const base=cuff?sleeve.group.position:cross?section.group.position:origin;
    const pose=(a,b)=>vec(...a).lerp(vec(...b),u).multiplyScalar(.001).add(base);
    camera.position.copy(pose(eyeA,eyeB));
    const target=pose(targetA,targetB);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);
    machine.machine.visible=!cuff&&!cross;
    sleeve.group.visible=cuff;
    section.group.visible=cross;
    const rise=(a,b)=>smooth(t,a,b);
    const windowed=(a,b)=>rise(a,a+.09)*(1-rise(b-.10,b));
    let glint=at(0,45,2),pulse=0,tag=null,marker=null;
    if(cuff){
      const sewn=t>=66.99;
      const tug=sewn?rise(67.05,67.68)-.58*rise(68.27,68.70)+.42*rise(68.88,69.62):rise(3,4.71);
      const gap=sewn?.00046*tug:.0007+.013*tug-.0125*rise(5.88,6.18);
      const needle=.061-.039*rise(0,1.10)+.048*rise(1.1,2.50)+.115*rise(2.7,3.67)
        -.111*rise(5.78,6.18)-.082*rise(6.1,8.55);
      sleeve.update(gap,sewn,needle);
      sleeve.group.scale.x=1+.18*tug;
      sleeve.group.scale.z=1-.065*tug;
      sleeve.group.rotation.y=.32-.065*tug;
      if(t>3.7 && t<4.49)marker=['×',650,830];
      if(sewn&&t>67.59&&t<68.52)marker=['✓',680,865];
    }else if(cross){
      const k=t<46?rise(41.73,43.82):rise(65.57,66.57);
      section.draw(k);
      glint=section.group.position.clone().add(vec(0,(-17+17*k)*.001,.003));
      pulse=1.5*Math.sin(k*Math.PI);
      if(t>=43.72&&t<45.02)tag=['LOCKSTITCH',glint,440,513,windowed(43.72,45.02)];
    }else{
      const state=motion(t);
      const open=scan&&t>=recap?1-rise(recap+1.12,recap+1.7):scan?rise(12.72,13.21)*(1-rise(15,16)):dark?1:0;
      const ghost=scan?.86:view==='head'?.61:view==='overhead'?.13:view==='feed'?.16:0;
      const fabric=view==='feed'&&t<52.16?.15:view==='overhead'?.12:0;
      const {tip,leverY,eyeY}=works.animate({...state,open,ghost,fabric,view,trail:(t>=56.28&&t<58.5)||(t>=invitation+1.05&&t<invitation+3.16),edgeView:view==='feed'&&t>=52.16});
      glint=tip;
      pulse=.8*windowed(20.45,22.47)+.48*windowed(31.57,34.38);
      if(t>10.1&&t<11.68)tag=['NEEDLE EYE',at(0,eyeY,0),448,522,windowed(10.1,11.68)];
      if(t>17.52&&t<18.48)marker=['×',700,872];
      if(t>22.72&&t<24.29)tag=['ROTARY HOOK',tip,490,494,windowed(22.72,24.29)];
      if(t>27.02&&t<28.26)marker=['×',563,900];
      if(t>29.87&&t<31.47)tag=['BOBBIN',at(4,35,33),400,499,windowed(29.87,31.47)];
      if(t>=38.73&&t<40.27)tag=['TAKE-UP LEVER',at(-24,leverY,50),485,480,windowed(38.73,40.27)];
      if(t>49.2&&t<50.16)marker=['×',680,884];
      if(t>54.65&&t<56.27)tag=['FEED DOGS',at(-10.8,64.7,-5),432,492,windowed(54.65,56.27)];
    }
    const flash=Math.max(...[11.72,31.47,41.54,50.22,61.97,66.99,recap,restore].map(s=>.38*(1-smooth(Math.abs(t-s),0,.16))));
    const blur=.008*Math.max(windowed(12.76,13.12),windowed(37.72,38.16),windowed(62.65,63.21));
    titles(t,tag,marker,flash);
    const part=tag && works.namedParts[tag[0]];
    return {dark,focus:camera.position.distanceTo(target),glint,pulse,blur,part,edgeAlpha:tag?.[4]??0};
  };
}
