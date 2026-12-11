import {useEffect,useRef,useState} from 'react'
import {groups,regions} from '../atlas/regions'
import {regionUrl} from '../../app/routes'
import {RegionVisual} from '../workspace/RegionVisual'
import './brainGuide.css'
import './brainStory.css'

const anatomy=[
 {verb:'规划与行动',place:'大脑前部',example:'准备伸手拿杯子',detail:'额叶参与计划、决策和随意运动。初级运动皮层位于额叶后部，与身体运动控制有关。',connection:'运动想象研究常关注感觉运动区节律的变化；想象动作与真正执行动作是不同的任务。',myth:'一次决策涉及多个脑区协作，不能把额叶当成单独的“指挥中心”。'},
 {verb:'身体与空间',place:'大脑顶部，额叶后方',example:'闭着眼找到手的位置',detail:'顶叶整合触觉和身体位置信息，也参与空间注意，让身体感觉与周围环境联系起来。',connection:'空间导航是理解感觉与行动配合的例子；平台迷宫的控制信号来源要以具体实验范式为准。',myth:'应用在屏幕上做空间导航，并不意味着它直接读取了顶叶活动。'},
 {verb:'听觉与记忆',place:'大脑两侧，靠近耳部',example:'听出熟悉的声音',detail:'颞叶参与听觉处理，也与语言理解、记忆有关。听到声音、理解词义和回忆经历需要不同网络配合。',connection:'听觉研究需要对齐声音出现的时刻，再分析相应时间窗口内的脑电变化。',myth:'“某脑区参与记忆”不等于一段记忆完整地存放在这个脑区。'},
 {verb:'视觉加工',place:'大脑后部',example:'从一行字里找到目标',detail:'枕叶参与视觉信息处理。识别文字、理解句意和寻找目标，还需要其他脑区共同参与。',connection:'视觉稳态诱发电位（SSVEP）研究常观察枕区电极记录的节律，并用模型区分注视目标。',myth:'枕区电极记录的是混合电信号，不是眼前画面的像素。'},
 {verb:'协调与校准',place:'大脑后下方',example:'端杯时调整手腕',detail:'小脑参与平衡、动作协调和运动学习，帮助动作在时间与力度上更准确。',connection:'康复研究可结合任务表现、动作传感器和神经信号，评估练习前后的变化。',myth:'仅凭普通头皮 EEG，不能直接把某条波形解释为小脑的独立活动。'},
 {verb:'维持基本功能',place:'大脑下方，与脊髓连接',example:'呼吸与保持觉醒',detail:'脑干参与呼吸、心率调节和觉醒等基本功能，也是大脑与身体之间的重要通路。',connection:'睡眠和觉醒研究通常结合多种生理信号及实验条件，不依赖单个脑区标签。',myth:'头皮 EEG 不会为脑干提供一条可单独读取的专属通道。'}
]
export const scenes=[
 {name:'伸手拿杯子',steps:[{region:3,title:'看见杯子',text:'视觉信息帮助我们辨认杯子的位置与外形。'},{region:1,title:'定位目标',text:'把看到的位置与手、身体的空间信息结合。'},{region:0,title:'计划并发起动作',text:'组织伸手的动作，调整运动指令。'},{region:4,title:'调整力度与时序',text:'结合反馈修正动作，让手准确接近杯子。'}]},
 {name:'听到名字后转头',steps:[{region:2,title:'处理声音',text:'听觉系统处理声音，相关网络参与辨认熟悉的名字。'},{region:1,title:'关注声音方向',text:'空间注意与感觉信息帮助确定要关注的位置。'},{region:0,title:'组织回应',text:'形成转头或回答的行动计划。'},{region:4,title:'协调转头动作',text:'协调动作时序，让转头更平稳。'}]},
 {name:'注视屏幕目标',steps:[{region:3,title:'处理视觉刺激',text:'视觉系统响应屏幕上的目标及其变化。'},{region:1,title:'分配空间注意',text:'将注意指向任务要求的位置。'},{region:0,title:'保持任务目标',text:'根据任务规则维持当前意图；后续还需电极和模型才能形成控制指令。'}]}
]
const pipeline=[
 {name:'神经活动',title:'许多神经元共同活动',text:'神经元通过电与化学信号交流。头皮脑电主要反映大量神经元活动产生的电位变化，不是逐个神经元的放电记录。',hint:'活动源 → 电位变化'},
 {name:'电极采集',title:'在头皮记录电位差',text:'电极相对于参考记录信号。头部组织会影响电位分布，一个通道通常包含多个来源；眨眼、肌肉活动和接触问题也可能混入记录。',hint:'电极 → 放大 → 采样'},
 {name:'信号处理',title:'保留可分析的片段',text:'结合事件标记截取数据，检查坏通道与伪迹，再选择合适的滤波与特征。处理方法应与研究问题相匹配。',hint:'检查质量 → 分段 → 特征'},
 {name:'模型解码',title:'从特征估计任务类别',text:'模型根据训练数据估计当前任务类别，例如左右手运动想象或注视目标。需要使用独立数据评估结果，预测也可能出错。',hint:'特征 → 模型 → 预测'},
 {name:'应用反馈',title:'把预测变成可见反馈',text:'应用将预测映射到选择、移动等操作，反馈帮助用户了解结果。实际体验还受到延迟、误判和交互设计的影响。',hint:'预测 → 操作 → 用户反馈'}
]

function StageGraphic({stage}:{stage:number}){
 return <svg className="brainStageGraphic" viewBox="0 0 440 190" role="img" aria-label={pipeline[stage].name+'示意图'}>
  {stage===0&&<g className="stageLines"><path d="M64 96 C120 90 132 45 194 54 S300 138 372 80 M64 96 C125 120 151 151 208 130 S309 55 372 80"/>{[[64,96],[194,54],[208,130],[372,80]].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r="16" className="stageHalo"/><circle cx={x} cy={y} r="4" className="stageDot"/></g>)}</g>}
  {stage===1&&<g className="stageLines"><path d="M112 145 C112 24 327 24 327 145 M134 145 C134 49 305 49 305 145 M72 150 H368"/>{[145,182,220,258,295].map((x,i)=><g key={x}><line x1={x} y1={i===2?49:i===1||i===3?55:77} x2={x} y2={i===2?31:i===1||i===3?37:59}/><circle className="stageDot" cx={x} cy={i===2?49:i===1||i===3?55:77} r="4"/></g>)}</g>}
  {stage===2&&<g className="stageLines"><path d="M38 120 H405 M38 65 H405" className="stageFaint"/><path d="M38 65 L62 57 72 83 87 45 103 76 120 60 137 69 150 45 165 79 181 63 197 68 212 48 228 78 243 65 260 69 278 57 295 70 312 62 330 67 350 62 369 65 405 65"/><path d="M38 120 Q53 90 68 120 T98 120 T128 120 T158 120 T188 120 T218 120 T248 120 T278 120 T308 120 T338 120 T368 120 T398 120"/><text x="38" y="40">输入</text><text x="38" y="164">处理示意</text></g>}
  {stage===3&&<g className="stageLines">{[75,130,185].map((y,i)=><g key={y}><path d={`M85 ${y-20} L210 95 L350 55 M210 95 L350 135`}/><circle cx="85" cy={y-20} r="5" className="stageDot"/></g>)}<circle cx="210" cy="95" r="22" className="stageHalo"/><circle cx="210" cy="95" r="7" className="stageDot"/><circle cx="350" cy="55" r="5" className="stageDot"/><circle cx="350" cy="135" r="5" className="stageDot"/><text x="57" y="178">特征</text><text x="195" y="178">模型</text><text x="327" y="178">预测</text></g>}
  {stage===4&&<g className="stageLines"><circle cx="220" cy="92" r="63"/><circle cx="220" cy="92" r="42" className="stageFaint"/><path d="M220 54 V92 L250 110 M105 92 H145 M295 92 H335"/><circle cx="220" cy="92" r="5" className="stageDot"/><text x="180" y="180">交互反馈</text></g>}
 </svg>
}

function SceneNetwork({items,step,onSelect,onOpen}:{items:(typeof scenes)[number]['steps'];step:number;onSelect:(index:number)=>void;onOpen:(region:number)=>void}){
 const network=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const root=network.current;if(!root)return
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0,start=0,visible=false
  const tick=(now:number)=>{
   if(!visible||media.matches)return
   if(!start)start=now
   const phase=((now-start)%6000)/6000
   const svg=root.querySelector<SVGElement>('.sceneSignal')!,bounds=svg.getBoundingClientRect()
   root.style.setProperty('--wave-position',`${phase*120-10}%`)
   root.querySelectorAll<HTMLElement>('.sceneNode').forEach(node=>{
    const dot=node.querySelector('i')!.getBoundingClientRect()
    const position=(dot.left+dot.width/2-bounds.left)/Math.max(1,bounds.width)
    node.classList.toggle('isReceiving',Math.abs(position-(phase*1.2-.1))<.045)
   })
   frame=requestAnimationFrame(tick)
  }
  const sync=()=>{cancelAnimationFrame(frame);root.classList.toggle('waveStatic',media.matches);if(visible&&!media.matches)frame=requestAnimationFrame(tick);else root.querySelectorAll('.isReceiving').forEach(n=>n.classList.remove('isReceiving'))}
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()});observer.observe(root);media.addEventListener('change',sync)
  return ()=>{cancelAnimationFrame(frame);observer.disconnect();media.removeEventListener('change',sync)}
 },[items])
 return <div ref={network} className="sceneNetwork" role="group" aria-label="选择场景中的脑区步骤"><svg className="sceneSignal" viewBox="0 0 1000 36" preserveAspectRatio="none" aria-hidden="true"><path className="sceneSignalBase" d="M0 18 H1000"/><path className="sceneSignalWave" d="M0 18 H90 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H250 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H410 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H570 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H730 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H890 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H1000"/><path className="sceneSignalPulse" d="M0 18 H90 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H250 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H410 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H570 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H730 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H890 l10 -3 8 8 9 -19 10 28 10 -21 9 10 8 -3 H1000"/></svg>{items.map((item,i)=><div className="sceneNode" key={item.title}><button aria-pressed={step===i} onClick={()=>onSelect(i)}><i/><span>{groups[item.region].name}</span><strong>{item.title}</strong></button><p>{item.text}</p><button className="sceneModelLink" onClick={()=>onOpen(item.region)}>在模型中查看 ↗</button></div>)}</div>
}

function SignalJourney(){
 const [stage,setStage]=useState(0),[frequency,setFrequency]=useState(10),[noise,setNoise]=useState(false)
 const flowRef=useRef<HTMLDivElement>(null)
 const [paused,setPaused]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
 const [expanded,setExpanded]=useState(false)
 useEffect(()=>{
  const el=flowRef.current;if(!el)return
  let visible=false,timer:ReturnType<typeof setInterval>|undefined
  const stop=()=>{if(timer!==undefined){clearInterval(timer);timer=undefined}}
  const sync=()=>{stop();if(visible&&!document.hidden&&!paused&&!expanded)timer=setInterval(()=>setStage(n=>(n+1)%pipeline.length),4500)}
  const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;sync()},{threshold:.15})
  observer.observe(el);document.addEventListener('visibilitychange',sync)
  return ()=>{stop();observer.disconnect();document.removeEventListener('visibilitychange',sync)}
 },[paused,expanded])
 const line=Array.from({length:481},(_,i)=>{
  const t=i/480,v=22*Math.sin(2*Math.PI*frequency*t)+(noise?9*Math.sin(2*Math.PI*37*t)+32*Math.exp(-(((t-.3)/.045)**2)):0)
  return `${i+32},${75-v}`
 }).join(' ')
 return <section className="guidePanel brainJourney" aria-labelledby="journey-title"><small>03 / 从活动到交互</small><h2 id="journey-title">大脑的活动，怎样变成一条指令？</h2><div className="journeyPlayback"><p>{paused?'流程演示已暂停。':expanded?'阅读说明时暂停切换。':'流程每 4.5 秒自动切换，依次展示信号如何变成指令。'}</p><button onClick={()=>setPaused(p=>!p)} aria-pressed={paused}>{paused?'继续播放':'暂停播放'}</button></div>
 <div ref={flowRef}>
 <div className="brainPipeline" role="group" aria-label="脑机接口处理流程">{pipeline.map((p,i)=><button key={p.name} aria-pressed={stage===i} onClick={()=>setStage(i)}><small>0{i+1}</small><span>{p.name}</span>{i<4&&<span className="brainArrow" aria-hidden="true">→</span>}</button>)}</div>
 <div className="brainStageLayout"><StageGraphic stage={stage}/><div className="brainStage"><span>{pipeline[stage].hint}</span><h3>{pipeline[stage].title}</h3><details onToggle={e=>setExpanded(e.currentTarget.open)}><summary>了解这一步</summary><p>{pipeline[stage].text}</p></details></div></div>
 </div>
 <div className="brainWaveLab"><div><h3>动手观察：频率改变了什么？</h3><p>拖动滑块，让同样一秒内的波形变疏或变密；加入模拟干扰，观察记录为什么需要质量检查。</p><label htmlFor="brain-frequency">频率 <output htmlFor="brain-frequency">{frequency} Hz</output></label><input id="brain-frequency" type="range" min="2" max="30" step="1" value={frequency} onChange={e=>setFrequency(Number(e.target.value))}/><label className="brainNoise"><input type="checkbox" checked={noise} onChange={e=>setNoise(e.target.checked)}/>加入模拟干扰</label></div>
 <figure><svg viewBox="0 0 550 170" role="img" aria-label={`一秒内 ${frequency} 个周期的合成正弦波${noise?'，叠加模拟干扰':''}`}><path d="M32 25V130H512 M32 75H512 M152 25V130 M272 25V130 M392 25V130" fill="none" stroke="#dfd7e6"/><polyline points={line} stroke={noise?'#a25a39':'#71508b'} strokeWidth="2" fill="none"/><text x="32" y="153">0 s</text><text x="480" y="153">1 s</text></svg><figcaption>合成教学信号 · 任意幅值单位 · 非真实 EEG<br/>频率是每秒重复次数，不能单独判断一个人的想法或状态。</figcaption></figure></div>
 <div className="guideActions"><a href="#/guide/start">亲自分析一秒信号 →</a><a href="#/guide/paradigms">看看实验如何设计 →</a></div></section>
}

export function BrainGuide(){
 const [index,setIndex]=useState(3),[side,setSide]=useState<'left'|'right'>('left'),[scene,setScene]=useState(0),[step,setStep]=useState(0),[answer,setAnswer]=useState<number|null>(null)
 const g=groups[index],a=anatomy[index],s=scenes[scene]
 const selectedRegion=regions.find(r=>r.id===(index<4?side+'-'+g.id:g.id))!
 return <div className="brainLearning brainCommand">
  <section className="brainCommandConsole" aria-labelledby="console-title"><div className="brainConsoleBar"><div><small>NEURAL ATLAS / INTERACTIVE EXPLORATION</small><h1 id="console-title">探索大脑 <span>·</span> 发现连接</h1><p>从结构到信号，探索大脑如何参与感知、行动与交互。</p></div><span><i/> 拖动模型，自由观察</span></div>
   <div className="brainCommandView">{index<4&&<div className="brainSideSelector" role="group" aria-label="选择大脑半球"><button aria-pressed={side==='left'} onClick={()=>setSide('left')}>左半球</button><button aria-pressed={side==='right'} onClick={()=>setSide('right')}>右半球</button></div>}<RegionVisual region={selectedRegion}/></div>
   <div className="brainCommandSelect" role="group" aria-label="选择脑区">{groups.map((group,i)=><button key={group.id} aria-pressed={index===i} onClick={()=>setIndex(i)}><small>0{i+1}</small><span>{group.name}</span><i aria-hidden="true">↗</i></button>)}</div>
   <div className="brainCommandDetails" aria-live="polite"><div><small>{g.english} / {a.place}</small><h3>{g.name} <span>· {a.verb}</span></h3><p>{a.detail}</p></div><div><small>RESEARCH CONNECTION</small><h4>与脑机研究的联系</h4><p>{a.connection}</p><details className="brainMore"><summary>理解边界</summary><p className="brainCommandNote">{a.myth}</p></details><div className="guideActions">{regions.filter(r=>r.id.endsWith(g.id)).map(r=><a key={r.id} href={regionUrl(r.id)}>{r.name}资源 ↗</a>)}</div></div></div>
   <p className="brainFine">模型及分区为解剖位置示意，颜色不表示实时脑活动；复杂功能涉及多个脑区协作。</p>
  </section>
  <section className="brainScenario" aria-labelledby="scenario-title"><div className="brainSectionHeading"><div><small>02 / NETWORK IN CONTEXT</small><h2 id="scenario-title">一项活动，多个脑区协作</h2></div><p>选择一个场景，按步骤观察不同脑区在任务中的作用。</p></div><div className="guideChoices" role="group" aria-label="选择日常场景">{scenes.map((item,i)=><button key={item.name} aria-pressed={scene===i} onClick={()=>{setScene(i);setStep(0)}}>{item.name}</button>)}</div><SceneNetwork items={s.steps} step={step} onSelect={setStep} onOpen={region=>{setIndex(region);document.getElementById("console-title")?.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}}/><p className="brainFine">教学示意：脑区活动通常并行，并持续相互反馈。</p></section>
  <SignalJourney/>
  <section className="guidePanel brainQuiz" aria-labelledby="brain-quiz-title"><small>04 / 检查一下理解</small><h2 id="brain-quiz-title">枕区电极记录到了节律变化，说明什么？</h2><div className="guideChoices" role="group" aria-label="选择答案">{['已经读取了用户看到的完整画面','需要结合任务、信号质量和模型来解释','可以直接判断用户的全部想法'].map((label,i)=><button key={label} aria-pressed={answer===i} onClick={()=>setAnswer(i)}>{label}</button>)}</div>{answer!==null&&<p className="brainAnswer" role="status">{answer===1?'答对了。':'再想一想。'}脑电记录的是电位变化。解释信号需要实验条件与分析证据，模型也只在定义好的任务范围内进行预测。</p>}</section>
  <footer className="brainSources"><strong>继续探索</strong><p>位置与功能说明参考公开神经科学资料；交互图和波形用于教学。</p><a href="https://www.ninds.nih.gov/sites/default/files/2025-05/know-your-brain-brian-basics.pdf" target="_blank" rel="noreferrer">NINDS · 大脑基础图册 ↗</a><a href="https://www.nimh.nih.gov/news/media/2023/get-to-know-your-brain" target="_blank" rel="noreferrer">NIMH · 认识大脑 ↗</a><a href="#/atlas">回到三维脑区图谱 →</a></footer>
 </div>
}

