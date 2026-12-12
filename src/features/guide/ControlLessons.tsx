import {useState} from 'react'
import mi from '../models/mi-replay.json'
import {Choices,Scene,type ActivityProps} from './LessonGraphics'
import {labEvents,signal} from './lessonSignals'

const actions:Record<string,{command:string;arrow:string}>={
 left:{command:'换到左车道',arrow:'←'},
 right:{command:'换到右车道',arrow:'→'},
 up:{command:'加速',arrow:'↑'},
 down:{command:'减速',arrow:'↓'}
}
const packs=['bciciv2a','bciciii3a'].map(id=>mi.find(item=>item.id===id)!)
const names=['IV-2a','III-IIIa']

export function MotorLesson(props:ActivityProps){
 const [side,switchTo]=useState(0)
 const [pack,setPack]=useState(0)
 const [index,select]=useState(0)
 const source=packs[pack]
 const trial=source.trials[index]
 const packSelector=<label className="motorSelect">离线回放
  <select value={pack} onChange={e=>setPack(Number(e.target.value))}>
   {names.map((name,i)=><option key={name} value={i}>BCI Competition {name}</option>)}
  </select>
 </label>
 const prediction=actions[trial.predicted]
 const labelFor=(key:string)=>({left_hand:'左手',right_hand:'右手',foot:'脚',feet:'双脚',tongue:'舌'} as Record<string,string>)[key]
 const selector=<Choices values={source.trials.map(t=>String(t.number).padStart(2,'0'))} label="选择回放试次" value={index} onChange={select}/>
 if(props.step===1)return <Scene {...props} caption="动作想象练习　/　不连接设备"
  title={<>想象握紧<br/><em>{side?'右手':'左手'}</em></>}
  description="选择一侧，想象握紧再放松的感觉。可以换到另一侧重复练习。下一步将打开独立的离线样例。">
  <div className="motorCue" data-side={side} aria-hidden="true">
   <svg viewBox="0 0 480 200" fill="none">
    {[94,80,65,53].map((r,i)=><circle key={r} cx="240" cy="100" r={r} stroke="currentColor" strokeDasharray={i%2?'1 5':'24 18'} opacity={.18+i*.1}/>)}
    <path d="M10 100H470" stroke="currentColor" strokeDasharray="2 6" opacity=".4"/>
    <path d="M290 100H190L222 68M190 100L222 132" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
    {[25,55,85].map(x=><path key={x} d={'M'+(x+23)+' 75l-23 25 23 25'} opacity={x/90} stroke="currentColor" strokeWidth="2"/>)}
   </svg>
  </div>
  <Choices label="想象方向" values={['← 左手','右手 →']} value={side} onChange={i=>{
   switchTo(i)
   const direction=i?'right':'left'
   const sample=source.trials.findIndex(t=>t.actual===direction)
   if(sample!==-1)select(sample)
  }}/>
 </Scene>
 if(props.step===2)return <Scene {...props} caption={'被试 '+source.subject+'　/　模型概率'}
  title={<>提示 · {labelFor(trial.actualClass)}<br className="valueSplit"/><em>预测 · {labelFor(trial.predictedClass)}</em></>}
  description={'原试次 '+trial.trialId+'。'+(trial.predicted===trial.actual?'分类结果与标签一致。':'预测和提示不同。')+'柱长表示模型给各类别的概率。这里的 8 条记录仅供演示。'}>
  {packSelector}
  <div className="motorBars">
   {Object.entries(trial.probabilities).map(([key,p])=>{
    const label=labelFor(key)
    return <div key={key} data-winner={key===trial.predictedClass}>
     {label}<i><b style={{width:p*100+'%'}}/></i><span>{(p*100).toFixed(1)}%</span>
    </div>
   })}
  </div>{selector}
 </Scene>
 return <Scene {...props} caption={'驾驶映射　/　原试次 '+trial.trialId}
  title={<>预测 · {labelFor(trial.predictedClass)}<br className="valueSplit"/><em>{prediction.command}</em></>}
  description={'任务标签为“'+labelFor(trial.actualClass)+'”。小车根据预测值发出指令，实际执行还取决于当前车道与车速。'}
  controls={<a className="lessonGameLink" href="#/regions/left-frontal/applications">进入赛道小车 ↗</a>}>
  {packSelector}
  <div className="motorRoad">
   <svg viewBox="0 0 520 220" aria-hidden="true">
    <path d="M215 18L30 210H490L305 18Z" fill="#101d32" opacity=".6"/>
    <path d="M215 18L30 210M490 210L305 18" stroke="currentColor" strokeWidth="2"/>
    <path d="M260 18V210" stroke="#91b7cf" strokeDasharray="8 12"/>
    <path d={'M260 202Q260 136 '+(trial.predicted==='left'?'183 110L217 42':trial.predicted==='right'?'337 110L303 42':'260 42')}
      stroke="currentColor" strokeWidth="5" strokeDasharray="3 9" fill="none"/>
   </svg>
   <span>{prediction.arrow}</span>
  </div>
  {selector}
 </Scene>
}

const channels=['图形提示','按键响应','脑电信号']
const traces=[
 '0,44 110,44 110,10 165,10 165,44 400,44',
 '0,44 237,44 237,10 264,10 264,44 400,44',
 signal(10,.82).map((v,i)=>i*400/249+','+(27-v*20)).join(' ')
]

export function LabLesson(props:ActivityProps){
 const [online,setOnline]=useState([true,false,true])
 const [shift,align]=useState(0)
 const [selection,select]=useState(-1)
 const offset=shift+120
 const missing=online.filter(v=>!v).length
 if(props.step===1)return <Scene {...props} caption="模拟采集台　/　信号检查"
  title={<>三条链路<br className="valueSplit"/><em>{3-missing} / 3 已接通</em></>}
  description={missing?'点击未连接的来源，观察采集端能否收到对应信号。':'三路信号都已接入。接下来，用同步脉冲检查两台电脑的时间是否一致。'}>
  <div className="labSwitches">
   {channels.map((label,i)=><button key={label} aria-pressed={online[i]} onClick={()=>setOnline(v=>v.map((x,j)=>i===j?!x:x))}>
    <span>{label}</span>
    <svg viewBox="0 0 400 56" preserveAspectRatio="none" aria-hidden="true">
     <polyline points={online[i]?traces[i]:'0,28 400,28'}/>
    </svg>
    <span>{online[i]?'已连接':'点击接通'}</span>
   </button>)}
  </div>
 </Scene>
 if(props.step===2)return <Scene {...props} caption="独立同步样例　/　毫秒"
  title={<>两路脉冲<br className="valueSplit"/><em>{offset?'相差 '+Math.abs(offset)+' ms':'已经对齐'}</em></>}
  description="两台设备记录了同一个同步脉冲。拖动滑块调整采集端的时间，让两个峰重合。这里只模拟固定时差。">
  <div className="labSync">
   {['提示端','采集端'].map((label,i)=>{
    const t=300+(i?offset:0)
    return <div key={label}>
     <div className="lessonMeta">{label}　{t} ms</div>
     <svg viewBox="0 0 700 70" aria-label={label+'脉冲在'+t+'毫秒'} preserveAspectRatio="none">
      <path stroke="#7699bf" strokeDasharray="2 3" d="M300 0V70"/>
      <polyline points={'0,57 '+(t-12)+',57 '+t+',10 '+(t+12)+',57 700,57'}/>
     </svg>
    </div>
   })}
   <label>校正量　{shift} ms<input type="range" value={shift} min={-240} max={240} step={10} onChange={e=>align(e.target.valueAsNumber)}/></label>
   <button onClick={()=>align(0)}>重置偏移 ↺</button>
  </div>
 </Scene>
 const found=selection!==-1&&labEvents[selection].marker===null
 return <Scene {...props} caption="离线质检　/　示例事件表"
  title={<>哪个试次<br/><em>缺了标记？</em></>}
  description={selection<0?'选择一行。每次显示提示都应在采集端留下一条标记，按键时间单独记录。':found?
   '找到了。第 03 次有提示与按键，但缺少同步标记。先标记异常，再回查原始日志。':'这条记录的提示与标记都在，再找找空缺的那一行。'}>
  <div className="labAudit">
   <div><span>试次</span><span>提示</span><span>标记</span><span>按键</span></div>
   {labEvents.map((event,i)=><button key={event.id} aria-pressed={selection===i} onClick={()=>select(i)}>
    <span>{event.id}</span><span>{event.cue}</span><span>{event.marker??'—'}</span><span>{event.key}</span>
   </button>)}
   <small>各试次内时间　/　ms</small>
  </div>
 </Scene>
}
