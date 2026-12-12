import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {advance,wheelSteps} from './brainSteps'
import {groups} from '../atlas/regions'
import {resourceEntry} from '../workspace/resources'
import {MiniBrain} from '../atlas/MiniBrain'
import {anatomy,scenes,pipeline} from './BrainGuide'
import {commands} from './laneFeedback'
import {AtlasCloud} from './AtlasCloud'
import './brainV2.css'

const chapters=['脑区图谱','脑区协作','信号解码','开始项目']
const decodingHints=['光脉冲示意群体活动','光点示意电极位置','橙色为含噪信号，青色为处理后信号','橙色节点表示预测类别','点选指令，观察对应动作']
function SignalPath(){
 return <svg className="avWave" viewBox="0 0 1000 48" preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id="avPulse"><stop stopColor="#79caff" stopOpacity="0"/><stop offset=".86" stopColor="#8cdaff"/><stop offset="1" stopColor="var(--accent)"/></linearGradient></defs>
  <path id="avLine" d={'M0 24 '+Array.from({length:5},(_,i)=>`h60 q6 -5 12 0 t12 0 l7 -10 7 27 7 -37 7 26 8 -6 q8 -6 16 0 t16 0 H${(i+1)*200}`).join(' ')}/>
  <use href="#avLine" stroke="url(#avPulse)" strokeDasharray="120 1100"/>
 </svg>
}
export function BrainV2({entry}:{entry?:string}){
 const [position,setPosition]=useState({chapter:0,offset:0})
 const {chapter,offset}=position
 const [side,setSide]=useState(-1),[preview,hover]=useState(-1),[reset,setReset]=useState(0)
 const [scene,pick]=useState(0)
 const [paused,pause]=useState(true)
 const feedback=chapter===2&&offset===4
 const [output,emit]=useState({index:0,sequence:0})
 const [hold,setHold]=useState(false)
 const [cycling,cycle]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches)
 const command=commands[output.index]
 useLayoutEffect(()=>{
  if(!feedback)return
  setHold(false)
  emit(prev=>({index:0,sequence:prev.sequence+1}))
 },[feedback])
 useEffect(()=>{
  if(!feedback||hold||!cycling)return
  const timer=setInterval(()=>{
   if(!document.hidden)emit(prev=>({index:(prev.index+1)%commands.length,sequence:prev.sequence+1}))
  },2500)
  return ()=>clearInterval(timer)
 },[feedback,hold,cycling,output.sequence])
 const [more,expand]=useState(false)
 const viewport=useRef<HTMLDivElement>(null)
 const steps=scenes[scene].steps
 const lengths=[groups.length,steps.length,pipeline.length,1]
 const index=chapter===0?offset:0,step=chapter===1?offset:0,stage=chapter===2?offset:0
 function go(chapter:number,offset=0){
  pause(true)
  setPosition({chapter,offset})
 }
 useLayoutEffect(()=>{
  const regionIndex=groups.findIndex(g=>g.id===entry?.replace(/^(left|right)-/,''))
  if(regionIndex>=0){
   setSide(entry?.startsWith('right-')?1:-1)
   go(0,regionIndex)
  }else if(entry==='feedback')go(2,4)
  else go(entry==='launch'?3:entry==='decoding'?2:entry==='network'?1:0)
 },[entry])
 useLayoutEffect(()=>{
  expand(false);hover(-1)
  viewport.current!.scrollTop=0
 },[chapter,offset,scene])
 useEffect(()=>{
  const el=viewport.current!
  const filter=wheelSteps()
  function move(direction:number){
   pause(true)
   setPosition(p=>advance(p,direction,lengths))
  }
  function scrollable(delta:number){
   return delta<0?el.scrollTop>1:el.scrollHeight-el.scrollTop-el.clientHeight>1
  }
  function wheel(e:WheelEvent){
   if(e.ctrlKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
   const direction=filter(e.deltaY,e.deltaMode,e.timeStamp)
   if(scrollable(e.deltaY))return
   e.preventDefault()
   if(direction)move(direction)
  }
  function key(e:KeyboardEvent){
   if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.defaultPrevented)return
   const direction=['ArrowDown','ArrowRight','PageDown'].includes(e.key)?1:['ArrowUp','ArrowLeft','PageUp'].includes(e.key)?-1:0
   if(!direction||scrollable(direction))return
   e.preventDefault()
   if(!e.repeat)move(direction)
  }
  let touch:Touch|null=null,top=0
  function start(e:TouchEvent){
   top=el.scrollTop
   touch=e.touches.length===1&&!(e.target as Element).closest('.avCloud')?e.touches[0]:null
  }
  function cancel(){touch=null}
  function end(e:TouchEvent){
   if(!touch)return
   const {clientX,clientY}=e.changedTouches[0]
   const dy=touch.clientY-clientY,dx=touch.clientX-clientX
   touch=null
   if(Math.abs(dy)>Math.max(42,Math.abs(dx)*1.35)&&Math.abs(top-el.scrollTop)<2&&!scrollable(dy))move(Math.sign(dy))
  }
  el.addEventListener('wheel',wheel,{passive:false})
  el.addEventListener('touchstart',start,{passive:true})
  el.addEventListener('touchend',end)
  el.addEventListener('touchcancel',cancel)
  window.addEventListener('keydown',key)
  return ()=>{
   el.removeEventListener('wheel',wheel)
   el.removeEventListener('touchstart',start)
   el.removeEventListener('touchend',end)
   el.removeEventListener('touchcancel',cancel)
   window.removeEventListener('keydown',key)
  }
 },[steps.length])
 useEffect(()=>{
  if(feedback||paused||chapter===0||chapter===3)return
  const id=setInterval(()=>{
   if(!document.hidden)setPosition(p=>({...p,offset:(p.offset+1)%lengths[p.chapter]}))
  },chapter===1?3300:4500)
  return ()=>clearInterval(id)
 },[chapter,paused,scene,feedback])
 const current=chapter===0?index:chapter===1?steps[step].region:0
 const g=groups[current],a=anatomy[current]
 const resource=resourceEntry((index<4?(side<0?'left-':'right-'):'')+g.id)
 return <main className="avStory"><div className="avViewport" ref={viewport} data-scene={chapter} data-feedback={feedback} data-paused={paused}>
  <div className="avProgress" aria-hidden="true" style={{transform:'scaleX('+((chapter+offset/lengths[chapter])/3)+')'}}/>
  <div className="avRail" role="group" aria-label="章节进度">{chapters.map((label,i)=><button key={label} onClick={()=>go(i)} aria-current={chapter===i?'step':undefined}>
   <span>{label}{chapter===i&&lengths[i]>1?'　'+(offset+1)+' / '+lengths[i]:''}</span><i/>
  </button>)}</div>
  <div className="avTop">
   <a className="brand" href="#/atlas"><i>∿</i>脑域 <strong>Atlas</strong></a>
   <nav aria-label="探索大脑">{chapters.map((label,i)=><button key={label} aria-current={chapter===i?'step':undefined} onClick={()=>go(i)}>{label}</button>)}</nav>
   <div className="avForum"><a href="#/docs">开发者文档</a>　<a href="#/forum">开发者论坛 ↗</a></div>
  </div>
  <div className="avStage">
   <div className="avModel">
    <AtlasCloud onSelect={(i,s)=>{go(0,i);if(i<4)setSide(s)}} index={current} side={side} preview={preview} network={chapter===1?steps.map(s=>s.region):[]} reset={reset} chapter={chapter} stage={stage} command={command.code} sequence={output.sequence}/>
    {feedback&&<div className="avResults" onPointerEnter={e=>{if(e.pointerType==='mouse')setHold(true)}} onPointerLeave={()=>setHold(false)}>
     <div className="avReadout"><span>模拟解码输出</span><strong key={output.sequence}>{command.code}</strong><span>模拟置信度 {command.confidence.toFixed(1)}%</span></div>
     <div className="avCommands" role="group" aria-label="模拟解码指令">{commands.map((item,i)=>
      <button key={item.code} aria-pressed={output.index===i} onClick={()=>emit(prev=>({index:i,sequence:prev.sequence+1}))}>
       <b aria-hidden="true">{item.symbol}</b>{item.label}
      </button>)}</div>
    </div>}
    {chapter<3&&!feedback&&<div className="avControls">{!chapter&&index<4?<>{[-1,1].map(n=><button key={n} aria-pressed={side===n} onClick={()=>setSide(n)}>{n<0?'左':'右'}半球</button>)}</>:null}
     <button onClick={()=>setReset(n=>n+1)}>↺ 重置视角</button></div>}
   </div>
   <div className="avCopy" key={chapter===0?index:chapter+10} aria-live="polite">
    {chapter===0?<><small>0{index+1}　/　06　 ·　 {g.english}</small>
     <h1>{g.name}</h1><h2>{a.verb}</h2>
     <p>{a.detail.split('。')[0]}。</p>
     <div className="avLinks"><a href={resource}>探索{index<4?side<0?'左':'右':''}{g.name}资源 ↗</a><button aria-expanded={more} onClick={()=>expand(!more)}>研究关联 {more?'−':'+'}</button></div>
     {more&&<p className="avMore">{a.connection}</p>}</>:
     chapter===1?<><small>02　/　NETWORK　·　{step+1} / {steps.length}</small><h1>脑区协作</h1>
      <div className="avScenes">{scenes.map((s,i)=><button key={i} aria-pressed={i===scene} onClick={()=>{pick(i);go(1)}}>{s.name}</button>)}</div>
      <h2 key={step}>{g.name} · {steps[step].title}</h2><p>{steps[step].text}</p></>:
     chapter===2?<><small>03　/　DECODING　·　{stage+1} / {pipeline.length}</small><h1>从脑电到指令</h1><h2 key={stage}>{pipeline[stage].title}</h2><p>{pipeline[stage].text}</p><div className="avHint" key={stage+10}>{decodingHints[stage]}</div><a href="#/guide/brain/lab">打开信号实验 →</a></>:
     <><small>04　/　FIRST PROJECT</small><h1>让意念驱动小车</h1><h2>运动想象 · 左手与右手</h2>
      <p>从一段真实脑电数据出发，检验模型对左右手运动想象的预测，再用结果控制小车转向。</p>
      <a className="avLaunch" href="#/guide/brain/project">开始项目 →</a></>}
   </div>
  </div>
  <div className="avBottom">
   {chapter===3?<div className="avRoute">{['认识数据','本地运行','检验结果','驱动小车','交付项目'].map((name,i)=><span key={name}><b>0{i+1}</b>{name}</span>)}</div>:chapter===0?<div className="avRegions" role="group" aria-label="选择脑区" onMouseLeave={()=>hover(-1)}>{groups.map((group,i)=><button key={i} aria-pressed={index===i} onMouseEnter={()=>hover(i)} onFocus={()=>hover(i)} onBlur={()=>hover(-1)} onClick={()=>{go(0,i);setReset(n=>n+1)}}><MiniBrain index={i}/>{group.name}</button>)}</div>:
   <div className="avSequence"><SignalPath/>{(chapter===1?steps.map(s=>s.title):pipeline.map(s=>s.name)).map((label,i)=><button key={i} aria-pressed={i===(chapter===1?step:stage)} onClick={()=>{go(chapter,i)}}><i/>{label}</button>)}</div>}
   <div className="avFoot"><span>{['滚轮切换脑区 · 拖动旋转','路径示意 · 脑区可并行活动并相互反馈','模拟信号 · 非实时采集','公开数据回放 · 无需连接设备'][chapter]}</span>
    {feedback?<button onClick={()=>cycle(!cycling)}>{cycling?'Ⅱ 暂停轮播':'▷ 指令轮播'}</button>:chapter>0&&chapter<3&&<button onClick={()=>pause(!paused)}>{paused?'▷ 自动播放':'Ⅱ 暂停'}</button>}
   {chapter<3?<button onClick={()=>go(chapter+1)}>↓　{chapters[chapter+1]}</button>:<button onClick={()=>go(0)}>↑　回到图谱</button>}</div>
  </div>
 </div></main>
}
