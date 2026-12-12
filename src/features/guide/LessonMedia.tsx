import {useRef,useState} from 'react'
import './k12Classroom.css'

const films=[
 {id:'setup',name:'设备布置'},
 {id:'application',name:'典型应用'}
]

const officeChapters=[
 [[0,'工作台'],[5,'电极位置'],[10,'单轮时序'],[18,'分析窗口']],
 [[0,'会议记录'],[5,'预测'],[10,'选择'],[15,'误判'],[20,'复核']]
] as const

export function LessonSteps({stages,step,go}:{stages:readonly string[];step:number;go:(step:number)=>void}){
 return <div role="group" aria-label="体验环节" className="kSteps">
    {stages.map((label,i)=><button key={label} aria-pressed={step===i} onClick={()=>go(i)}><span>{String(i+1).padStart(2,'0')}</span>{label}</button>)}
   </div>
}

export function LessonFilms({media,name}:{media:string;name:string}){
 const [film,select]=useState(0)
 const player=useRef<HTMLVideoElement>(null)
 const [started,showControls]=useState(false)
 const [failed,showFailure]=useState(false)
 const [chapter,setChapter]=useState(0)
 const chapters=media==='workbuddy'?officeChapters[film]:undefined
 const sand=media==='k12'||media==='lab'
 const path='./paradigm-media/'+media+'-'+films[film].id
 const revision=sand?'?v=sand-flow-v3':chapters?'?v=desk-2':''
 const label=sand?'沙画':'演示'
 return <div className="kFilms" data-sand={sand}>
   <div className="kFilmStage">
    <video key={path} ref={player} controls={started} playsInline preload="none" poster={path+(sand?'.png':'.webp')+revision}
     src={path+'.mp4'+revision} aria-label={name+' · '+films[film].name}
     onTimeUpdate={chapters?e=>{
      const time=e.currentTarget.currentTime
      setChapter(chapters.filter(([start])=>start<=time).length-1)
     }:undefined}
     onEnded={()=>showControls(false)}/>
    {!started&&<button className="kPlay" aria-label={'播放'+label+' · '+films[film].name} onClick={async()=>{
     const video=player.current
     if(!video)return
     showFailure(false);showControls(true)
     try{await video.play()}catch{if(player.current===video){showControls(false);showFailure(true)}}
    }}><span>▷　播放{label}{chapters&&(film===0?' · 23 秒':' · 26 秒')}</span></button>}
   </div>
   {chapters&&started&&<div role="navigation" className="officeChapters" aria-label="视频分段">
    {chapters.map(([start,title],i)=><button key={title} type="button" aria-current={i===chapter?'step':undefined}
     onClick={()=>{const video=player.current;if(video){setChapter(i);video.currentTime=start+.25}}}>{title}</button>)}
   </div>}
   {failed&&<p role="status">视频暂时无法播放，请重试或继续体验。</p>}
   <div role="group" aria-label="选择演示视频">{films.map((item,i)=>
    <button key={item.id} aria-pressed={film===i} onClick={()=>{if(i!==film){select(i);setChapter(0);showControls(false);showFailure(false)}}}>{item.name}</button>)}</div>
  </div>
}
