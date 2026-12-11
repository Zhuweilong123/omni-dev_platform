import {useState} from 'react'
import predictions from '../../models/lee2019-replay.json'
import miPredictions from '../../models/mi-replay.json'

const directions=['down','right','left','up'] as const
const labels={down:'下 ↓',right:'右 →',left:'左 ←',up:'上 ↑'}
const actions={down:'减速',right:'换到右车道',left:'换到左车道',up:'加速'}
const subjects=Object.keys(predictions) as (keyof typeof predictions)[]
const methods={etrca_1s:'eTRCA · 1 秒',cca_1s:'CCA · 1 秒'}
type Method=keyof typeof methods

export type ReplayTrial={number:number;actual:typeof directions[number];predicted:typeof directions[number];trialId?:number;actualClass?:string;predictedClass?:string;probability?:number}
const miLabels:Record<string,string>={left_hand:'左手',right_hand:'右手',foot:'脚',feet:'双脚',tongue:'舌'}
export type ReplayResult=ReplayTrial&{applied:boolean}

export function RaceReplay({status,result,onStart,onStop}:{
  status:'idle'|'running'|'paused'|'stopped'|'complete'
  result:ReplayResult|null
  onStart:(trials:ReplayTrial[])=>void
  onStop:()=>void
}){
  const [subject,setSubject]=useState<(typeof subjects)[number]>('S001')
  const [method,setMethod]=useState<Method>('etrca_1s')
  const [lastSelection,setLastSelection]=useState('')
  const [source,setSource]=useState('bciciv2b')
  const mi=miPredictions.find(item=>item.id===source)
  const active=status==='running'||status==='paused'
  const total=mi?mi.trials.length:predictions[subject][method].length
  const selection=source+':'+subject+':'+method
  const visibleResult=lastSelection===selection?result:null
  const outcome=visibleResult?.applied?'已触发':
    visibleResult?.predicted==='left'||visibleResult?.predicted==='right'?'目标车道已选':'受车况限制'

  function start(){
    setLastSelection(selection)
    if(mi){
      onStart(mi.trials.map(trial=>({...trial,actual:trial.actual as ReplayTrial['actual'],predicted:trial.predicted as ReplayTrial['predicted']})))
      return
    }
    onStart(predictions[subject][method].map(([actual,predicted],index)=>({
      number:index+1,actual:directions[actual-1],predicted:directions[predicted-1],
    })))
  }

  return <section className="raceReplay" aria-label="离线模型回放">
    <h3>{mi?'运动想象 MI':'Lee2019 SSVEP'} · 离线回放</h3>
    <div className="raceReplayOptions">
      <label>模型 <select value={source} disabled={active} onChange={event=>setSource(event.target.value)}>
        <option value="lee2019">Lee2019 · SSVEP</option>
        {miPredictions.map(item=><option value={item.id} key={item.id}>{item.id} · MI</option>)}
      </select></label>
      {!mi&&<><label>被试 <select value={subject} disabled={active} onChange={event=>setSubject(event.target.value as typeof subject)}>
        {subjects.map(value=><option key={value}>{value}</option>)}
      </select></label>
      <label>方法 <select value={method} disabled={active} onChange={event=>setMethod(event.target.value as Method)}>
        {Object.entries(methods).map(([value,label])=><option value={value} key={value}>{label}</option>)}
      </select></label></>}
      <button type="button" className={active?'gameButton':'gameButton primary'} onClick={active?onStop:start}>
        {active?'停止回放':'开始回放'}
      </button>
    </div>
    {mi&&<details className="replayHelp"><summary>模型与指令映射 · {mi.accuracy}%</summary><p className="raceReplayStatus">{mi.title} · {mi.subject} · {mi.method} · 片段准确率 {mi.accuracy}%（{total} 条）<br/>演示映射：左手→左车道，右手→右车道，脚/双脚→加速，舌→减速。回放包内预测，不是实时采集；概率未校准。</p></details>}
    <div className="replayProgress" role="progressbar" aria-label="回放进度" aria-valuemin={0} aria-valuemax={total} aria-valuenow={visibleResult?.number??0}><i style={{width:(total?(visibleResult?.number??0)/total*100:0)+'%'}}/></div>
    <p className="raceReplayStatus">{visibleResult?'试次 '+visibleResult.number+' / '+total:'每秒回放一条预测'}
      {lastSelection===selection&&(status==='paused'?' · 已暂停':status==='stopped'?' · 已停止':status==='complete'?' · 已完成':'')}
    </p>
    {visibleResult&&<dl className="raceReplayResult">
      <div><dt>{mi?'真实想象类别':'真实方向'}</dt><dd>{visibleResult.actualClass?miLabels[visibleResult.actualClass]:labels[visibleResult.actual]}</dd></div>
      <div><dt>模型预测</dt><dd data-match={visibleResult.actual===visibleResult.predicted}>
        {visibleResult.predictedClass?miLabels[visibleResult.predictedClass]:labels[visibleResult.predicted]} · {visibleResult.actual===visibleResult.predicted?'正确':'错误'}
        {visibleResult.probability!==undefined&&<> · 概率 {(visibleResult.probability*100).toFixed(1)}% · 原试次 {visibleResult.trialId}</>}
      </dd></div>
      <div><dt>车辆执行</dt><dd>{actions[visibleResult.predicted]} · {outcome}</dd></div>
    </dl>}
  </section>
}
