import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const b=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--use-angle=d3d11','--force_high_performance_gpu','--ignore-gpu-blocklist']});
try{
 const p=await b.newPage();
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(-600))});
 await p.goto('http://127.0.0.1:5330/look.html');await p.waitForFunction('window.sceneReady',{timeout:12000});
 const dir='out/ulagamarivom/ep30-guardrail-rebuild/previews';fs.mkdirSync(dir,{recursive:true});
 const imgs=await p.evaluate(()=>{
 const c=document.querySelector('canvas'),s=document.createElement('canvas');s.width=1280;s.height=569;let ctx=s.getContext('2d'),a=[];
 for(let i=0;i<4;i++){selectLook(i);ctx.drawImage(c,i*320,0,320,569);a.push(c.toDataURL('image/jpeg',.96))}
 return [...a,s.toDataURL('image/jpeg',.94)]});
 imgs.forEach((x,i)=>fs.writeFileSync(dir+'/look-'+i+'.jpg',Buffer.from(x.split(',')[1],'base64')));
}finally{await b.close()}
