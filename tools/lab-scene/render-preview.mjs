import {spawn} from 'node:child_process';
import {writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const dir=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(dir,'../..'),out=path.join(root,'public/paradigm-media');
mkdirSync(out,{recursive:true});
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-sandbox','--disable-gpu','--no-first-run','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=9488',`--user-data-dir=${root}/.local/chrome-lab-render`,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
try{
 let pages;for(let i=0;i<80;i++){try{pages=await(await fetch('http://127.0.0.1:9488/json')).json();if(pages.length)break}catch{}await new Promise(r=>setTimeout(r,200))}
 if(!pages)throw Error('Chrome unavailable');
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}};
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id,t=setTimeout(()=>j(Error(method+' timeout')),60000);pending.set(n,m=>{clearTimeout(t);m.error?j(Error(JSON.stringify(m.error))):r(m.result)});ws.send(JSON.stringify({id:n,method,params}))});
 await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:'http://127.0.0.1:5174/previews/k12-sand-v2/composition.html'});
 for(let i=0;i<40;i++){const r=await call('Runtime.evaluate',{expression:"window.previewReady===true",returnByValue:true});if(r.result.value===true)break;await new Promise(r=>setTimeout(r,100))}
 for(const t of [1.7,12,23.2,29]){await call('Runtime.evaluate',{expression:`drawPreview(${t})`});const shot=await call('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(root,`.local/preview-sand-v2-${t}.png`),Buffer.from(shot.data,'base64'));if(t===29)writeFileSync(path.join(root,'public/previews/k12-sand-v2/poster.png'),Buffer.from(shot.data,'base64'))}
 const result=await call('Runtime.evaluate',{expression:'recordPreview()',awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));const bytes=Buffer.from(result.result.value.split(',')[1],'base64');writeFileSync(path.join(root,'public/previews/k12-sand-v2/preview.mp4'),bytes);console.log(JSON.stringify({file:'public/previews/k12-sand-v2/preview.mp4',bytes:bytes.length}));

}finally{ws?.close();chrome.kill()}
