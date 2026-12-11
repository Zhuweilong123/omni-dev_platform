import {spawn} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const publicRoot=path.join(root,'public'),out=path.join(root,'.local/sand-release');mkdirSync(out,{recursive:true});
const server=createServer((req,res)=>{
 try{const file=path.resolve(publicRoot,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(publicRoot+path.sep)){res.writeHead(403).end();return}
 const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'}[path.extname(file)]||'application/octet-stream';const data=readFileSync(file);res.writeHead(200,{'Content-Type':type});res.end(data);
 }catch{res.writeHead(404).end()}
});
await new Promise((resolve,reject)=>{server.on('error',reject);server.listen(4197,'127.0.0.1',resolve)});
const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-sandbox','--disable-gpu','--no-first-run','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=9488',`--user-data-dir=${root}/.local/chrome-unified-sand`,'about:blank'],{windowsHide:true,stdio:'ignore'});
let ws;
try{
 let pages;for(let i=0;i<80;i++){try{pages=await(await fetch('http://127.0.0.1:9488/json')).json();if(pages.length)break}catch{}await new Promise(r=>setTimeout(r,200))}if(!pages)throw Error('Chrome unavailable');
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
 let id=0;const pending=new Map();ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id){pending.get(m.id)?.(m);pending.delete(m.id)}};
 const call=(method,params={})=>new Promise((r,j)=>{const n=++id,t=setTimeout(()=>j(Error(method+' timeout')),70000);pending.set(n,m=>{clearTimeout(t);m.error?j(Error(JSON.stringify(m.error))):r(m.result)});ws.send(JSON.stringify({id:n,method,params}))});
 const js=async(expression,awaitPromise=false)=>{const r=await call('Runtime.evaluate',{expression,awaitPromise,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value};
 await call('Page.enable');await call('Emulation.setDeviceMetricsOverride',{width:1280,height:720,deviceScaleFactor:1,mobile:false});await call('Page.navigate',{url:'http://127.0.0.1:4197/paradigm-media/sand-source/composition.html'});
 let ready=false;for(let i=0;i<100;i++){ready=await js('window.sandReady===true');if(ready)break;await new Promise(r=>setTimeout(r,100))}if(!ready)throw Error('Scene assets failed to load');
 for(const scene of await js('window.sandScenes')){
  for(const t of [1.7,13,29,34]){await js(`drawSandScene('${scene}',${t})`);const frame=await call('Page.captureScreenshot',{format:'png'});writeFileSync(path.join(out,`${scene}-${t}.png`),Buffer.from(frame.data,'base64'));if(t===29)writeFileSync(path.join(out,`${scene}.png`),Buffer.from(frame.data,'base64'))}
  if(process.argv.includes('--inspect-only'))continue;
  console.log(`Rendering ${scene}...`);const data=await js(`recordSandScene('${scene}')`,true),bytes=Buffer.from(data.split(',')[1],'base64');writeFileSync(path.join(out,`${scene}.mp4`),bytes);console.log(`${scene}: ${bytes.length} bytes`);
 }
 console.log(`Output: ${out}`);
}finally{ws?.close();chrome.kill();server.close()}
