import { createFlow } from '../../paradigm-media/sand-source/flow.js'
import { scenes } from '../../paradigm-media/sand-source/scenes.js'
const scene = scenes['k12-setup']
const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d')
const sheet = new Image()
sheet.src = '../../paradigm-media/sand-source/classroom-elements.png'
await sheet.decode()
const form=createFlow(sheet,'classroom/0')
const clamp = x => Math.min(1,Math.max(0,x))
function smooth(x){
  x = clamp(x)
  return x*x*(3-2*x)
}
function draw(t){
  ctx.fillStyle='#000'
  ctx.fillRect(0,0,1280,720)
  const dock=smooth((t-3.65)/.92), room=smooth((t-4.62)/.78)
  const monitor=scene.items[0], width=650+(monitor.w-650)*dock
  ctx.save()
  ctx.translate(640+(monitor.x-640)*dock,350+(monitor.y-350)*dock)
  ctx.scale(width/512,width/512)
  ctx.translate(-256,-256)
  if(t<3.65) form(ctx,t)
  else ctx.drawImage(sheet,0,0,512,512,0,0,512,512)
  ctx.restore()
  ctx.save()
  ctx.globalAlpha=room
  for(const {cell,x,y,w} of scene.items.slice(1)){
    ctx.drawImage(sheet,cell%3*512,Math.floor(cell/3)*512,512,512,x-w/2,y-w/2,w,w)
  }
  ctx.restore()
  ctx.fillStyle='#d7b57c'
  ctx.font='16px system-ui'
  ctx.fillText('K12    /    01',52,53)
  ctx.fillStyle='#f0e0c1'
  ctx.font='30px "Microsoft YaHei", sans-serif'
  ctx.fillText(room>.5?'课堂布置':'教学大屏',50,98)
}
const slider=document.querySelector('input'), clock=document.querySelector('output')
const play=document.querySelector('#play'), again=document.querySelector('#again')
let running=false, start=0, frame=0
function seek(t){
  draw(t)
  slider.value=t
  clock.value=t.toFixed(1)+' / 7.0'
}
function tick(now){
  seek(Math.max(0,now-start)/1000%7)
  frame=requestAnimationFrame(tick)
}
function toggle(next){
  cancelAnimationFrame(frame)
  running=next
  play.textContent=running?'暂停':'播放'
  if(running){
    start=performance.now()-Number(slider.value)*1000
    frame=requestAnimationFrame(tick)
  }
}
play.onclick=()=>toggle(!running)
again.onclick=()=>{seek(0);toggle(true)}
slider.oninput=()=>{toggle(false);seek(Number(slider.value))}
window.previewSand=t=>{toggle(false);seek(t)}
if(matchMedia('(prefers-reduced-motion: reduce)').matches) window.previewSand(3.45)
else toggle(true)
