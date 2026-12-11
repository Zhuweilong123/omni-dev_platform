import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const cwd=fileURLToPath(new URL('../',import.meta.url))
const children=[]
let stopping=false
function stop(code=0){if(stopping)return;stopping=true;for(const child of children)child.kill();process.exitCode=code}
process.on('SIGINT',()=>stop())
process.on('SIGTERM',()=>stop())
function launch(command,args){
 const child=spawn(command,args,{cwd,stdio:'inherit',windowsHide:true})
 children.push(child)
 child.on('error',e=>{console.error(e.message);stop(1)})
 child.on('exit',code=>{if(!stopping)stop(code??1)})
 return child
}
// Start the API before Vite, so a busy API port cannot silently use another database.
const api=launch(process.env.PYTHON||'python',['-u','server/forum.py'])
let started=false
for(let i=0;i<40&&!stopping;i++){
 await new Promise(r=>setTimeout(r,150))
 if(api.exitCode!==null)break
 try{const r=await fetch('http://127.0.0.1:8787/api/forum/topics');if(r.ok){started=true;break}}catch{}
}
if(!started){console.error('Forum API could not start on port 8787.');stop(1)}
else if(!stopping)launch(process.execPath,['node_modules/vite/bin/vite.js',...process.argv.slice(2)])
