import {scatterToDetails} from './scatterToDetails'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {regionUrl} from '../../app/routes'
import {ShowcaseLane} from './ShowcaseLane'
import {ParadigmArt} from './ParadigmArt'
import './paradigms.css'
const cases=[
 {name:'静息态',media:'rest',code:'REST',category:1,caption:'比较睁眼与闭眼的基础节律',setup:'注视点、枕区电极与条件标记',application:'比较睁眼和闭眼的基础节律',purpose:'比较睁眼与闭眼条件下的基础节律。',scene:'在安静房间中，让参与者坐定，分段记录睁眼注视和闭眼静息。采集员在切换条件时写入标记，并备注眨眼或身体移动。',title:'睁眼与闭眼时，背景节律怎样变化？',task:'分别记录睁眼、闭眼的安静片段。',event:'在每段开始与结束时标注条件，单独保留基线。',analysis:'比较两种条件的枕区功率谱，检查眼动、眨眼和异常通道。',example:'PhysioNet 的 EEGMMIDB 前两个 run 分别记录睁眼和闭眼，每段一分钟。',source:'PhysioNet 数据与协议',url:'https://physionet.org/content/eegmmidb/1.0.0/',next:'练习读取波形',href:'#/guide/brain/lab'},
 {name:'运动想象',media:'mi',code:'MI',category:1,caption:'想象左右手运动，控制小车转向',setup:'方向提示屏、中央区电极与试次标记',application:'用运动想象控制小车转向',purpose:'从试次脑电中区分想象动作的类别。',scene:'屏幕交替提示左手或右手，参与者保持双手放松，按提示想象动作。每次提示后设置休息段，同时记录类别和试次编号。',title:'能否从脑电区分想象中的左右手运动？',task:'看到提示后想象相应手部动作，按试次安排休息。',event:'保留提示时刻、类别和 run 编号，同一事件码的含义取决于任务。',analysis:'按提示截取片段，比较感觉运动区节律；用独立测试试次评估分类。',example:'EEGMMIDB 同时包括实际运动与运动想象。平台另有独立的 CSP / LDA 模型回放，可观察预测如何驱动小车。',source:'PhysioNet 实验设计',url:'https://physionet.org/content/eegmmidb/1.0.0/',next:'查看运动想象模型',href:regionUrl('left-frontal','models')},
 {name:'视觉稳态响应',media:'ssvep',code:'SSVEP',category:1,caption:'通过注视目标选择字符',setup:'多目标显示屏、枕区电极与刺激同步',application:'通过注视选择字符',purpose:'根据稳定的视觉诱发响应识别注视目标。',scene:'在受控视觉刺激实验中，参与者依提示注视不同目标。采集端同步记录刺激参数、目标编号和试次时间，供离线解码对照。',title:'注视不同目标时，能否解码目标类别？',task:'在 SSVEP 采集中，参与者按照提示注视周期性变化的目标。',event:'记录目标编号、刺激开始和结束时刻，保存目标与频率的对应关系。',analysis:'比较目标频率及谐波的响应，或用 CCA 与参考信号匹配。',example:'平台的 Lee2019 四向回放与 UCSD 十二目标回放可用于比较窗口长度、模型和试次预测。',source:'OpenBMI 原始研究',url:'https://doi.org/10.1093/gigascience/giz002',next:'查看视觉解码回放',href:regionUrl('left-occipital','models')},
 {name:'事件相关电位',media:'erp',code:'ERP',category:1,caption:'观察目标音出现后的脑电响应',setup:'耳机、反应键与中线电极',application:'从听觉目标检测中提取事件相关电位',purpose:'观察目标出现后按事件对齐的平均脑电响应。',scene:'耳机播放常见音和偶尔出现的目标音，参与者听到目标音时按键。采集端分别记录声音起始和按键时刻，以便对齐刺激与行为。',title:'偶尔出现的目标，会引起怎样的事件相关响应？',task:'在常见刺激之间插入少量目标，要求参与者识别目标。',event:'为目标和非目标分别写入刺激出现时刻，并单独记录行为反应。',analysis:'对齐刺激时刻，进行基线校正与分条件平均，比较两条 ERP 波形。',example:'OpenBMI 将 ERP、运动想象和 SSVEP 纳入同一套公开研究。可在原始研究中核对任务设计与分析流程。',source:'OpenBMI 原始研究',url:'https://doi.org/10.1093/gigascience/giz002',next:'比较设备参数',href:'#/guide/devices'}
]
const gallery=[...cases,{name:'受控实验室采集',media:'lab',code:'LAB',category:2,caption:'同步记录脑电、提示与按键事件',title:'在真实工作场景中，怎样采集脑电？',purpose:'从设备布置，到数据与事件对齐。',setup:'参与者区、脑电放大器与观察控制区',application:'提示—反应任务中的脑电与事件记录',scene:'参与者在独立区域跟随屏幕提示完成按键任务，采集员在观察控制区监测波形。这里展示共用采集场景，具体试次设计由研究方案决定。',task:'先注视中心，出现目标提示后按键，再进入休息段。',event:'分别记录提示出现与按键响应时刻；光电检测、眼动、肌电和摄像按需配置。Trigger 接口仍待验证。',analysis:'保存原始脑电与事件，检查时间对齐、异常通道及行为记录。',example:'本例根据提供的实验室场景图简化绘制。波形与事件均为教学示意，不代表实际采集结果；辅助设备与同步方式需按实际方案验证。',source:'查看设备与采集准备',url:'#/guide/devices',next:'比较设备参数',href:'#/guide/devices'}]
gallery.push({name:'K12 教学体验',media:'k12',code:'K12',category:2,caption:'在课堂中观察信号与干扰',title:'把脑电变成一堂看得见的科学课',purpose:'通过观察、回应和讨论，认识脑电信号、事件与干扰。',setup:'教学大屏、教师电脑、学生反应键与可选脑电演示设备',application:'图形提示任务与脑电示例观察',scene:'教师组织一节约 15–20 分钟的科学体验课：先搭建课堂场景，再让学生观察静态图形提示、用按键回应，最后一起解释示例波形。默认使用模拟或预录脑电，可由教师演示设备。',task:'看到圆形时按键，其他图形保持等待；每次提示之间留出休息，不使用闪烁刺激。',event:'记录提示类型与按键事件；将其与示例脑电时间轴并列讲解。示例脑电不代表本次学生的实际反应。',analysis:'识别提示和响应的先后关系，再比较平稳片段与眨眼干扰示例。波形不能直接用于给学生的专注力、智力或成绩打分。',example:'建议分层：小学低年级以教师演示、图形观察为主；小学高年级练习事件记录和干扰识别；初高中可进一步讨论采样、时间对齐与实验变量。实际佩戴采集需确认设备适龄适配，在监护人同意和学生自愿的前提下开展；不公开个人脑电或做学生排名。本卡为教学方案示例，参考资料并非本方案的有效性验证。',source:'课堂脑电科普 · Frontiers for Young Minds',url:'https://kids.frontiersin.org/articles/10.3389/frym.2020.00096/full',next:'进入脑电信号实验',href:'#/guide/brain/lab'})
const batch=12
const number=(i:number)=>String(i+1).padStart(2,'0')
const categories=['全部','经典范式','场景实践']
export function Paradigms(){
 const [selection,setSelection]=useState<{index:number}|null>(null)
 const [filter,setFilter]=useState(0)
 const windowRef=useRef<HTMLDivElement>(null),detail=useRef<HTMLElement>(null),landing=useRef<HTMLDivElement>(null)
 const [mode,setMode]=useState<'show'|'grid'>('show')
 const [query,setQuery]=useState('')
 const [limit,setLimit]=useState(batch)
 const [paused,setPaused]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [hover,setHover]=useState(false)
 const [focused,setFocused]=useState(false)
 const [visible,setVisible]=useState(true)
 const [narrow,setNarrow]=useState(()=>matchMedia('(max-width:760px)').matches)
 const activeCard=useRef<HTMLButtonElement|null>(null)
 useEffect(()=>{
  const screen=matchMedia('(max-width:760px)')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const resize=()=>setNarrow(screen.matches)
  const preferMotion=()=>setPaused(motion.matches)
  screen.addEventListener('change',resize)
  motion.addEventListener('change',preferMotion)
  const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting))
  observer.observe(windowRef.current!)
  return ()=>{
   observer.disconnect()
   screen.removeEventListener('change',resize)
   motion.removeEventListener('change',preferMotion)
  }
 },[])
 const search=mode==='grid'?query.trim().toLowerCase():''
 const matches=gallery.map((_,i)=>i).filter(i=>{
  const item=gallery[i]
  return (!filter||item.category===filter)&&(!search||[item.name,item.code,item.caption,item.setup,item.application].some(field=>field.toLowerCase().includes(search)))
 })
 const rolling=mode==='show'&&matches.length>(narrow?1:2)
 const split=matches.length>(narrow?3:4)?Math.ceil(matches.length/2):matches.length
 const playing=visible&&!paused&&!hover&&!focused
 function resetSelection(){
  setSelection(null);setLimit(batch);setHover(false);setFocused(false)
 }
 const current=selection&&gallery[selection.index]
 const [activeVideo,setActiveVideo]=useState<string|null>(null)
 const [playbackNotice,setPlaybackNotice]=useState('')
 const playbackRequest=useRef(0)
 useEffect(()=>{
  playbackRequest.current++
  setActiveVideo(null)
  setPlaybackNotice('')
 },[selection])
 async function playStage(step:number){
  const request=++playbackRequest.current
  const sand=current?.media==='lab'||current?.media==='k12'
  const type=sand?(step===0?'setup':'application'):(step===0||step===2?'setup':'application')
  const video=detail.current?.querySelector<HTMLVideoElement>('video[data-guide="'+type+'"]')
  if(!video)return
  detail.current?.querySelectorAll('video').forEach(item=>item.pause())
  setActiveVideo(type)
  setPlaybackNotice('')
  video.muted=true
  try{
   // Seeking before metadata loads is handled after play has initialized the resource.
   await video.play()
   if(request!==playbackRequest.current){return}
   video.currentTime=sand?[0,26.4,29.6,32.8][step]:(step===2||step===3?6:0)
   video.closest('figure')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'nearest'})
  }catch{
   if(request===playbackRequest.current)setPlaybackNotice('请点击视频播放按钮，查看本阶段演示。')
  }
 }
 useLayoutEffect(()=>{
  if(!selection||!detail.current||!landing.current)return
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const panel=detail.current
  function reveal(){
   panel.focus({preventScroll:true})
   panel.scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'})
  }
  if(reduced||!windowRef.current){reveal();return}
  const origin=activeCard.current?.parentElement
  return scatterToDetails(origin??windowRef.current,landing.current,panel,reveal)
 },[selection])
 function backToGallery(){
  detail.current?.querySelectorAll('video').forEach(video=>video.pause())
  const card=activeCard.current?.isConnected?activeCard.current:windowRef.current?.querySelector<HTMLButtonElement>('button[tabindex="0"]')
  card?.focus({preventScroll:true})
  card?.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 }
 function card(i:number,tabIndex:number){
  const c=gallery[i]
  return <div key={c.media} className={'paradigmSlide tone'+i%6} data-selected={selection?.index===i}>
    <button type="button" tabIndex={tabIndex} aria-controls="paradigmDetails" aria-expanded={selection?.index===i}
     onPointerMove={e=>{
      if(e.pointerType!=='mouse'||e.buttons)return
      const button=e.currentTarget,box=button.getBoundingClientRect()
      button.style.setProperty('--dx',((e.clientX-box.left)/box.width-.5)*16+'px')
      button.style.setProperty('--dy',((e.clientY-box.top)/box.height-.5)*12+'px')
     }}
     onKeyDown={e=>{
      const grid=windowRef.current
      if(rolling||!grid||!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return
      const buttons=Array.from(grid.querySelectorAll<HTMLButtonElement>('.paradigmSlide button'))
      const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length
      const offset=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:e.key==='ArrowUp'?-columns:columns
      e.preventDefault()
      buttons[(buttons.indexOf(e.currentTarget)+offset+buttons.length)%buttons.length].focus()
     }}
     onClick={e=>{activeCard.current=e.currentTarget;setSelection({index:i})}}>
     <span className="paradigmCover"><ParadigmArt media={c.media}/></span>
     <span className="paradigmCode"><b>{number(i)}</b> / {c.code}</span>
     <span className="paradigmCopy"><span className="paradigmName">{c.name}</span>
      <span className="paradigmQuestion">{c.caption}</span>
     </span>
     <svg className="paradigmOpen" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14"/></svg>
    </button>
   </div>
 }
 return <><section className="paradigmGallery" aria-label="范式展示橱窗">
  <div className="paradigmHead">
   <div><small>02　/　EEG PARADIGMS</small><h1>脑电采集范式</h1></div>
   <div className="showcaseTools">
    <div className="paradigmFilters" role="group" aria-label="筛选范式">
     {categories.map((label,i)=><button key={label} type="button" aria-pressed={filter===i}
      onClick={()=>{if(filter!==i){setFilter(i);resetSelection()}}}>{label}<sup>{i===0?gallery.length:gallery.filter(c=>c.category===i).length}</sup></button>)}
    </div>
    <div className="showcaseModes" role="group" aria-label="浏览方式">
     <button type="button" aria-pressed={mode==='show'} onClick={()=>{if(mode!=='show'){setMode('show');resetSelection()}}}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5.5" y="3" width="9" height="14" rx="1.5"/><path d="M2 6v8m16-8v8"/></svg>展播
     </button>
     <button type="button" aria-pressed={mode==='grid'} onClick={()=>{if(mode!=='grid'){setMode('grid');resetSelection()}}}>
      <svg viewBox="0 0 20 20" aria-hidden="true">{[3,11].flatMap(x=>[3,11].map(y=><rect key={x+'-'+y} x={x} y={y} width="6" height="6" rx="1"/>))}</svg>目录
     </button>
    </div>
   </div>
  </div>
  {mode==='grid'&&<div className="directorySearch">
   <svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="m12 12 6 6"/></svg>
   <input type="search" aria-label="搜索范式" placeholder="搜索名称、缩写或应用" value={query} onChange={e=>{setQuery(e.target.value);resetSelection()}}/>
   <span role="status">{matches.length} 项</span>
  </div>}
  <div className={'paradigmWindow'+(rolling?' isRolling':mode==='show'?' paired':'')} ref={windowRef}
    onPointerEnter={e=>{if(e.pointerType==='mouse')setHover(true)}}
    onPointerLeave={()=>setHover(false)}
    onFocus={e=>setFocused(e.target.matches(':focus-visible'))} onBlur={()=>setFocused(false)}>
   {rolling?<>
    <ShowcaseLane key={filter+'-top'} items={matches.slice(0,split)} reverse={false} running={playing} renderCard={card}/>
    {split<matches.length&&<ShowcaseLane key={filter+'-bottom'} items={matches.slice(split)} reverse running={playing} renderCard={card}/>}
   </>:matches.slice(0,limit).map(i=>card(i,0))}
  </div>
  {rolling&&<div className="showcaseFoot">
   <button type="button" onClick={()=>setPaused(!paused)} aria-label={paused?'继续轮播':'暂停轮播'}>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d={paused?'M4 2 14 8 4 14Z':'M4 2h2v12H4zm6 0h2v12h-2z'}/></svg>
    {paused?'继续轮播':'暂停轮播'}
   </button>
   <span>左右拖动浏览　·　选择卡片查看演示</span>
  </div>}
  {mode==='grid'&&matches.length===0&&<p className="noParadigms">没有找到匹配的范式。<button onClick={()=>{setQuery('');setFilter(0)}}>清除筛选</button></p>}
  {mode==='grid'&&matches.length>limit&&<button type="button" className="moreParadigms" onClick={()=>setLimit(n=>n+batch)}>加载更多 ↓</button>}
 </section>
 {current&&selection&&<section className={'paradigmDetails guidePanel tone'+selection.index%6} id="paradigmDetails" ref={detail} tabIndex={-1} aria-labelledby="paradigmDetailTitle">
 <button className="paradigmReturn" onClick={backToGallery}>↑　返回范式橱窗</button>
 <div className={'paradigmLanding tone'+selection.index%6} ref={landing}>
 <svg viewBox="0 0 600 96" preserveAspectRatio="none" aria-hidden="true"><polyline points={traces[selection.index]??traces[0]}/></svg>
 <div><small>{number(selection.index)}　/　{current.code}</small><h2 id="paradigmDetailTitle">{current.name}</h2><p>{current.title}</p></div></div>
<ExperimentFlow key={current.media} current={current} onStage={playStage}/>{playbackNotice&&<p role="status">{playbackNotice}</p>}<div className="paradigmMedia">
 {([['setup','设备布置',current.setup],['application','典型应用',current.application]] as const).map(([type,label,description])=>{
  const path='./paradigm-media/'+current.media+'-'+type
  const sand=current.media==='lab'||current.media==='k12'
  const revision=sand?'?v=sand-flow-v3':''
  return <figure key={path} className={activeVideo===type?'playingGuide':undefined}><figcaption><h3>{label}</h3><span>{description}</span></figcaption>
   <video data-guide={type} controls playsInline preload="metadata" poster={path+(sand?'.png':'.webp')+revision} src={path+'.mp4'+revision} aria-label={current.name+' · '+description} onPlay={e=>{const active=e.currentTarget;setActiveVideo(type);detail.current?.querySelectorAll('video').forEach(v=>{if(v!==active)v.pause()})}}/>
  </figure>
 })}
 </div><details className="paradigmNotes"><summary>实验说明与经典案例</summary>
 <p>{current.purpose}{current.scene}</p><p>视频为教学示意。电极图标出本例关注的通道，参考与接地请按所用设备的说明设置。</p>
 <p>{current.example}</p><a href={current.url} target="_blank" rel="noreferrer">{current.source} ↗</a>
 </details><div className="guideActions">{current.media==='mi'&&<a href="#/guide/brain/project">动手复现运动想象项目 →</a>}<a href={'#/guide/custom/'+current.media}>按此任务定制采集 →</a><a href={current.href}>{current.next} →</a></div></section>}</>
}

function ExperimentFlow({current,onStage}:{current:typeof cases[number],onStage:(step:number)=>void}){
 const [step,setStep]=useState(0)
 const steps=[
  {name:'布置设备',text:current.setup,role:'刺激设备 → 参与者 → 放大器 → 采集电脑'},
  {name:'执行任务',text:current.task,role:'参与者 · 跟随提示'},
  {name:'记录事件',text:current.event,role:'采集端 · 对齐任务时间'},
  {name:'观察结果',text:current.analysis,role:'分析端 · 比较脑电响应'}
 ]
 const selected=steps[step]
 return <div className="experimentFlow">
  <div className="experimentSteps" aria-label="实验流程">
   {steps.map((item,index)=><button key={item.name} type="button" aria-pressed={step===index} aria-controls="experimentStage" onClick={()=>{setStep(index);onStage(index)}}>
    <span aria-hidden="true">0{index+1}</span>{item.name}
   </button>)}
  </div>
  <div id="experimentStage" className={'experimentStage stage'+step} aria-live="polite">
   <div><small>{selected.role}</small><p>{selected.text}</p></div>
  </div>
 </div>
}

// 卡面以示意曲线区分自发节律、幅度变化、周期响应和事件瞬变。
const traces=cases.map((_,i)=>Array.from({length:601},(_,x)=>{
 const t=x/600
 const y=[
  (14+8*Math.sin(t*10))*Math.sin(t*102)+3*Math.sin(t*165),
  (22-16*Math.exp(-((t-.55)**2)/.035))*Math.sin(t*126),
  17*Math.sin(t*96)+5*Math.sin(t*192),
  3*Math.sin(t*40)+12*Math.exp(-((t-.4)**2)/.001)-31*Math.exp(-((t-.50)**2)/.003)+9*Math.exp(-((t-.63)**2)/.004)
 ][i]
 return x+','+(48+y).toFixed(1)
}).join(' '))
