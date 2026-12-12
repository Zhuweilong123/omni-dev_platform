import {useCallback,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {demo,lessons,makeRound,outcome,restMs,windowMs,type Shape,type Trial} from './k12Lesson'
import {LessonFilms,LessonSteps} from './LessonMedia'

const stages=['走进课堂','图形挑战','事件回看','波形侦探']
const pad=(i:number)=>String(i+1).padStart(2,'0')
const wave=(blink:boolean)=>Array.from({length:501},(_,i)=>{
 const rhythm=Math.sin(i*.32)*5+Math.cos(i*.53)*3+Math.sin(i*.069)*4+Math.sin(i*1.73)*1.9
 const artifact=blink?38*Math.exp(-(((i-302)/15)**2))-21*Math.exp(-(((i-327)/20)**2)):0
 return i+','+(50-rhythm-artifact).toFixed(2)
}).join(' ')

function Intro({next}:{next:()=>void}){
 return <div className="kScene kIntro">
  <div className="kCopy">
   <small>科学体验课　/　15–20 分钟</small>
   <h3>从看到圆形<br/>到按下按键，<br/><em>隔了多久？</em></h3>
   <p>用一次按键认识事件和时间，再从两段波形中找出干扰。只需浏览器，无需佩戴设备。</p>
   <button className="kPrimary" onClick={next}>进入图形挑战 <span>→</span></button>
  </div>
  <LessonFilms media="k12" name="K12 教学体验"/>
 </div>
}

function SymbolMark({shape}:{shape:Shape}){
 return <svg aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
  {shape==='圆形'?<circle cx="50" cy="50" r="39"/>:shape==='三角形'?<path d="M50 9L95 86H5Z"/>:<rect x="15" y="15" width="70" height="70" rx="2"/>}
 </svg>
}

function Challenge({finish}:{finish:(data:Trial[])=>void}){
 const [sequence,start]=useState<Shape[]>([])
 const [index,move]=useState(0)
 const [show,display]=useState(false)
 const [pressed,press]=useState(false)
 const [interrupted,interrupt]=useState(false)
 const target=useRef<HTMLButtonElement>(null)
 const log=useRef<Trial[]>([])
 const origin=useRef(0)
 const running=sequence.length>0
 function begin(){
  log.current=[]
  move(0);display(false);press(false);interrupt(false)
  start(makeRound())
  target.current?.focus({preventScroll:true})
 }
 useEffect(()=>{
  if(!running)return
  function stop(){
   if(document.hidden){start([]);interrupt(true);display(false);press(false);log.current=[]}
  }
  document.addEventListener('visibilitychange',stop)
  return ()=>document.removeEventListener('visibilitychange',stop)
 },[running])
 useLayoutEffect(()=>{
  if(!running)return
  if(!show){
   const pause=window.setTimeout(()=>display(true),restMs)
   return ()=>clearTimeout(pause)
  }
  const now=performance.now()
  if(!index)origin.current=now
  log.current[index]={shape:sequence[index],start:Math.round(now-origin.current),response:null}
  const timer=window.setTimeout(()=>{
   if(index===sequence.length-1){finish(log.current);return}
   display(false);press(false);move(i=>i+1)
  },windowMs)
  return ()=>clearTimeout(timer)
 },[sequence,index,show,finish,running])
 function respond(){
  if(!running){begin();return}
  const trial=log.current[index]
  if(!show||!trial||trial.response!==null)return
  const ms=Math.round(performance.now()-origin.current)-trial.start
  if(ms>=windowMs)return
  trial.response=ms
  press(true)
 }
 const shape=running?sequence[index]:'圆形'
 return <div className="kScene kTask">
  <div className="kCopy">
   <small>行为实验　/　共 6 次</small>
   <h3>只在看到<em>圆形</em>时<br/>按一下</h3>
   <p>点按图形或按空格键。遇到方形和三角形，等它消失。每次只记录第一次按键。</p>
   <div className="kSequence" aria-hidden="true">{Array.from({length:6},(_,i)=>
    <i key={i} className={i<index?'done':i===index&&running?'active':''}/>)}</div>
   {running?<button className="kLink" onClick={begin}>↻　重新开始</button>:
    <button className="kPrimary" onClick={begin}>开始挑战 <span>→</span></button>}
   {interrupted&&<p role="status">离开页面后本轮已停止，请重新开始。</p>}
  </div>
  <button className="kTarget" ref={target} onClick={respond}
   onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)respond()}}}
   aria-label={running?'按下反应键':'开始图形挑战'}>
   <small>{running?pad(index)+'　/　06':'目标图形'}</small>
   <span className="kOrbit">{show||!running?<SymbolMark shape={shape}/>:<b>+</b>}</span>
   <span aria-live="polite">{!running?'圆形':!show?'准备':pressed?'已记录按键':shape}</span>
  </button>
 </div>
}

function Review({records,again,next}:{records:Trial[]|null;again:()=>void;next:()=>void}){
 const trials=records??demo
 const [selected,select]=useState(()=>Math.max(0,trials.findIndex(t=>t.response!==null)))
 const trial=trials[selected]
 const {shape,start,response}=trial
 const percent=(response??windowMs)/windowMs*100
 return <div className="kScene kReview">
  <div className="kCopy">
   <small>{records?'最近一次挑战':'教学示例 · 未进行挑战'}　/　{pad(selected)}</small>
   <h3>{shape} · {outcome(trial)}<br/><em>{response===null?'未按键':response+' ms'}</em></h3>
   <p>{response===null?(shape==='圆形'?'这次出现了圆形，等待时间内没有按键。':'这个图形无需按键，等待也完成了任务。'):
    <>按键时刻 − 提示时刻 = 反应用时<br/>{start+response} ms − {start} ms = {response} ms</>}</p>
   <button className="kPrimary" onClick={next}>观察模拟波形 <span>→</span></button>
   <button className="kLink" onClick={again}>{records?'再试一次':'自己试试'}</button>
  </div>
  <div className="kEvents">
   <small>点选图形回看这一次的记录</small>
   <div className="kTrials" role="group" aria-label="按出现顺序选择一次提示">
    {trials.map((t,i)=><button key={i} onClick={()=>select(i)} aria-label={'第'+(i+1)+'次 '+t.shape+' '+outcome(t)} aria-pressed={selected===i}>
     <small>{pad(i)}</small><SymbolMark shape={t.shape}/><span>{outcome(t)}</span></button>)}
   </div>
   <div className="kTrack" aria-label="从图形提示开始的两秒时间线">
    <span>图形出现　{start} ms</span>
    <div><i style={{width:percent+'%'}} className={response===null?'noKey':''}/></div>
    {response!==null&&<strong style={{left:'clamp(0px, '+percent+'% - 54px, 100% - 116px)'}}>按键　{start+response} ms</strong>}
    <small>0 s</small><small>1 s</small><small>2 s</small>
   </div>
   <p>这里仅记录行为事件。每段时间轴从提示出现时算起。</p>
  </div>
 </div>
}

const traces=[wave(false),wave(true)]
function Detect({again}:{again:()=>void}){
 const [picked,pick]=useState<number|null>(null)
 const [overlay,toggle]=useState(false)
 const [swap,flip]=useState(false)
 const answer=swap?0:1
 return <div className="kScene kDetect">
  <div className="kCopy">
   <small>模拟脑电　/　同一时间尺度</small>
   <h3>哪条波形里<br/>多了一次<em>眨眼？</em></h3>
   <p aria-live="polite">{picked===null?'点选一条波形。留意它有没有突然偏离原来的节律，再回到原来的位置。':
    (picked===answer?'找到了。':'再比较一下。')+(answer?'B':'A')+' 在约 1.2 秒处加入了模拟眨眼干扰。实际信号还要结合事件记录判断。'}</p>
   {picked===answer?<button className="kPrimary" onClick={again}>回到课堂 <span>↺</span></button>:
    <button className="kLink" aria-pressed={overlay} onClick={()=>toggle(!overlay)}>{overlay?'隐藏参考线':'叠加平稳参考线'}　{overlay?'−':'+'}</button>}
   {picked!==null&&<button className="kLink" onClick={()=>{flip(!swap);pick(null);toggle(false)}}>再比较一次</button>}
  </div>
  <div className="kPlots">
   {['A','B'].map((name,i)=><button key={name} aria-label={'选择波形 '+name} aria-pressed={picked===i} onClick={()=>pick(i)}>
    <span>{name}</span>
    <svg viewBox="0 0 500 100" preserveAspectRatio="none" aria-hidden="true">
     {picked!==null&&answer===i&&<rect x="272" width="83" height="100" fill="#00bfff" opacity=".13"/>}
     {[0,125,250,375,500].map(x=><path key={x} d={'M'+x+' 0v100'} stroke="#304058" strokeDasharray="2 5"/>)}
     <polyline points={traces[Number(i===answer)]}/>
     {overlay&&<polyline className="kReference" points={traces[0]}/>}
    </svg>
   </button>)}
   <div><span>0 s</span><span>0.5</span><span>1.0</span><span>1.5</span><span>2.0 s</span></div>
   <p>教学合成波形，与本轮按键无关。{overlay&&'橙色虚线为平稳参考。'}</p>
  </div>
 </div>
}

export function K12Classroom(){
 const [step,go]=useState(0)
 const [grade,pick]=useState(1)
 const [records,save]=useState<Trial[]|null>(null)
 const finish=useCallback((data:Trial[])=>{save(data);go(2)},[])
 const lesson=lessons[grade]
 return <div className="kLesson">
  <div className="kBar">
   <LessonSteps stages={stages} step={step} go={go}/>
   <label>教学对象 <select value={grade} onChange={e=>pick(Number(e.target.value))}>
    {lessons.map((item,i)=><option key={i} value={i}>{item.name}</option>)}
   </select></label>
  </div>
  {step===0?<Intro next={()=>go(1)}/>:step===1?<Challenge finish={finish}/>:step===2?
   <Review records={records} again={()=>go(1)} next={()=>go(3)}/>:<Detect again={()=>go(0)}/>}
  <div className="kQuestion" aria-live="polite">
   <small>课堂提问</small><p>{lesson.prompts[step]}</p>
  </div>
  <details className="kTeacher">
   <summary>教师备课　·　{lesson.name}</summary>
   <p>{lesson.goal}</p>
   <ol>{['观看沙画，找出教师、屏幕与反应键。','请学生轮流操作，其他同学先预测该不该按键。','对比两次事件，解释一次等待或误按。','指出波形差异，讨论为什么还需要事件记录。'].map((text,i)=>
    <li key={i}><small>{[3,4,4,5][i]} 分钟</small><span>{text}</span></li>)}</ol>
   <p>本页不连接脑电设备。按键记录只保留在当前课堂页面，用于教学讨论，不做个人评价。浏览器计时仅供演示。</p>
  </details>
 </div>
}
