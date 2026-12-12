import {useEffect,useRef,useState} from 'react'
import * as T from 'three'
import {loadAnatomy} from '../workspace/RegionVisual'
import {laneFeedback,type FeedbackCommand} from './laneFeedback'
import {decodingCloud} from './decodingCloud'
import {taskFlow} from './TaskFlow'
import {loadSurface,type SurfaceData} from './surfaceCache'
import {renderScale} from './renderScale'
import {useSurfacePicking} from './surfacePicking'
import {createBrainMaterial} from './brainMaterial'

type View={index:number;side:number;preview:number;network:number[];reset:number;chapter:number;stage:number;command:FeedbackCommand;sequence:number;onSelect:(index:number,side:number)=>void}
// Use the same point buffers during the transition, with a second target per point.
function carPoints(length:number,seed:number){
 const points=new Float32Array(length)
 const random=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 for(let j=0;j<length;j+=3){
  const side=random()<.5?-1:1, part=random(),u=random(),v=random()
  let x,y,z
  if(part<.32){
   const angle=u*Math.PI*2,radius=v<.48?.32:v<.65?.19:Math.sqrt(random())*.31
   x=(random()<.5?-1:1)*1.04+radius*Math.cos(angle)
   y=-.32+radius*Math.sin(angle)
   z=side*(.63+(v<.48?.2*random():.2))
  }else if(part<.6){
   // Sloping windscreen, roof and rear pillars.
   x=-1.19+u*2.05
   const h=Math.min(1,u*3.6,(1-u)*3.2)
   y=.11+.53*h*(v<.64?1:random())
   z=side*(.65-.17*h)*(v<.64?random():1)
  }else if(part<.67){
   x=side*1.67
   y=-.04-v*.44
   z=(u-.5)*1.16
   if(Math.abs(z)>.28&&v<.17)x+=side*.025
  }else{
   x=(u-.5)*3.34
   const top=.13-.17*Math.pow(Math.abs(x)/1.67,5)
   y=v<.42?top:v<.87?top-random()*.44:top-.44
   z=side*(.73-.15*Math.pow(Math.abs(x)/1.67,6))*(v<.42?random():1)
   if(Math.abs(Math.abs(x)-1.04)<.34&&y<-.03)y=-.03
  }
  points[j]=x;points[j+1]=y;points[j+2]=z
 }
 return points
}
function obsidianModel(data:SurfaceData,group:T.Group){
 const {positions,indices,normals,bend,regionOfFace,regionOfVertex,parcels}=data
 const shell=new T.BufferGeometry(),accents=new T.BufferGeometry()
 shell.setAttribute('position',new T.BufferAttribute(positions,3))
 shell.setAttribute('normal',new T.BufferAttribute(normals,3))
 shell.setAttribute('bend',new T.BufferAttribute(bend,1))
 shell.setAttribute('parcel',new T.BufferAttribute(regionOfVertex,1))
 shell.setIndex(new T.BufferAttribute(indices,1))
 accents.setAttribute('position',new T.BufferAttribute(data.accents.points,3))
 accents.setAttribute('normal',new T.BufferAttribute(data.accents.directions,3))
 const material=createBrainMaterial()
 const vehicle=new T.Points(accents,material.specks)
 const feedback=laneFeedback(group,vehicle)
 accents.setAttribute('vehicle',new T.BufferAttribute(carPoints(accents.getAttribute('position').count*3,42),3))
 const surface=new T.Mesh(shell,material.skin)
 useSurfacePicking(surface,positions,indices,parcels.map(p=>p.cells))
 group.add(surface,vehicle)
 const ray=new T.Raycaster()
 const centers=[[.82,.42,.88],[.76,.72,-.57],[1,-.35,.06],[.57,-.11,-1.24],[.49,-.86,-.78],[0,-.85,-.28]]
 let overlay:ReturnType<typeof decodingCloud>|undefined
 let selected='',start=0,clickPoint:T.Vector3|undefined
 function pick(cursor:T.Vector2,camera:T.Camera,onSelect:View['onSelect']){
  ray.setFromCamera(cursor,camera)
  const hit=ray.intersectObject(surface,false)[0]
  if(hit?.faceIndex==null)return
  clickPoint=group.worldToLocal(hit.point)
  onSelect(regionOfFace[hit.faceIndex],clickPoint.x<0?-1:1)
 }
 function update(view:View,now:number,rate:number,reduce:boolean,cursor:T.Vector2){
  const {chapter,index,side,preview}=view
  const key=[chapter,index,side,view.stage].join('/')
  if(key!==selected||clickPoint){
   material.previous.value=chapter<2?material.region.value:-1
   start=now
   selected=key
   const [x,y,z]=centers[index]
   material.origin.value.set(x*side,y,z)
   if(clickPoint)material.origin.value.copy(clickPoint)
   clickPoint=undefined
  }
  material.region.value=chapter<2?index:-1
  const activeStep=view.network.indexOf(index)
  const trail=material.trail.value
  trail.fill(0)
  for(let i=0;i<activeStep;i++)trail[view.network[i]]=.28
  material.hemisphere.value=chapter===0?side:0
  material.hovered.value=chapter===0&&preview!==index?preview:-1
  material.progress.value=chapter>=2?0:reduce?1:Math.min(1,(now-start)/620)
  material.pointer.value.copy(cursor)
  material.touch.value=chapter===0&&Math.abs(cursor.x)<=1?1:0
  const decoding=chapter===2
  const age=reduce?2.4:(now-start)/1000
  const intro=Math.min(1,age/1.18)
  const mini=decoding&&view.stage===4
  const motion=feedback.update(mini,now,reduce,material.scale.value,view.command,view.sequence)
  material.mini.value=motion.strength
  material.turn.value=motion.turn
  const count=accents.getAttribute('position').count
  accents.setDrawRange(0,Math.round(count*(1-.84*motion.strength)))
  const goal=chapter===3||mini?1:0
  material.neuralTime.value=age
  material.neuralStrength.value=decoding?[1,.23,.06,0,0][view.stage]:0
  material.dim.value=decoding?[0,.12,.34,.53,0][view.stage]:0
  if(decoding&&!mini&&view.stage>0&&!overlay){
   overlay=decodingCloud(data.accents.points,material.scale)
   group.add(overlay.cloud)
  }
  if(overlay){
   overlay.cloud.visible=decoding&&!mini&&view.stage>0
   overlay.cloud.scale.x=view.stage===3?-side:1
   overlay.cloud.scale.z=view.stage===3?-side:1
   overlay.uniforms.stage.value=view.stage
   overlay.uniforms.time.value=age
   overlay.uniforms.intro.value=intro
  }
  material.morph.value+=(goal-material.morph.value)*(reduce?1:rate*.44)
  surface.visible=material.morph.value<.25
  return motion.moving||(decoding&&!reduce)||(chapter<2&&material.progress.value<1)||Math.abs(goal-material.morph.value)>.001
 }
 function dispose(){
  feedback.dispose()
  overlay?.dispose()
  shell.dispose();accents.dispose();material.skin.dispose();material.specks.dispose()
 }
 return {material,pick,update,dispose}
}

export function AtlasCloud(props:View){
 const host=useRef<HTMLDivElement>(null), view=useRef(props)
 const [error,setError]=useState(false),[attempt,retry]=useState(0)
 view.current=props
 useEffect(()=>{
  const el=host.current!
  let closed=false, frame=0, dispose=()=>{}
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  Promise.all([loadAnatomy(),loadSurface()]).then(([parts,data])=>{
   if(closed)return
   const renderer=new T.WebGLRenderer({alpha:true,antialias:devicePixelRatio<1.4})
   const camera=new T.PerspectiveCamera(36,1,.1,30), scene=new T.Scene(), group=new T.Group()
   scene.add(group)
   const model=obsidianModel(data,group)
   const cursor=new T.Vector2(5,5)
   el.appendChild(renderer.domElement)
   let dirty=true,previous='',last=-100,drag=false,x=0,y=0,yaw=0,pitch=0
   const invalidate=()=>{dirty=true}
   reduced.addEventListener('change',invalidate)
   let route:ReturnType<typeof taskFlow>|undefined,routeKey='',focus=-1,elapsed=0,flowing=false
   function clearRoute(){
    if(!route)return
    group.remove(route)
    route.geometry.dispose()
    route.material.dispose()
    route=undefined
   }
   const quality=renderScale(1.65)
   function setRatio(ratio:number){
    renderer.setPixelRatio(ratio)
    model.material.scale.value=ratio*Math.max(.55,Math.min(1.4,Math.min(el.clientHeight,el.clientWidth*.85)/660))
    dirty=true
   }
   const resize=new ResizeObserver(()=>{
    const w=el.clientWidth,h=el.clientHeight
    if(!w||!h)return
    setRatio(quality.resize(w,h,devicePixelRatio))
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    camera.position.z=Math.max(5.88,6.6/camera.aspect)
    camera.updateProjectionMatrix()
    model.material.aspect.value=camera.aspect
    dirty=true
   })
   resize.observe(el)
   let travel=0,previousHover=-1,animating=false,rotating=false,previousStep=-1
   el.onpointerdown=e=>{drag=true;travel=0;x=e.clientX;y=e.clientY;el.setPointerCapture(e.pointerId)}
   function locate(e:PointerEvent){
    const box=el.getBoundingClientRect()
    cursor.set(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height)
    dirty=true
   }
   el.onpointerup=e=>{
    if(drag&&travel<5&&view.current.chapter===0){
     locate(e)
     model.pick(cursor,camera,view.current.onSelect)
     if(e.pointerType!=='mouse')cursor.set(5,5)
    }
    drag=false
   }
   el.onpointermove=e=>{
    if(e.pointerType==='mouse')locate(e)
    if(!drag)return
    travel+=Math.hypot(e.clientX-x,e.clientY-y)
    yaw+=(e.clientX-x)*.009
    pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-y)*.009))
    x=e.clientX;y=e.clientY;dirty=true
   }
   el.onlostpointercapture=el.onpointercancel=()=>{drag=false}
   el.onpointerleave=()=>{cursor.set(5,5);dirty=true}
   function draw(now:number){
    frame=requestAnimationFrame(draw)
    const {index,side,preview,network,reset,chapter,stage}=view.current
    if(previousHover!==preview){previousHover=preview;dirty=true}
    const key=[chapter===1?'task':index,side,reset,chapter,stage,view.current.sequence].join('/')
    const changed=previous!==key
    if(now-last<15||document.hidden)return
    const nextRoute=chapter===1?side+':'+network.join(','):''
    if(routeKey!==nextRoute){
     clearRoute()
     routeKey=nextRoute
     focus=-1;flowing=false
     if(nextRoute){
      route=taskFlow(parts,network,side)
      group.add(route)
     }
     dirty=true
    }
    if(!dirty&&!changed&&!animating&&!rotating&&!flowing&&previousStep===index)return
    previousStep=index
    const ratio=quality.sample(now-last)
    if(ratio!==undefined)setRatio(ratio)
    if(route&&(flowing||focus!==network.indexOf(index)||dirty)){
     const uniforms=route.material.uniforms
     const next=network.indexOf(index)
     if(focus!==next){
      uniforms.reverse.value=focus===next+1?1:0
      elapsed=focus<0&&next>0?880:0;focus=next;dirty=true
     }else if(flowing)elapsed+=Math.min(120,now-last)
     uniforms.step.value=next
     uniforms.phase.value=reduced.matches?1:Math.min(1,elapsed/880)
     flowing=uniforms.phase.value<1
     dirty=true
     uniforms.scale.value=model.material.scale.value
    }
    if(changed){
     yaw=chapter===3?-.49:(chapter===1?1.55:[1.15,1.78,1.5,2.02,2.22,1.1][index])*(side===1?-1:1)
     pitch=chapter===3?.3:chapter===1?.16:[.12,.52,.02,.13,-.48,-.94][index]
     if(chapter===2){
      yaw=stage===4?-.74:[1.18,1.22,1.44,1.57][stage]*(side===1?-1:1)
      pitch=[.25,.52,.22,.09,.46][stage]
     }
     if(!previous)group.rotation.set(pitch,yaw,0)
     previous=key
    }
    const rate=reduced.matches||drag?1:1-Math.exp(-Math.min(80,now-last)/160)
    last=now
    const delta=yaw+model.material.turn.value*.25-group.rotation.y
    group.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*rate
    group.rotation.x+=(pitch-group.rotation.x)*rate
    animating=model.update(view.current,now,rate,reduced.matches,cursor)
    rotating=Math.abs(Math.sin(delta/2))>.0005||Math.abs(pitch-group.rotation.x)>.001
    renderer.render(scene,camera)
    dirty=false
   }
   frame=requestAnimationFrame(draw)
   dispose=()=>{
    cancelAnimationFrame(frame);resize.disconnect()
    reduced.removeEventListener('change',invalidate)
    clearRoute()
    model.dispose()
    el.onpointerleave=null
    el.onpointerdown=el.onpointermove=el.onpointerup=el.onlostpointercapture=el.onpointercancel=null
    renderer.dispose();renderer.domElement.remove()
   }
  }).catch(()=>{if(!closed)setError(true)})
  return ()=>{closed=true;dispose()}
 },[attempt])
 return <div className="avCloud" ref={host} role="img" aria-label={props.chapter===2&&props.stage===4?"模拟指令驱动的粒子车":props.chapter===3?"三维粒子小车，拖动旋转":"脑区三维点云，拖动旋转"}>{error&&<button onClick={()=>{setError(false);retry(n=>n+1)}}>重新加载模型</button>}</div>
}
