import {useEffect,useRef,useState} from 'react'
import lee from '../../models/lee2019-replay.json'
import ucsd from '../../models/ucsd-replay.json'
import type {GameAction} from '../controls/control'
import {letterPages} from '../speller/targets'
import {replayStep} from './replayStep'

type Trial={id:string;actual:number;predicted:number}
const leeData:Record<string,Record<string,Trial[]>>=Object.fromEntries(Object.entries(lee).map(([s,methods])=>[s,Object.fromEntries(Object.entries(methods).map(([m,rows])=>[m,rows.map(([actual,predicted],i)=>({id:String(i+1),actual,predicted}))]))]))
export function ModelReplay({kind,playing,won,onStart,onAction,onRunning}:{
  kind:'maze'|'speller';playing:boolean;won:boolean;onStart:()=>void;onAction:(action:GameAction)=>void;onRunning:(running:boolean)=>void
}){
  const data:Record<string,Record<string,Trial[]>>=kind==='maze'?leeData:ucsd
  const [subject,setSubject]=useState(Object.keys(data)[0])
  const [method,setMethod]=useState('etrca_1s')
  const [running,setRunning]=useState(false)
  const [index,setIndex]=useState(0)
  const [page,setPage]=useState(0)
  const [last,setLast]=useState<{trial:Trial;action:string}|null>(null)
  const rows=data[subject][method]
  const actionRef=useRef(onAction);actionRef.current=onAction
  const runningRef=useRef(onRunning);runningRef.current=onRunning
  useEffect(()=>{onRunning(running)},[running,onRunning])
  useEffect(()=>{if(!playing||won)setRunning(false)},[playing,won])
  useEffect(()=>()=>runningRef.current(false),[])
  useEffect(()=>{
    if(!running||!playing||won)return
    const timer=window.setTimeout(()=>{
      const trial=rows[index]
      if(!trial){setRunning(false);return}
      const step=replayStep(kind,trial.predicted,page)
      if(step.page!==page)setPage(step.page)
      if(step.action)actionRef.current(step.action)
      setLast({trial,action:step.label});setIndex(index+1)
      if(index+1===rows.length)setRunning(false)
    },method.endsWith('3s')?3000:1000)
    return ()=>clearTimeout(timer)
  },[running,playing,won,index,rows,kind,page,method])
  function restart(){onStart();setIndex(0);setPage(0);setLast(null);setRunning(true)}
  return <section className="modelReplay" aria-label="模型离线回放">
    <h3>{kind==='maze'?'Lee2019 · 四方向迷宫':'UCSD · 十二目标拼写'}</h3>
    <div className="modelReplayControls">
      <label>被试 <select value={subject} disabled={running} onChange={e=>{setSubject(e.target.value);setIndex(0);setPage(0);setLast(null)}}>{Object.keys(data).map(s=><option key={s}>{s}</option>)}</select></label>
      <label>方法 <select value={method} disabled={running} onChange={e=>{setMethod(e.target.value);setIndex(0);setPage(0);setLast(null)}}>{Object.keys(data[subject]).map(m=><option key={m} value={m}>{m}</option>)}</select></label>
      <button className="gameButton" onClick={restart}>从头回放</button>
      <button className="gameButton" disabled={!playing||won||index>=rows.length} onClick={()=>setRunning(!running)}>{running?'暂停回放':'继续回放'}</button>
    </div>
    <details className="replayHelp"><summary>回放说明</summary><p>离线预测演示，无闪烁刺激或实时 EEG 采集。预测按原顺序执行，不保证通关或拼出目标词。</p></details>
    {kind==='speller'&&<div className="targetGrid">{Array.from({length:12},(_,i)=><span key={i} data-active={last?.trial.predicted===i+1}><small>{i+1}</small>{i===10?'退格':i===11?'下一页':letterPages[page][i]||'空位'}</span>)}</div>}
    <div className="replayProgress" role="progressbar" aria-label="回放进度" aria-valuemin={0} aria-valuemax={rows.length} aria-valuenow={index}><i style={{width:(rows.length?index/rows.length*100:0)+'%'}}/></div>
    <p role="status">{running?'回放中':won?'挑战完成':index>=rows.length?'回放结束':'回放已暂停'} · {index} / {rows.length}{kind==='speller'?' · 字母页 '+(page+1)+'/3':''}</p>
    {last&&<p>原试次 {last.trial.id} · 真实目标 {last.trial.actual} · 预测目标 {last.trial.predicted}（{last.trial.actual===last.trial.predicted?'正确':'错误'}）· 指令：{last.action}</p>}
  </section>
}
