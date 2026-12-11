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
 await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:pathToFileURL(path.join(dir,'index.html')).href});
 for(let i=0;i<40;i++){const r=await call('Runtime.evaluate',{expression:"document.readyState==='complete'&&typeof window.drawSandClassroom==='function'",returnByValue:true});if(r.result.value===true)break;await new Promise(r=>setTimeout(r,100))}
 const kinds=process.argv.includes('--sand-study')?['k12-sand-study']:process.argv.includes('--k12-sand')?['k12-setup']:process.argv.includes('--k12')?['k12-setup','k12-application']:process.argv.includes('--setup-only')?['setup']:['setup','application'];
 for(const kind of kinds){
 const stem=kind.startsWith('k12-')?kind:`lab-${kind}`;
 if(kind==='k12-sand-study')for(const t of [1.5,4.5,8,11,14]){await call('Runtime.evaluate',{expression:`drawVideo('${kind}',${t})`});const shot=await call('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(root,`.local/sand-study-${t}.png`),Buffer.from(shot.data,'base64'))}
 if(kind==='k12-setup')for(const t of [1.2,3.4,10.7,16,21.7,26]){await call('Runtime.evaluate',{expression:`drawVideo('k12-setup',${t})`});const frame=await call('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(root,`.local/k12-sand-${t}.png`),Buffer.from(frame.data,'base64'))}
 if(kind==='setup')for(const t of [0.8,2.8,5.2,8.5,11]){await call('Runtime.evaluate',{expression:`drawVideo('setup',${t})`});const shot=await call('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(root,`.local/lab-assembly-${t}.png`),Buffer.from(shot.data,'base64'))}
 await call('Runtime.evaluate',{expression:`drawVideo('${kind}',${kind==='k12-sand-study'?14:kind==='k12-setup'?26:kind.endsWith('setup')?11:8})`});const shot=await call('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(out,`${stem}.png`),Buffer.from(shot.data,'base64'));
 const result=await call('Runtime.evaluate',{expression:`recordLab('${kind}')`,awaitPromise:true,returnByValue:true});if(result.exceptionDetails)throw Error(JSON.stringify(result.exceptionDetails));const {type,data}=result.result.value;const ext=type.includes('mp4')?'mp4':'webm';writeFileSync(path.join(out,`${stem}.${ext}`),Buffer.from(data.split(',')[1],'base64'));console.log(JSON.stringify({file:`${stem}.${ext}`,type,bytes:Buffer.from(data.split(',')[1],'base64').length}));
 }

}finally{ws?.close();chrome.kill()}
