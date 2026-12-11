import {useEffect,useRef,useState} from 'react'
import {Paradigms} from './Paradigms'

import {BeginnerExperience} from './BeginnerExperience'
import {DeviceGuide} from './DeviceGuide'
import {BrainGuide} from './BrainGuide'
import './guide.css'

export const chapters={brain:'探索大脑',paradigms:'脑电采集范式',start:'新手模式',devices:'脑电设备'}
export type Chapter=keyof typeof chapters
const subtitles={
  brain:'从一项日常活动出发，认识参与其中的脑区，再进入对应的开发资源。',
  paradigms:'把研究问题拆成任务、事件和观察指标。选择一个范式，查看它如何产生一条可分析的记录。',
  start:'从采样概念到干扰识别，动手完成一个脑电小实验，再迈向真实数据、设备与模型。',
  devices:'了解全域智能的脑电采集系统与配套硬件，比较关键参数，整理一份可以带到采集现场的准备记录。'
}
function ChapterNavigation({chapter}:{chapter:Chapter}){
 return <nav id="guideChapters" aria-label="开发者导引"><h2>开发者导引</h2>{Object.entries(chapters).map(([key,name],i)=><a key={key} aria-current={chapter===key?'page':undefined} href={'#/guide/'+key}><small>0{i+1}</small>{name}</a>)}</nav>
}

function EdgeNavigation(){
 const [open,setOpen]=useState(false)
 const trigger=useRef<HTMLButtonElement>(null)
 const panel=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  if(!open)return
  function dismiss(event:PointerEvent){
   if(!panel.current?.contains(event.target as Node))setOpen(false)
  }
  function onKey(event:KeyboardEvent){
   if(event.key==='Escape'){
    if(panel.current?.contains(document.activeElement))trigger.current?.focus()
    setOpen(false)
   }
  }
  document.addEventListener('pointerdown',dismiss)
  document.addEventListener('keydown',onKey)
  return ()=>{document.removeEventListener('pointerdown',dismiss);document.removeEventListener('keydown',onKey)}
 },[open])
 return <div ref={panel} className="chapterEdge" data-open={open}
  onPointerEnter={event=>{if(event.pointerType==='mouse')setOpen(true)}}
  onPointerLeave={event=>{if(event.pointerType==='mouse'&&!panel.current?.querySelector(':focus-visible'))setOpen(false)}}
  onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false)}}>
  <button ref={trigger} type="button" className="chapterHandle" aria-expanded={open} aria-controls="guideChapters"
   aria-label={open?'收起开发者导引':'展开开发者导引'} onClick={()=>setOpen(value=>!value)}>{open?'‹':'›'}</button>
  <div className="chapterDrawer" hidden={!open}><ChapterNavigation chapter="paradigms"/></div>
 </div>
}

export function GuidePage({chapter,beginnerProject=false}:{chapter:Chapter;beginnerProject?:boolean}){
 return <main data-chapter={chapter} className={"guideBook "+(chapter==='brain'?'brainGuidePage':chapter==='paradigms'?'paradigmGuidePage':chapter==='start'?'signalStudioPage':'')}><div className="guideInner"><a className="guideBack" href="#/atlas">← 返回脑区图谱</a><div className="guideLayout">{chapter==='paradigms'?<EdgeNavigation/>:<ChapterNavigation chapter={chapter}/>}<div className="guideBody">{chapter!=='brain'&&<><h1>{chapters[chapter]}</h1><p className="guideLead">{subtitles[chapter]}</p></>}{chapter==='brain'?<BrainGuide/>:chapter==='paradigms'?<Paradigms/>:chapter==='start'?<BeginnerExperience project={beginnerProject}/>:<DeviceGuide/>}</div></div></div></main>
}
