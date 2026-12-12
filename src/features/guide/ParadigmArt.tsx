import {useEffect,useRef} from 'react'
import {draw,inks} from './paradigmCover'
import {loadAnatomy} from '../workspace/RegionVisual'

type Anatomy=Awaited<ReturnType<typeof loadAnatomy>>
const tau=2*Math.PI
const {sin,cos,exp,pow}=Math

type Cover=HTMLCanvasElement|ImageBitmap
const covers=new Map<string,Promise<Cover>>()
// Use a single short-lived worker for all visible cards. Scrolling through
// duplicates should neither create another worker nor redraw a cached cover.
let painter:Worker|undefined
const jobs=new Map<string,{resolve:(image:ImageBitmap)=>void;reject:()=>void}>()
function offscreen(media:string,parts?:Anatomy){
 if(!painter){
  painter=new Worker(new URL('./cover.worker.ts',import.meta.url),{type:'module'})
  painter.onmessage=({data})=>{
   const job=jobs.get(data.media)
   if(data.image)job?.resolve(data.image)
   else job?.reject()
   jobs.delete(data.media)
   if(!jobs.size){painter?.terminate();painter=undefined}
  }
  painter.onerror=painter.onmessageerror=()=>{
   for(const job of jobs.values())job.reject()
   jobs.clear()
   painter?.terminate();painter=undefined
  }
 }
 return new Promise<ImageBitmap>((resolve,reject)=>{
  painter!.postMessage({media,parts:parts?.map(({points,normals,fold})=>({points,normals,fold}))})
  jobs.set(media,{resolve,reject})
 })
}

function cover(media:string){
 const existing=covers.get(media)
 if(existing)return existing
 const pending=(async()=>{
  const anatomy=media==='mi'?await loadAnatomy():undefined
  if(typeof OffscreenCanvas!=='undefined'){
   try{return await offscreen(media,anatomy)}catch{/* Use the regular canvas below. */}
  }
  const image=document.createElement('canvas')
  image.width=900;image.height=420
  draw(image,media,anatomy)
  return image
 })()
 if(covers.size>=12)covers.delete(covers.keys().next().value!)
 covers.set(media,pending)
 return pending
}

function animateArt(c:CanvasRenderingContext2D,media:string,t:number,parts?:Anatomy){
 const ink=inks[media]??'#94dbff'
 c.save()
 c.setTransform(2,0,0,2,450,210)
 c.globalCompositeOperation='lighter'
 c.strokeStyle=ink
 c.shadowColor=ink
 const light=(x:number,y:number,size:number,amount:number)=>{
  c.globalAlpha=Math.max(0,Math.min(1,amount))
  const fill=c.createRadialGradient(x,y,0,x,y,size)
  fill.addColorStop(0,'#fff');fill.addColorStop(.15,ink);fill.addColorStop(1,ink+'00')
  c.fillStyle=fill
  c.fillRect(x-size,y-size,size*2,size*2)
 }
 function ring(x:number,y:number,r:number,opacity:number){
  c.globalAlpha=opacity;c.beginPath();c.arc(x,y,r,0,tau);c.stroke()
 }
 if(media==='mi'&&parts){
  // Rotate projected anatomy, using the normals and sulcal depth to shade a sparse sample.
  const yaw=.38+.45*sin(t*1.32),a=sin(yaw),b=cos(yaw)
  c.fillStyle=ink
  for(const {points,normals,fold} of parts){
   for(let j=0;j<points.length;j+=24){
    const x=points[j],y=points[j+1],z=points[j+2]
    const depth=b*x+a*z
    const facing=(b*normals[j]+a*normals[j+2])/127
    if(depth<-.12||facing<-.35)continue
    const edge=1-Math.min(1,Math.abs(facing))
    const v=(.15+.55*edge*edge)*(.22+fold[j/3]/255)*(.53+.6*depth)
    c.globalAlpha=Math.min(1,v)
    c.fillRect((a*x-b*z)*50,(-y+.13*depth)*50+5,1.05,1.05)
   }
  }
  for(const [i,x] of [-.28,.2,-.62,.55].entries()){
   const phase=(t*.57+i*.25)%1,px=50*(b*x+a*.8),py=[-43,-27,-20,-49][i]
   light(px,py,19,1-phase);light(px,py,5,1)
   ring(px,py,2+phase*14,.8*(1-phase))
  }
  c.globalAlpha=.4;c.lineWidth=.45
  c.beginPath();c.ellipse(0,-7,133,36,-.29,.32,3.58);c.stroke()
  const u=.32+(t*.32%1)*3.26
  light(127*cos(u)+10*sin(u),-7-38*cos(u)+34*sin(u),6,1)
 }else if(media==='rest'||media==='erp'){
  const rest=media==='rest',head=(t*.38%1)*480-240
  c.shadowBlur=5
  for(let j=0;j<12;j++){
   const v=(j-5.5)/13
   c.lineWidth=j%3===0?.85:.32
   c.globalAlpha=.21+.13*sin(j*4+t)
   c.beginPath()
   for(let x=-203;x<=203;x+=2){
    const u=x-head-v*20
    const y=rest
     ?(sin(x*.041+v*3.7-t*1.85)*30+sin(x*.019-v*2.8+t)*16+sin(x*.072+v*5-t*2)*5)*(.9+.1*cos(x*.05))+v*14
     :v*24-57*exp(-((u/11)**2))+28*exp(-(((u-24)/16)**2))+3*sin(x*.11-t*2)
    c.lineTo(x,y)
   }
   c.stroke()
  }
  if(!rest)light(head,-56,13,.85)
 }else if(media==='ssvep'){
  c.shadowBlur=7;c.lineWidth=.8
  for(let i=0;i<3;i++){
   const k=(t*.41+i/3)%1
   ring(0,0,15+k*70,sin(k*Math.PI)*.8)
  }
  light(54*cos(t*1.4),54*sin(t*1.4),9,.9)
 }else if(media==='lab'){
  for(const [i,[b,n]] of [[0,1],[.42,6],[.85,10],[1.26,14],[1.56,16]].entries()){
   const k=(t*.64+1-i*.13)%1
   for(let j=0;j<n;j++){
    const a=tau*j/n,x=cos(a)*sin(b),y=-cos(b),z=sin(a)*sin(b)
    if(z<-.38&&b>.45)continue
    light(x*89+y*13,y*64-29*z+16,11,(1-k)**3)
   }
  }
 }else if(media==='workbuddy'){
  const p=t*.55%1
  light(-185+240*p,-8,18,.95)
  light(55,-8,25,.6)
  ring(55,-8,10+23*p,1-p)
 }else if(media==='k12'){
  const nodes=[[-65,-26],[-35,-44],[-17,-20],[13,-54],[39,-26],[70,-42],[13,-4],[-3,11]]
  for(let i=0;i<36;i++){
   const k=(t*.42+i*.708)%1,[x,y]=nodes[i%8]
   light(x*k+sin(k*Math.PI+i)*14,45+(y-45)*k,2+i%3,sin(Math.PI*k))
  }
  for(const [i,[x,y]] of nodes.entries()){
   const k=(t*.6+i*.13)%1
   light(x,y,11,1-k)
   if(i===0)continue
   const [px,py]=nodes[i-1]
   c.globalAlpha=1-k;c.lineWidth=.7
   c.beginPath();c.moveTo(px,py);c.lineTo(px+(x-px)*k,py+(y-py)*k);c.stroke()
  }
 }
 c.restore()
}

export function ParadigmArt({media}:{media:string}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const canvas=ref.current!,button=canvas.closest('button')!
  const c=canvas.getContext('2d')
  if(!c)return
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let alive=true,visible=false,hovered=false,focused=false,frame=0,started=0,previous=0
  let image:Cover|undefined,anatomy:Anatomy|undefined
  function paint(time?:number){
   if(!image||!c)return
   c.clearRect(0,0,canvas.width,canvas.height)
   if(time!==undefined&&media==='mi'&&anatomy)c.globalAlpha=0
   c.drawImage(image,0,0)
   c.globalAlpha=1
   if(time!==undefined)animateArt(c,media,time,anatomy)
  }
  function tick(now:number){
   if(now-previous>40){paint((now-started)/1000);previous=now}
   frame=requestAnimationFrame(tick)
  }
  function sync(){
   const play=visible&&!!image&&(hovered||focused)&&!reduce.matches&&!document.hidden
   if(play&&!frame){started=performance.now();frame=requestAnimationFrame(tick)}
   else if(!play&&frame){cancelAnimationFrame(frame);frame=0;paint()}
  }
  function enter(e:PointerEvent){hovered=e.pointerType==='mouse'&&!e.buttons;sync()}
  function leave(){hovered=false;sync()}
  function focus(){focused=button.matches(':focus-visible');sync()}
  function blur(){focused=false;sync()}
  let loading=false
  function prepare(){
   if(loading)return
   loading=true
   cover(media).then(async source=>{
    if(media==='mi')anatomy=await loadAnatomy()
    if(alive){image=source;paint();sync()}
   }).catch(()=>{covers.delete(media);if(alive)draw(canvas,'rest')})
  }
  const observer=new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting
   if(visible)prepare()
   sync()
  },{rootMargin:'140px'})
  observer.observe(canvas)
  button.addEventListener('pointerenter',enter)
  button.addEventListener('pointerleave',leave)
  button.addEventListener('pointerdown',leave)
  button.addEventListener('focus',focus)
  button.addEventListener('blur',blur)
  document.addEventListener('visibilitychange',sync)
  reduce.addEventListener('change',sync)
  return ()=>{
   alive=false;observer.disconnect();cancelAnimationFrame(frame)
   button.removeEventListener('pointerenter',enter)
   button.removeEventListener('pointerleave',leave)
   button.removeEventListener('pointerdown',leave)
   button.removeEventListener('focus',focus)
   button.removeEventListener('blur',blur)
   document.removeEventListener('visibilitychange',sync)
   reduce.removeEventListener('change',sync)
  }
 },[media])
 return <canvas ref={ref} width="900" height="420" aria-hidden="true"/>
}
