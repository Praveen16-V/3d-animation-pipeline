import puppeteer from 'puppeteer-core';
const browser=await puppeteer.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--ignore-gpu-blocklist','--use-angle=d3d11'], defaultViewport:{width:1080,height:1920}});
try{
const p=await browser.newPage();
p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))});
await p.goto('http://127.0.0.1:5231/?render=1');await p.waitForFunction('window.sceneReady',{timeout:9000});
await p.evaluate(()=>{let s=document.querySelector('#stage');s.style.transform='scale(.18)'});
const times=[.4,2.5,4.1,5.2,9,11.5,14,15.8,18.5,20.8,23,26.8,29,31.5,33.3,35,37.3,39,41,42,43,44,45.5,46.8];
for(const [i,t] of times.entries()){
 await p.evaluate(t=>window.renderAt(t),t);
 await p.screenshot({path:'test'+i+'.jpg',clip:{x:0,y:0,width:194,height:345}});
}
}finally{await browser.close()}
