import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-angle=d3d11','--force_high_performance_gpu','--ignore-gpu-blocklist']});
const dir='out/ulagamarivom/ep30-guardrail-rebuild/review';
fs.mkdirSync(dir+'/motion',{recursive:true});
try{
 const p=await b.newPage();
 p.on('pageerror',e=>console.log(e.message));
 await p.setViewport({width:360,height:704});
 await p.goto('http://127.0.0.1:5330/');
 await p.waitForFunction('window.sceneReady',{timeout:25000});
 await p.click('#play');
 await p.waitForFunction('document.querySelector("audio").currentTime>.4');
 console.log(await p.evaluate(()=>{const a=document.querySelector('audio');a.pause();return [gpuInfo,a.duration]}));
 const shots=await p.evaluate(()=>{
  const c=document.querySelector('canvas'),s=document.createElement('canvas');s.width=900;s.height=1280;
  const ctx=s.getContext('2d'),arr=[];
  for(const [j,t] of [0,1.7,3.95,5.4,7.5,9.3,11.25,12.65,13.4,15.8,17.8,19.5,21.6,22.5,23.5,24.55,25.55,26.75,29,32,33.3,35.1,37.5,40].entries()){
   renderAt(t);ctx.drawImage(c,j%6*150,Math.floor(j/6)*320,150,267);
  }
  arr.push(s.toDataURL('image/jpeg',.93));s.width=900;s.height=800;
  for(const [row,t] of [12.65,21.1,22.9,24.1].entries()){
   for(let k=0;k<8;k++){renderAt(t+(k-4)/30);ctx.drawImage(c,k*112,row*200,112,200)}
  }
  arr.push(s.toDataURL('image/jpeg',.93));return arr;
 });
 shots.forEach((x,i)=>fs.writeFileSync(dir+'/study-'+i+'.jpg',Buffer.from(x.split(',')[1],'base64')));
 const samples=await p.evaluate(()=>{
  const c=document.querySelector('canvas'),s=document.createElement('canvas');s.width=180;s.height=320;
  const ctx=s.getContext('2d'),a=[];
  for(let i=0;i<DURATION*6;i++){renderAt(i/6);ctx.drawImage(c,0,0,180,320);a.push(s.toDataURL('image/jpeg',.9))}
  return a;
 });
 samples.forEach((x,i)=>fs.writeFileSync(dir+'/motion/'+String(i).padStart(4,'0')+'.jpg',Buffer.from(x.split(',')[1],'base64')));
}finally{await b.close()}
