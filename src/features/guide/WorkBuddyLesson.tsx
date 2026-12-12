import {useLayoutEffect,useState} from 'react'
import mi from '../models/mi-replay.json'
import {Scene,type ActivityProps} from './LessonGraphics'
import {cues,demoLog,moveFocus,schedule,tasks,trialSeconds,type Cue} from './workBuddyProtocol'
import './workBuddy.css'

const examples=[
 ['左手','bciciii3a',6],['右手','bciciii3a',5],['空闲','',0],['误判','bciciv2a',3]
] as const
const records=examples.map(([label,id,num])=>{
 const trial=mi.find(item=>item.id===id)?.trials.find(t=>t.number===num)
 const predicted=trial?.predicted??'idle'
 const source=id==='bciciii3a'?'III-IIIa':'IV-2a'
 const info=trial?source+' · S01 #0'+num+'　提示'+cues[trial.actual as Cue]+'，预测'+cues[predicted as Cue]:'空闲模拟　·　保持当前焦点'
 return {label,predicted,info,source:id||'simulated',num,actual:trial?.actual??'idle'}
})
const notes='周五评审原型。小林负责整理反馈，验收日期待定。'

function Practice({save}:{save:(value:string)=>void}){
 const [order,setOrder]=useState<ReturnType<typeof schedule>>([])
 const [index,setIndex]=useState(0)
 const [message,status]=useState('3 轮练习　·　共 24 秒')
 const active=order[index]
 useLayoutEffect(()=>{
  if(!order.length)return
  const times:number[]=[]
  function stop(){
   clearTimeout(timer)
   status('已中断，本次练习未保存')
   setOrder([])
  }
  function tick(){
   const now=performance.now()
   const i=times.length
   times.push(now)
   if(i===order.length){
    save(demoLog(order,times))
    status('已完成　·　12 条浏览器事件')
    setOrder([])
    return
   }
   setIndex(i)
   const end=order[i+1]?.planned??order[i].trial*trialSeconds
   timer=window.setTimeout(tick,(end-order[i].planned)*1000)
  }
  let timer=0
  tick()
  document.addEventListener('visibilitychange',stop)
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',stop)}
 },[order,save])
 const cue=active?.code===102?active.cue:null
 const symbol=cue==='left'?'←':cue==='right'?'→':cue==='idle'?'○':'+'
 return <div className="wbPractice">
  <small>{active?'0'+active.trial+' / 03　·　'+active.name:message}</small>
  <div className="wbDial">
   <svg viewBox="0 0 220 220" aria-hidden="true">
    <circle cx="110" cy="110" r="95" strokeDasharray="1 4"/>
    <circle cx="110" cy="110" r="82" strokeOpacity=".25"/>
    {active&&<circle key={index} className="wbClock" cx="110" cy="110" r="82" pathLength="1" strokeDasharray="1"
     style={{animationDuration:((order[index+1]?.planned??active.trial*trialSeconds)-active.planned)+'s'}}/>}
   </svg>
   <strong>{symbol}</strong>{cue&&<span>{cues[cue]}</span>}
  </div>
  {active?<button onClick={()=>{setOrder([]);status('已停止，本次练习未保存')}}>停止练习</button>:
   <button onClick={()=>{setIndex(0);setOrder(schedule());save('')}}>▷　开始练习</button>}
 </div>
}

export function WorkBuddyLesson(props:ActivityProps){
 const [log,save]=useState('')
 const [focus,select]=useState(0)
 const [choice,setChoice]=useState(-1)
 const [started]=useState(()=>performance.now())
 const [actions,setActions]=useState<string[]>([])
 function record(action:'replay'|'confirm'|'cancel',next=focus,sample?:typeof records[number]){
  const row=[((performance.now()-started)/1000).toFixed(3),action,sample?.source??'manual',
   sample?.num||'n/a',sample?.actual??'n/a',sample?.predicted??'n/a',tasks[focus].name,tasks[next].name].join('\t')
  setActions(prev=>[...prev,row])
 }
 const [review,setReview]=useState<'pending'|'approved'|'copied'|'manual'>('pending')
 const text=tasks[focus].prompt+'\n\n会议记录\n'+notes
 function replay(i:number){
  setChoice(i)
  const next=moveFocus(focus,records[i].predicted)
  record('replay',next,records[i])
  select(next)
  setReview('pending')
 }
 async function copy(){
  try{await navigator.clipboard.writeText(text);setReview(state=>state==='pending'?state:'copied')}
  catch{setReview(state=>state==='pending'?state:'manual')}
 }
 const history=['elapsed_s\taction\tsource\ttrial\tcue\tpredicted\tfocus_before\tfocus_after',...actions].join('\n')
 const download=<>{log&&<a className="kLink" href={'data:text/tab-separated-values;charset=utf-8,'+encodeURIComponent(log)} download="workbuddy-demo-events.tsv">下载练习事件 TSV ↓</a>}
  {actions.length>0&&<a className="kLink" href={'data:text/tab-separated-values;charset=utf-8,'+encodeURIComponent(history)} download="workbuddy-replay-log.tsv">下载桌面日志 TSV ↓</a>}</>
 if(props.step===1)return <Scene {...props} caption="02　/　运动想象练习" title={<>记住提示，<br/><em>在心里握拳。</em></>}
  description="先看中央十字。箭头消失后，想象同侧手反复握拳 3 秒。看到圆圈就保持放松。每轮 8 秒，自动切换。"
  controls={download}>
  <Practice save={save}/>
 </Scene>
 if(props.step===2)return <Scene {...props} caption="03　/　离线预测回放" title={<>切换焦点，<br/><em>选出一项任务。</em></>}
  description="试着选中「提取待办」。点按下方的回放样本，左手向左，右手向右，空闲不动。可循环切换。"
  controls={download}>
  <div className="wbDesktop">
   <small>模拟桌面　/　会议记录</small>
   <p>{notes}</p>
   <div className="wbTasks" aria-live="polite">{tasks.map(({name},i)=>
    <div key={name} aria-current={focus===i}>
     <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d={['M11 15H53M11 26H43M11 37H51M11 48H32','M9 17l5 5 8-10M9 34l5 5 8-10M9 51l5 5 8-10M30 18h24M30 35h24M30 52h16','M10 12h32M15 12v37h10M15 30h10M29 30h24M29 49h17'][i]}/>
     </svg>{name}
    </div>
   )}</div>
   <small role="status">{records[choice]?.info??'选择一个样本，回放一次预测'}</small>
   <div className="wbActions">{records.map(({label},i)=>
    <button key={label} aria-label={'回放'+label} onClick={()=>replay(i)}>{label}</button>)}</div>
  </div>
 </Scene>
 return <Scene {...props} caption="04　/　人工复核" title={<>核对文字，<br/><em>再交给 WorkBuddy。</em></>}
  description="这是本地草稿。确认后可复制到 WorkBuddy，检查原有输入，再自行发送。回到开场会清空本轮练习记录。"
  controls={download}>
  <div className="wbReview">
   <small>WorkBuddy　/　待交接任务</small>
   <h4>{tasks[focus].name}</h4>
   <p>{text}</p>
   <small role="status">{{pending:'等待确认　·　未连接外部应用',approved:'已确认　·　仅复制上方文字',copied:'已复制　·　请在 WorkBuddy 中粘贴',manual:'浏览器无法复制，请手动选中上方文字'}[review]}</small>
   <div className="wbActions">
    <button onClick={()=>{record('cancel');setReview('pending');props.go(2)}}>返回重选</button>
    {review==='pending'?<button onClick={()=>{record('confirm');setReview('approved')}}>确认草稿</button>:<button onClick={copy}>复制任务</button>}
   </div>
  </div>
 </Scene>
}
