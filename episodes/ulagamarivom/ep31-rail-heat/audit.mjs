import puppeteer from 'puppeteer-core';
const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-gpu-blocklist','--use-angle=d3d11'], defaultViewport:{width:1080,height:1920}});
try{
const p=await browser.newPage();
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))});
await p.goto('http://127.0.0.1:5231/?render=1&audit=1');await p.waitForFunction('window.sceneReady',{timeout:9000});
const stats=await p.evaluate(()=>{
 const canvas=document.createElement('canvas');canvas.width=32;canvas.height=56;
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),N=Math.round(window.DURATION*30);
 let flat=0,frozen=0,bad=new Set(),last;
 for(let n=0;n<N;n++){
 window.renderAt(n/30);ctx.drawImage(document.querySelector('#c'),0,0,32,56);
 const a=ctx.getImageData(0,0,32,56).data;let lo=255,hi=0,diff=0;
 for(let j=0;j<a.length;j+=4){lo=Math.min(lo,a[j]);hi=Math.max(hi,a[j]);if(last)diff+=Math.abs(a[j]-last[j])}
 if(last&&!diff)frozen++;if(hi-lo<4)flat++;last=a;
 for(let e of document.querySelectorAll('[data-hud]')){
 if(!+getComputedStyle(e).opacity)continue;
 const b=e.getBoundingClientRect();
 if(b.left<54||b.right>886||b.top<202||b.bottom>1469)bad.add(e.id+':'+e.textContent.trim().slice(0,24))
 }}
 return {N,flat,frozen,bad:[...bad],audio:document.querySelector('audio').duration}
});console.log(stats)
}finally{await browser.close()}
