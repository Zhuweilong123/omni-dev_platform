import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {Scene,Wave,type ActivityProps} from './LessonGraphics'
import {averageEpoch} from './lessonSignals'

type Cue={high:boolean;start:number;response:number|null}
const example:Cue[]=[false,false,true,false,false,true,false,false].map((high,i)=>({
 high,start:i*1500,response:i===2?386:i===4?542:null
}))
const note=(high:boolean)=>high?'高音':'低音'
const outcome=({response,high}:Cue)=>response===null?(high?'漏按':'等待'):(high?'按下':'误按')

function tone(audio:AudioContext,high:boolean){
 const at=audio.currentTime
 const oscillator=audio.createOscillator()
 const gain=audio.createGain()
 oscillator.frequency.value=high?740:370
 gain.gain.setValueAtTime(0,at)
 gain.gain.linearRampToValueAtTime(.045,at+.015)
 gain.gain.exponentialRampToValueAtTime(.0001,at+.21)
 oscillator.connect(gain).connect(audio.destination)
 oscillator.start(at);oscillator.stop(at+.22)
}

function SoundTask({done,...props}:ActivityProps&{done:(list:Cue[])=>void}){
 const [enabled,enable]=useState(false)
 const [failure,fail]=useState(false)
 const [sequence,begin]=useState<boolean[]>([])
 const [tick,tickTo]=useState(0)
 const [pressed,press]=useState(false)
 const [paused,pause]=useState(false)
 const audio=useRef<AudioContext|null>(null)
 const target=useRef<HTMLButtonElement>(null)
 const log=useRef<Cue[]>([])
 const origin=useRef(0)
 const running=sequence.length>0
 const visible=running&&tick%2===1
 const index=Math.floor(tick/2)
 const high=sequence[index]
 function stop(){
  begin([]);tickTo(0);press(false)
 }
 useEffect(()=>{
  function leave(){
   if(document.hidden&&running){stop();pause(true)}
  }
  document.addEventListener('visibilitychange',leave)
  return ()=>document.removeEventListener('visibilitychange',leave)
 },[running])
 useEffect(()=>()=>{void audio.current?.close();audio.current=null},[])
 async function preview(high:boolean){
  try{
   const ctx=audio.current??=new AudioContext()
   if(ctx.state!=='running')await ctx.resume()
   if(audio.current!==ctx)return
   tone(ctx,high)
   enable(true);fail(false)
  }catch{enable(false);fail(true)}
 }
 function start(){
  log.current=[];tickTo(0);press(false);pause(false)
  const notes=Array<boolean>(8).fill(false)
  notes[1+Math.floor(Math.random()*3)]=true
  notes[5+Math.floor(Math.random()*3)]=true
  begin(notes)
  target.current?.focus({preventScroll:true})
 }
 useLayoutEffect(()=>{
  if(!running)return
  if(visible){
   const now=performance.now()
   if(index===0)origin.current=now
   log.current[index]={high,start:Math.round(now-origin.current),response:null}
   if(enabled&&audio.current)tone(audio.current,high)
  }
  const timer=window.setTimeout(()=>{
   if(visible&&index===sequence.length-1){done(log.current);return}
   press(false)
   tickTo(v=>v+1)
  },visible?1100:400)
  return ()=>clearTimeout(timer)
 },[running,visible,index,sequence,high,done,enabled])
 function respond(){
  if(!running){start();return}
  const trial=log.current[index]
  if(!visible||!trial||trial.response!==null)return
  const elapsed=Math.round(performance.now()-origin.current)-trial.start
  if(elapsed>=1100)return
  trial.response=elapsed
  press(true)
 }
 return <Scene {...props} caption={enabled?'声音与图形　/　8 次提示':'静音图形演示　/　8 次提示'}
  title={<>只在<em>高音</em>时<br/>按一下</>}
  description="按空格或点按图形回应。低音时等待。可先试听，再开始一轮。"
  controls={<div className="soundControls">
   {!running&&<>
    <button onClick={()=>preview(false)}>▷ 试听低音</button>
    <button onClick={()=>preview(true)}>▷ 试听高音</button>
    {enabled&&<button onClick={()=>enable(false)}>切为静音</button>}
   </>}
   {failure&&<p role="status">无法开启音频，仍可使用图形提示。</p>}
   {paused&&<p role="status">离开页面后已停止，请重新开始。</p>}
   {running?<button onClick={stop}>停止本轮</button>:<button className="startNotes" onClick={start}>开始一轮 ▷</button>}
  </div>}>
  <button ref={target} className="kTarget" aria-label={running?'回应提示':'开始一轮'} onClick={respond}
   onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)respond()}}}>
   <small>{running?(index+1)+'　/　8':'目标音'}</small>
   <span className="kOrbit">{running&&!visible?<b>+</b>:
    <svg viewBox="0 0 120 90" aria-hidden="true">{Array.from({length:17},(_,i)=>{
     const h=(8+Math.abs(Math.sin(i*1.2))*29)*Math.sin((i+1)*Math.PI/18)*(!running||high?1:.34)
     return <line key={i} x1={4+i*7} x2={4+i*7} y1={45-h} y2={45+h} stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
    })}</svg>}</span>
   <span aria-live="polite">{!running?'高音':!visible?'准备':pressed?'已记录按键':note(high)}</span>
  </button>
 </Scene>
}

export function SoundLesson(props:ActivityProps){
 const [records,save]=useState<Cue[]|null>(null)
 const [selected,select]=useState(2)
 const [count,change]=useState(8)
 const {go}=props
 const done=useCallback((list:Cue[])=>{
  save(list);select(list.findIndex(t=>t.high));go(2)
 },[go])
 if(props.step===1)return <SoundTask {...props} done={done}/>
 const trials=records??example
 const cue=trials[selected]
 if(props.step===2)return <Scene {...props} caption={records?'本轮行为记录　/　浏览器计时':'教学示例　/　尚未完成一轮'}
  title={<>{note(cue.high)} · {outcome(cue)}<br className="valueSplit"/><em>{cue.response===null?'未按键':cue.response+' ms'}</em></>}
  description={'提示于 '+cue.start+' ms 出现。'+(cue.response===null?'该提示期间没有回应。':'按键时刻为 '+(cue.start+cue.response)+' ms。')+' 时间以第一条提示为起点。'}
  controls={<button className="kLink" onClick={()=>go(1)}>重新体验 ↺</button>}>
  <div className="lessonMeta">选择一次提示　/　按出现顺序</div>
  <div className="soundLog" role="group" aria-label="提示与按键记录">
   {trials.map((t,i)=><button key={i} aria-pressed={i===selected} onClick={()=>select(i)}>
    <small>0{i+1}</small><i style={{height:t.high?90:34}}/><span>{note(t.high)}</span><span>{outcome(t)}</span>
   </button>)}
  </div>
 </Scene>
 return <Scene {...props} caption="独立合成样例　/　不使用按键数据"
  title={<>对齐提示<br className="valueSplit"/><em>平均 {count} 次</em></>}
  description="把提示时刻设为 0 ms，减去提示前的平均值，再按条件叠加。拖动滑块，观察两条平均波形的差异。">
  <div className="lessonLegend"><span>目标音</span><span>常见音</span></div>
  <Wave values={averageEpoch(true,count)} other={averageEpoch(false,count)} erp label={'目标音与常见音各平均 '+count+' 次'}/>
  <label className="epochSlider">每种条件的次数<input type="range" min="1" max="32" value={count} onChange={e=>change(e.target.valueAsNumber)}/><b>{count}</b></label>
 </Scene>
}
