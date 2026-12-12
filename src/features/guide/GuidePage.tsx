import {useEffect,useRef,useState} from 'react'
import {CustomCollection} from './CustomCollection'
import {Paradigms} from './Paradigms'

import {BeginnerExperience} from './BeginnerExperience'
import {DeviceGuide} from './DeviceGuide'
import './guide.css'

export const chapters={brain:'探索大脑',paradigms:'脑电采集范式',custom:'定制化神经数据采集',devices:'脑电设备'}
export type Chapter=keyof typeof chapters|'start'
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

export function GuidePage({chapter,workbench=false}:{chapter:Exclude<Chapter,'brain'>;workbench?:boolean}){
 if(chapter==='devices')return <DeviceGuide/>
 if(chapter==='custom')return <CustomCollection preset={location.hash.split('/')[3]}/>
 if(chapter==='start')return <main data-chapter="start" className="guideBook signalStudioPage"><div className="guideInner">
  <a className="guideBack" href={workbench?'#/guide/brain/launch':'#/guide/brain/decoding'}>← 探索大脑 · {workbench?'开始项目':'信号解码'}</a>
  <div className="guideLayout"><div className="guideBody"><BeginnerExperience project={workbench}/></div></div>
 </div></main>
 return <main data-chapter={chapter} className="guideBook paradigmGuidePage"><div className="guideInner"><a className="guideBack" href="#/atlas">← 返回脑区图谱</a><div className="guideLayout"><EdgeNavigation/><div className="guideBody"><Paradigms key={location.hash} entry={location.hash.split('/')[3]}/></div></div></div></main>
}
