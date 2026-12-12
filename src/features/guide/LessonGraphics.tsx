import type {ReactNode} from 'react'
import {spectrum} from './lessonSignals'

export type ActivityProps={step:number;go:(step:number)=>void;stages:readonly string[]}
export function Scene({step,stages,go,caption,title,description,children,controls}:ActivityProps&{
 caption:string;title:ReactNode;description:ReactNode;children:ReactNode;controls?:ReactNode
}){
 return <div className="kScene">
  <div className="kCopy">
   <small>{caption}</small><h3>{title}</h3><p>{description}</p>
   {controls}
   <button className="kPrimary" onClick={()=>go((step+1)%4)}>
    {step===3?'回到开场':step===0?'开始体验':'下一步 · '+stages[step+1]} <span>{step===3?'↺':'→'}</span>
   </button>
  </div>
  <div className="lessonCanvas">{children}</div>
 </div>
}

export function Choices({values,value,onChange,label}:{values:readonly string[];value:number;onChange:(i:number)=>void;label:string}){
 return <div className="lessonChoices" role="group" aria-label={label}>
  {values.map((v,i)=><button key={v} type="button" aria-pressed={value===i} onClick={()=>onChange(i)}>{v}</button>)}
 </div>
}

export function Wave({values,other,label,erp=false}:{values:number[];other?:number[];label:string;erp?:boolean}){
 const path=(a:number[])=>a.map((v,i)=>(i*500/(a.length-1)).toFixed(1)+','+(65-36*v).toFixed(2)).join(' ')
 return <div className="lessonWave">
  <svg role="img" aria-label={label} viewBox="0 0 500 130" preserveAspectRatio="none">
   {erp&&<rect x="100" width="400" height="130" fill="currentColor" opacity=".035"/>}
   <path stroke="#2a3949" d="M0 65H500"/>
   {Array.from({length:6},(_,i)=><path key={i} d={'M'+i*100+' 0v130'} stroke={i===1&&erp?'#a3e4ff':'#30425a'} strokeDasharray="2 5"/>)}
   {other&&<polyline points={path(other)} className="lessonRef"/>}
   <polyline points={path(values)}/>
  </svg>
  <div className="lessonAxis">{(erp?['−200','0','200','400','600','800 ms']:['0','0.2','0.4','0.6','0.8','1 s']).map(v=><span key={v}>{v}</span>)}</div>
 </div>
}

export function Spectrum({samples,mark}:{samples:number[];mark?:number}){
 const bins=spectrum(samples)
 const best=bins.reduce((a,b)=>a.value>b.value?a:b)
 return <figure className="lessonSpectrum">
  <figcaption>频谱幅度　·　相对单位 <b>主峰　{best.hz} Hz</b></figcaption>
  <div className="lessonBars" role="img" aria-label={'最高峰在 '+best.hz+' 赫兹，幅度 '+best.value.toFixed(2)}>
   {bins.map(({hz,value})=><span key={hz} className={hz===best.hz?'peak':hz===mark?'harmonic':''} style={{height:Math.max(.8,value*90)+'%'}}>
    {(value>.21||hz===best.hz)&&<b>{hz}</b>}
   </span>)}
  </div>
  <div className="lessonAxis">{['1','8','16','24','32 Hz'].map(v=><span key={v}>{v}</span>)}</div>
 </figure>
}
