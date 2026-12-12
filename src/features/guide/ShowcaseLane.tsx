import {useLayoutEffect,useRef,useState,type ReactNode} from 'react'

type LaneProps={
 items:number[]
 reverse:boolean
 running:boolean
 renderCard:(index:number,tabIndex:number)=>ReactNode
}

const wrap=(value:number,size:number)=>((value%size)+size)%size

// Keep one spare slot on each side. Only crossing a slot boundary needs a React update.
export function ShowcaseLane({items,reverse,running,renderCard}:LaneProps){
 const lane=useRef<HTMLDivElement>(null)
 const track=useRef<HTMLDivElement>(null)
 const [range,setRange]=useState({first:0,count:0})
 const motion=useRef({stride:1,offset:0,first:0,count:0,drag:null as null|{id:number,x:number,y:number},moved:false})
 function position(){
  const state=motion.current
  const first=Math.floor(-state.offset)-1
  track.current!.style.transform='translate3d('+state.offset*state.stride+'px,0,0)'
  if(first!==state.first){
   state.first=first
   setRange({first,count:state.count})
  }
 }
 useLayoutEffect(()=>{
  const el=lane.current!,state=motion.current
  function resize(){
   const width=el.clientWidth
   if(!width)return
   const stride=width<640?Math.max(254,width*.8):Math.min(530,Math.max(326,width*.315))
   const centered=width/stride
   const count=Math.ceil(centered)+3
   const focused=el.querySelector(':focus-visible')?.closest<HTMLElement>('[data-slot]')
   if(focused)state.offset=(centered-1)/2-Number(focused.dataset.slot)
   else if(!state.count){
    const shift=centered>2.5?(reverse?-.43:.04):(reverse ? .08 : -.08)
    state.offset=(centered-(centered>2.5?3:1))*.5+shift
   }
   state.count=count
   state.stride=stride
   el.style.setProperty('--stride',stride+'px')
   position()
   setRange({first:state.first,count})
  }
  resize()
  const observer=new ResizeObserver(resize)
  observer.observe(el)
  return ()=>observer.disconnect()
 },[reverse])
 useLayoutEffect(()=>{
  if(!running)return
  const state=motion.current
  let previous=performance.now(),animation=0
  function tick(now:number){
   const dt=Math.min(.05,(now-previous)/1000)
   previous=now
   if(!state.drag){
    state.offset+=(reverse?1:-1)*dt*Math.min(31,state.stride*.077)/state.stride
    position()
   }
   animation=requestAnimationFrame(tick)
  }
  animation=requestAnimationFrame(tick)
  return ()=>cancelAnimationFrame(animation)
 },[running,reverse])
 function center(slot:number){
  const state=motion.current
  state.offset=(lane.current!.clientWidth/state.stride-1)/2-slot
  position()
 }
 return <div className="showcaseLane" ref={lane}
  onPointerDown={event=>{
   if(event.button!==0||!event.isPrimary)return
   const state=motion.current
   state.moved=false
   state.drag={id:event.pointerId,x:event.clientX,y:event.clientY}
  }}
  onPointerMove={event=>{
   const state=motion.current,drag=state.drag
   if(!drag||drag.id!==event.pointerId)return
   const dx=event.clientX-drag.x
   if(!state.moved){
    if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(event.clientY-drag.y))return
    event.currentTarget.setPointerCapture(event.pointerId)
    event.currentTarget.dataset.dragging='true'
    state.moved=true
   }
   state.offset+=dx/state.stride
   drag.x=event.clientX
   position()
  }}
  onPointerLeave={()=>{if(!motion.current.moved)motion.current.drag=null}}
  onLostPointerCapture={event=>{if(event.target===event.currentTarget){motion.current.drag=null;delete event.currentTarget.dataset.dragging}}}
  onPointerUp={event=>{motion.current.drag=null;delete event.currentTarget.dataset.dragging}}
  onPointerCancel={event=>{motion.current.drag=null;delete event.currentTarget.dataset.dragging}}
  onClickCapture={event=>{if(motion.current.moved&&event.detail!==0){event.preventDefault();event.stopPropagation()}}}
  onFocus={event=>{
   if(!event.target.matches(':focus-visible'))return
   const slot=event.target.closest<HTMLElement>('[data-slot]')
   if(slot)center(Number(slot.dataset.slot))
  }}
  onKeyDown={event=>{
   const slot=event.target instanceof HTMLElement?event.target.closest<HTMLElement>('[data-slot]'):null
   if(!slot||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return
   event.preventDefault()
   const n=Number(slot.dataset.slot)
   const next=event.key==='ArrowRight'?n+1:n-1
   const target=event.key==='ArrowLeft'||event.key==='ArrowRight'
    ?lane.current?.querySelector<HTMLButtonElement>('[data-slot="'+next+'"] button')
    :lane.current?.parentElement?.querySelector<HTMLButtonElement>('.showcaseLane:nth-child('+(reverse?1:2)+') button[tabindex="0"]')
   target?.focus({preventScroll:true})
  }}>
  <div className="showcaseTrack" ref={track}>
   {Array.from({length:range.count},(_,i)=>{
    const slot=range.first+i
    const index=items[wrap(slot,items.length)]
    return <div key={slot} data-slot={slot} className="showcaseSlot" style={{left:'calc('+slot+' * var(--stride))'}}>
     {renderCard(index,i===Math.floor((range.count-1)/2)?0:-1)}
    </div>
   })}
  </div>
 </div>
}
