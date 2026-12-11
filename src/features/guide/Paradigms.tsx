import {scatterToDetails} from './scatterToDetails'
import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {regionUrl} from '../../app/routes'
import './paradigms.css'
const cases=[
 {name:'静息态',media:'rest',setup:'注视点、枕区电极与条件标记',application:'比较睁眼和闭眼的基础节律',purpose:'比较睁眼与闭眼条件下的基础节律。',scene:'在安静房间中，让参与者坐定，分段记录睁眼注视和闭眼静息。采集员在切换条件时写入标记，并备注眨眼或身体移动。',title:'睁眼与闭眼时，背景节律怎样变化？',task:'分别记录睁眼、闭眼的安静片段。',event:'在每段开始与结束时标注条件，单独保留基线。',analysis:'比较两种条件的枕区功率谱，检查眼动、眨眼和异常通道。',example:'PhysioNet 的 EEGMMIDB 前两个 run 分别记录睁眼和闭眼，每段一分钟。',source:'PhysioNet 数据与协议',url:'https://physionet.org/content/eegmmidb/1.0.0/',next:'练习读取波形',href:'#/guide/start'},
 {name:'运动想象',media:'mi',setup:'方向提示屏、中央区电极与试次标记',application:'用运动想象控制小车转向',purpose:'从试次脑电中区分想象动作的类别。',scene:'屏幕交替提示左手或右手，参与者保持双手放松，按提示想象动作。每次提示后设置休息段，同时记录类别和试次编号。',title:'能否从脑电区分想象中的左右手运动？',task:'看到提示后想象相应手部动作，按试次安排休息。',event:'保留提示时刻、类别和 run 编号，同一事件码的含义取决于任务。',analysis:'按提示截取片段，比较感觉运动区节律；用独立测试试次评估分类。',example:'EEGMMIDB 同时包括实际运动与运动想象。平台另有独立的 CSP / LDA 模型回放，可观察预测如何驱动小车。',source:'PhysioNet 实验设计',url:'https://physionet.org/content/eegmmidb/1.0.0/',next:'查看运动想象模型',href:regionUrl('left-frontal','models')},
 {name:'视觉稳态响应',media:'ssvep',setup:'多目标显示屏、枕区电极与刺激同步',application:'通过注视选择字符',purpose:'根据稳定的视觉诱发响应识别注视目标。',scene:'在受控视觉刺激实验中，参与者依提示注视不同目标。采集端同步记录刺激参数、目标编号和试次时间，供离线解码对照。',title:'注视不同目标时，能否解码目标类别？',task:'在 SSVEP 采集中，参与者按照提示注视周期性变化的目标。',event:'记录目标编号、刺激开始和结束时刻，保存目标与频率的对应关系。',analysis:'比较目标频率及谐波的响应，或用 CCA 与参考信号匹配。',example:'平台的 Lee2019 四向回放与 UCSD 十二目标回放可用于比较窗口长度、模型和试次预测。',source:'OpenBMI 原始研究',url:'https://doi.org/10.1093/gigascience/giz002',next:'查看视觉解码回放',href:regionUrl('left-occipital','models')},
 {name:'事件相关电位',media:'erp',setup:'耳机、反应键与中线电极',application:'从听觉目标检测中提取事件相关电位',purpose:'观察目标出现后按事件对齐的平均脑电响应。',scene:'耳机播放常见音和偶尔出现的目标音，参与者听到目标音时按键。采集端分别记录声音起始和按键时刻，以便对齐刺激与行为。',title:'偶尔出现的目标，会引起怎样的事件相关响应？',task:'在常见刺激之间插入少量目标，要求参与者识别目标。',event:'为目标和非目标分别写入刺激出现时刻，并单独记录行为反应。',analysis:'对齐刺激时刻，进行基线校正与分条件平均，比较两条 ERP 波形。',example:'OpenBMI 将 ERP、运动想象和 SSVEP 纳入同一套公开研究。可在原始研究中核对任务设计与分析流程。',source:'OpenBMI 原始研究',url:'https://doi.org/10.1093/gigascience/giz002',next:'比较设备参数',href:'#/guide/devices'}
]
const gallery=[...cases,{name:'受控实验室采集',media:'lab',title:'在真实工作场景中，怎样采集脑电？',purpose:'从设备布置，到数据与事件对齐。',setup:'参与者区、脑电放大器与观察控制区',application:'提示—反应任务中的脑电与事件记录',scene:'参与者在独立区域跟随屏幕提示完成按键任务，采集员在观察控制区监测波形。这里展示共用采集场景，具体试次设计由研究方案决定。',task:'先注视中心，出现目标提示后按键，再进入休息段。',event:'分别记录提示出现与按键响应时刻；光电检测、眼动、肌电和摄像按需配置。Trigger 接口仍待验证。',analysis:'保存原始脑电与事件，检查时间对齐、异常通道及行为记录。',example:'本例根据提供的实验室场景图简化绘制。波形与事件均为教学示意，不代表实际采集结果；辅助设备与同步方式需按实际方案验证。',source:'查看设备与采集准备',url:'#/guide/devices',next:'比较设备参数',href:'#/guide/devices'}]
gallery.push({name:'K12 教学体验',media:'k12',title:'把脑电变成一堂看得见的科学课',purpose:'通过观察、回应和讨论，认识脑电信号、事件与干扰。',setup:'教学大屏、教师电脑、学生反应键与可选脑电演示设备',application:'图形提示任务与脑电示例观察',scene:'教师组织一节约 15–20 分钟的科学体验课：先搭建课堂场景，再让学生观察静态图形提示、用按键回应，最后一起解释示例波形。默认使用模拟或预录脑电，可由教师演示设备。',task:'看到圆形时按键，其他图形保持等待；每次提示之间留出休息，不使用闪烁刺激。',event:'记录提示类型与按键事件；将其与示例脑电时间轴并列讲解。示例脑电不代表本次学生的实际反应。',analysis:'识别提示和响应的先后关系，再比较平稳片段与眨眼干扰示例。波形不能直接用于给学生的专注力、智力或成绩打分。',example:'建议分层：小学低年级以教师演示、图形观察为主；小学高年级练习事件记录和干扰识别；初高中可进一步讨论采样、时间对齐与实验变量。实际佩戴采集需确认设备适龄适配，在监护人同意和学生自愿的前提下开展；不公开个人脑电或做学生排名。本卡为教学方案示例，参考资料并非本方案的有效性验证。',source:'课堂脑电科普 · Frontiers for Young Minds',url:'https://kids.frontiersin.org/articles/10.3389/frym.2020.00096/full',next:'进入图形化新手实验',href:'#/guide/start'})
const textLengths=gallery.map(c=>Array.from(c.name+c.title).length)
const shortest=Math.min(...textLengths),longest=Math.max(...textLengths)
const textWeights=textLengths.map(length=>(length-shortest)/Math.max(1,longest-shortest))
export function Paradigms(){
 const [selection,setSelection]=useState<{index:number}|null>(null)
 const windowRef=useRef<HTMLDivElement>(null),detail=useRef<HTMLElement>(null),landing=useRef<HTMLDivElement>(null)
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
  return scatterToDetails(windowRef.current,landing.current,panel,reveal)
 },[selection])
 const motion=useRef({offset:0,hover:false,focus:false,dragX:null as number|null,swiped:false,step:1})

 useEffect(()=>{
  const frame=windowRef.current!
  const cards=Array.from(frame.querySelectorAll<HTMLElement>('.paradigmSlide'))
  const state=motion.current
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const positions:number[]=[],heights:number[]=[]
  let period=0,wrapMargin=0
  function layout(){
   const width=frame.clientWidth
   const base=Math.min(280,Math.max(150,width*.37))
   const widths=textWeights.map(weight=>base*(.78+.62*weight))
   const rowWidths=[0,0]
   widths.forEach((w,i)=>{rowWidths[i%2]+=w})
   wrapMargin=Math.max(...widths)+12
   period=Math.max((width+wrapMargin)/2,width*.83,Math.max(...rowWidths)+50)/2
   const cursors=[0,period*.44]
   // 每行重复两个周期，错开第二行起点，卡片越过边界后从屏幕外接续。
   widths.forEach((w,i)=>{
    const lane=i%2,count=Math.ceil((gallery.length-lane)/2)
    const gap=(period*2-rowWidths[lane])/count
    positions[i]=cursors[lane];cursors[lane]+=w+gap
    heights[i]=(width<520?207:220)-42*textWeights[i]

   })
   state.step=period
   cards.forEach((card,n)=>{
    const i=n%gallery.length
    card.style.width=widths[i]+'px'
    card.style.height=heights[i]+'px'
    card.dataset.start=String(positions[i]/period)
   })
  }
  layout()
  const resize=new ResizeObserver(layout)
  resize.observe(frame)
  let previous=performance.now(),id=0,elapsed=0
  function paint(time:number){
   const dt=Math.min((time-previous)/1000,.05);previous=time
   if(!reduced.matches&&!state.hover&&!state.focus&&state.dragX===null){
    state.offset-=dt*32/state.step
    elapsed+=dt
   }
   cards.forEach((card,n)=>{
    const i=n%gallery.length
    const cycle=period*2
    const copy=Math.floor(n/gallery.length)
    const raw=positions[i]+state.offset*period+copy*cycle
    const x=((raw+wrapMargin)%(2*cycle)+2*cycle)%(2*cycle)-wrapMargin
    const phase=(elapsed/(11+i*.9)+i*.21)%1
    // 每张卡以自己的节奏翻一周，其余时间正面略微摆动。
    const turn=Math.min(1,phase/.30)
    const yaw=reduced.matches?0:360*turn*turn*(3-2*turn)+7*Math.sin(phase*2*Math.PI)
    const margin=18+7*Math.sin(i*2)
    const y=(i%2===0?margin:frame.clientHeight-heights[i]-margin)+(reduced.matches?0:4*Math.sin(elapsed*.7+i))
    const depth=reduced.matches?0:Math.sin(elapsed*.25+i*1.8)
    card.style.setProperty('--depth-scale',String(1+depth*.035))
    card.style.setProperty('--edge-light',String(.18+.18*Math.abs(Math.sin(yaw*Math.PI/180))))
    card.style.transform='translate('+x+'px,'+y+'px)'
    card.style.setProperty('--spin',yaw+'deg')
    card.style.setProperty('--readable',Math.cos(yaw*Math.PI/180)<0?'-1':'1')
   })
   id=requestAnimationFrame(paint)
  }
  id=requestAnimationFrame(paint)
  return ()=>{cancelAnimationFrame(id);resize.disconnect()}
 },[])
 return <><section className="paradigmGallery" aria-label="范式展示橱窗">
 <div className="paradigmWindow" ref={windowRef}
 onPointerEnter={e=>{if(e.pointerType==='mouse')motion.current.hover=true}}
 onPointerLeave={e=>{if(e.pointerType==='mouse')motion.current.hover=false}}
 onFocus={e=>{motion.current.focus=e.target.matches(':focus-visible')}} onBlur={()=>{motion.current.focus=false}}
 onTouchStart={e=>{motion.current.dragX=e.touches[0].clientX;motion.current.swiped=false}}
 onTouchMove={e=>{
  const state=motion.current,x=e.touches[0].clientX
  if(state.dragX===null)return
  const dx=x-state.dragX
  if(!state.swiped&&Math.abs(dx)<8)return
  state.swiped=true;state.offset+=dx/state.step;state.dragX=x
 }} onTouchEnd={()=>{motion.current.dragX=null}} onTouchCancel={()=>{motion.current.dragX=null}}>
 {[...gallery,...gallery].map((c,n)=>{const i=n%gallery.length;return <div className={'paradigmSlide tone'+i} key={n}
 onPointerMove={e=>{
  if(e.pointerType==='touch')return
  const tile=e.currentTarget,rect=tile.getBoundingClientRect()
  tile.style.setProperty('--yaw',((e.clientX-rect.left)/rect.width*26-13)+'deg')
  tile.style.setProperty('--pitch',(9-(e.clientY-rect.top)/rect.height*18)+'deg')
 }}
 onPointerLeave={e=>{
  e.currentTarget.style.removeProperty('--yaw')
  e.currentTarget.style.removeProperty('--pitch')
 }}>
 <button type="button" tabIndex={n<gallery.length?0:-1} aria-controls="paradigmDetails" aria-label={c.name+'，查看范式功能'}
 onFocus={e=>{
  if(!e.currentTarget.matches(':focus-visible'))return
  motion.current.offset=.08-Number(e.currentTarget.parentElement?.dataset.start)
 }}
 onKeyDown={e=>{motion.current.swiped=false;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();const buttons=windowRef.current!.querySelectorAll<HTMLButtonElement>('button[tabindex="0"]');buttons[(i+(e.key==='ArrowRight'?1:-1)+gallery.length)%gallery.length].focus({preventScroll:true})}}}
 onPointerDown={()=>{motion.current.swiped=false}} onClick={()=>{if(!motion.current.swiped)setSelection({index:i})}}>
 {c.media==='lab'?<svg viewBox="165 0 370 100" aria-hidden="true"><path d="M180 25a15 15 0 1 0 30 0a15 15 0 1 0-30 0M184 45Q174 60 186 76H221L235 94M205 45L215 62H245M259 15H330V61H259ZM295 62V76M245 77H350M355 55H392V79H355M210 20Q240 1 250 50T354 65M410 65H438M438 20H520V78H438"/><polyline points="445,49 455,49 461,36 470,63 480,43 489,49 512,49"/></svg>:<svg viewBox="0 0 600 96" preserveAspectRatio="none" aria-hidden="true"><path d="M0 48H600" className="signalAxis"/><polyline points={traces[i]??traces[2]}/></svg>}
 <span className="paradigmName">{c.name}</span><span className="paradigmQuestion">{c.title}</span><span className="paradigmOpen">{c.media==='lab'?'观看采集演示 ↗':c.media==='k12'?'走进教学课堂 ↗':'查看功能 ↗'}</span>
 </button></div>})}</div>
 </section>
 {current&&selection&&<section className={'paradigmDetails guidePanel tone'+selection.index} id="paradigmDetails" ref={detail} tabIndex={-1} aria-labelledby="paradigmDetailTitle">
 <div className={'paradigmLanding tone'+selection.index} ref={landing}>
 <svg viewBox="0 0 600 96" preserveAspectRatio="none" aria-hidden="true"><polyline points={traces[selection.index]??traces[0]}/></svg>
 <h2 id="paradigmDetailTitle">{current.name}</h2><p>{current.purpose}</p></div>
<ExperimentFlow key={current.media} current={current} onStage={playStage}/>{playbackNotice&&<p role="status">{playbackNotice}</p>}<div className="paradigmMedia">
 {([['setup','设备布置',current.setup],['application','典型应用',current.application]] as const).map(([type,label,description])=>{
  const path='./paradigm-media/'+current.media+'-'+type
  const sand=current.media==='lab'||current.media==='k12'
  const revision=sand?'?v=sand-unified-1':''
  return <figure key={path} className={activeVideo===type?'playingGuide':undefined}><figcaption><h3>{label}</h3></figcaption>
   <video data-guide={type} controls playsInline preload="metadata" poster={path+(sand?'.png':'.webp')+revision} src={path+'.mp4'+revision} aria-label={current.name+' · '+description} onPlay={e=>{const active=e.currentTarget;setActiveVideo(type);detail.current?.querySelectorAll('video').forEach(v=>{if(v!==active)v.pause()})}}/>
  </figure>
 })}
 </div><details className="paradigmNotes"><summary>实验说明与经典案例</summary>
 <p>{current.scene}</p><p>视频为教学示意。电极图标出本例关注的通道，参考与接地请按所用设备的说明设置。</p>
 <p>{current.example}</p><a href={current.url} target="_blank" rel="noreferrer">{current.source} ↗</a>
 </details><div className="guideActions">{current.media==='mi'&&<a href="#/guide/start/project">动手复现运动想象项目 →</a>}<a href={current.href}>{current.next} →</a></div></section>}</>
}

function ExperimentFlow({current,onStage}:{current:typeof cases[number],onStage:(step:number)=>void}){
 const [step,setStep]=useState(0)
 const steps=[
  {name:'布置设备',icon:'▣',text:current.setup,role:'刺激设备 → 参与者 → 放大器 → 采集电脑'},
  {name:'执行任务',icon:'◎',text:current.task,role:'参与者 · 跟随提示'},
  {name:'记录事件',icon:'⚑',text:current.event,role:'采集端 · 对齐任务时间'},
  {name:'观察结果',icon:'∿',text:current.analysis,role:'分析端 · 比较脑电响应'}
 ]
 const selected=steps[step]
 return <div className="experimentFlow">
  <div className="experimentSteps" aria-label="实验流程">
   {steps.map((item,index)=><button key={item.name} type="button" aria-pressed={step===index} aria-controls="experimentStage" onClick={()=>{setStep(index);onStage(index)}}>
    <span aria-hidden="true">{item.icon}</span>{item.name}
   </button>)}
  </div>
  <div id="experimentStage" className={'experimentStage stage'+step} aria-live="polite">
   <div className="experimentDiagram" aria-hidden="true">
    {['▣','◎','▤','∿'].map((symbol,index)=><div key={symbol} className={index===step?'active':''}><i>{symbol}</i><span>{['提示','参与者','记录','分析'][index]}</span></div>)}
   </div>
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
