import {useEffect,useMemo,useState} from 'react'
import {regionUrl} from '../../app/routes'
import {addArtifact,parseSignalCsv,spectrum,type Artifact} from './signalMath'
import './signalLab.css'
import {LabElectrodes} from './LabElectrodes'
import './signalStudio.css'

const channels=['O1','Oz','O2']
const modes:{id:Artifact;name:string;hint:string}[]=[
 {id:'clean',name:'原始样例',hint:'这是预设的 10 Hz 正弦信号，三通道只有相位差。真实脑电通常包含多个频率成分和噪声。'},
 {id:'mains',name:'加入工频干扰',hint:'调高强度可叠加 50 Hz 成分。频谱最高峰可能来自干扰，不能直接当作脑活动结论；强度为零时不添加干扰。'},
 {id:'drift',name:'加入低频漂移',hint:'调高强度可叠加 2 Hz 的慢变化，使基线起伏；强度为零时不添加漂移。真实采集需结合电极接触与运动排查原因。'},
 {id:'clip',name:'模拟幅值截断',hint:'拖动滑块限制幅值，观察波峰变平并产生额外频率成分。已经截断的原始信息无法靠简单滤波恢复。'}
]
const questions=[
 {title:'250 Hz 采样率、3 个通道，记录 1 秒会得到多少个信号数值？',options:['250 个','750 个','3 个'],answer:1,why:'每通道每秒 250 个采样点，3 × 250 = 750 个信号数值；CSV 的时间列另计。'},
 {title:'加入工频干扰后，50 Hz 变成最高峰，首先应该怎么做？',options:['直接判断为更强的脑活动','检查干扰来源和信号质量','删除所有高频数据'],answer:1,why:'先核对原始波形、频谱与采集环境。峰值只描述信号成分，并不自动解释其来源。'},
 {title:'准备训练模型时，哪种做法更合理？',options:['在同一段数据上训练和报告效果','只保存最终分类结果','保留事件与条件，并划分训练和测试数据'],answer:2,why:'事件与条件帮助解释数据；独立测试用于评估模型在未见数据上的表现。'}
]
function points(values:number[],rate:number,scale=27){return values.map((v,i)=>`${(i/rate*600+20).toFixed(2)},${(90-v*scale).toFixed(2)}`).join(' ')}

function ArtifactControl({mode,strength,onChange}:{mode:Artifact;strength:number;onChange:(value:number)=>void}){
 if(mode==='clean')return null
 return <div className="labControl"><label htmlFor="artifact-strength">{mode==='clip'?'截断程度':'干扰强度'} <output>{Math.round(strength*100)}%</output></label><input id="artifact-strength" type="range" min="0" max="1" step="0.05" value={strength} onChange={e=>onChange(Number(e.target.value))}/><p>{mode==='clip'?`当前幅值上限：±${(1-.55*strength).toFixed(2)}`:'拖动滑块，波形即时变化；点击计算可重新查看频谱。'}</p></div>
}
function SampleProbe({values,probe,onChange}:{values:number[];probe:number;onChange:(value:number)=>void}){
 return <div className="labProbe"><div><small>拖动游标 / 读取一个采样点</small><label htmlFor="sample-probe">时间 <output>{(probe/250).toFixed(3)} s</output></label><input id="sample-probe" type="range" min="0" max={values.length-1} value={probe} onChange={e=>onChange(Number(e.target.value))}/><span>第 {probe+1} / {values.length} 点 · 幅值 {values[probe].toFixed(3)}（归一化单位）</span></div><svg viewBox="0 0 640 180" role="img" aria-label={`当前信号第 ${probe+1} 个采样点，幅值 ${values[probe].toFixed(3)}`}><polyline points={points(values,250)} fill="none" stroke="#78c8c5" strokeWidth="2"/><line x1={20+probe/250*600} x2={20+probe/250*600} y1="10" y2="170" stroke="#ecc28c" strokeDasharray="3 5"/><circle cx={20+probe/250*600} cy={90-values[probe]*27} r="5" fill="#ecc28c"/></svg></div>
}

export function SignalLab(){
 const [rows,setRows]=useState<number[][]>([]),[error,setError]=useState(false),[attempt,setAttempt]=useState(0)
 const [channel,setChannel]=useState(1),[mode,setMode]=useState<Artifact>('clean'),[analyzed,setAnalyzed]=useState(false)
 const [sampleRate,setSampleRate]=useState(50),[sampleExplored,setSampleExplored]=useState(false),[noiseExplored,setNoiseExplored]=useState(false)
 const [answers,setAnswers]=useState<Record<number,number>>({})
 const [strength,setStrength]=useState(1),[probe,setProbe]=useState(0)
 useEffect(()=>{
  const controller=new AbortController();setError(false)
  fetch(new URL('visual-signal.csv',document.baseURI),{signal:controller.signal}).then(res=>{if(!res.ok)throw Error('csv');return res.text()}).then(text=>setRows(parseSignalCsv(text))).catch(()=>{if(!controller.signal.aborted)setError(true)})
  return ()=>controller.abort()
 },[attempt])
 const values=useMemo(()=>rows.map(row=>row[channel+1]),[rows,channel])
 const processed=useMemo(()=>addArtifact(values,250,mode,strength),[values,mode,strength])
 const powers=useMemo(()=>analyzed?spectrum(processed,250):[],[processed,analyzed])
 const peak=powers.reduce((best,p)=>p.power>best.power?p:best,{frequency:0,power:0})
 const correct=questions.filter((q,i)=>answers[i]===q.answer).length
 const milestones=[sampleExplored,noiseExplored,analyzed,correct===questions.length]
 const sampleValues=Array.from({length:sampleRate},(_,i)=>Math.sin(2*Math.PI*10*i/sampleRate))
 function download(){
  const report={kind:'教学合成信号实验',channel:channels[channel],sampleRate:250,sampleCount:250,artifact:mode,strength,amplitudeUnit:'normalized arbitrary units',spectrumMethod:'demeaned DFT, |DFT|²/N², integer frequencies 1–60 Hz; not PSD',peakHz:peak.frequency,spectrum:powers,quizCorrect:correct}
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}))
  const link=document.createElement('a');link.href=url;link.download='eeg-beginner-report.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <div className="beginnerLab">
  <div className="labStudioNav" role="group" aria-label="实验步骤导航">{['采样','信号','频谱','练习'].map((label,i)=><button key={label} onClick={()=>document.getElementById('lab-step-'+i)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}><span>{milestones[i]?'✓':`0${i+1}`}</span><strong>{label}</strong><svg viewBox="0 0 100 35" aria-hidden="true"><path d={['M5 25H95 M15 10V25 M35 10V25 M55 10V25 M75 10V25','M5 18Q15 0 25 18T45 18T65 18T85 18','M15 30V20 M35 30V7 M55 30V15 M75 30V23','M25 18L40 30 75 5'][i]}/></svg></button>)}</div>
  <section className="guidePanel beginnerIntro"><small>LEARN BY DOING · 约 10 分钟</small><h2>你的第一个脑电小实验</h2><p>从“一个采样点是什么”开始，亲手给信号添加干扰，再用频谱找出变化。无需设备、无需编程。</p><p className="beginnerNotice">本课全部使用教学合成信号，幅值为归一化单位，不代表真实测量或医学结论。进度仅在本次页面停留期间保留。</p><div className="beginnerMilestones" aria-label="学习进度">{['调整采样率','尝试信号干扰','计算当前频谱','完成三道练习'].map((name,i)=><div key={name} className={milestones[i]?'done':''}><b>{milestones[i]?'✓':`0${i+1}`}</b><span>{name}</span></div>)}</div><p className="beginnerProgress" aria-live="polite">已完成 {milestones.filter(Boolean).length} / 4 项</p></section>
  <section id="lab-step-0" className="guidePanel"><small>01 / 认识数据</small><h2>脑电文件里到底存了什么？</h2><div className="beginnerConcepts"><div><b>通道</b><p>每个通道是一条信号序列。O1、Oz、O2 是本课使用的枕区电极位置名称。</p></div><div><b>采样率</b><p>250 Hz 表示每个通道每秒记录 250 次数值。它与信号本身的 10 Hz 频率不同。</p></div><div><b>事件标记</b><p>记录刺激或动作发生的时刻和类别，便于把信号与任务对齐。本课 CSV 不含事件列。</p></div></div><h3>一秒内，给同一条曲线拍多少张“快照”？</h3><p>紫线始终是 10 Hz 信号，圆点表示采样，虚线连接采样点。减少采样点，观察记录如何丢失细节。</p><div className="guideChoices" aria-label="教学采样率">{[15,25,50,100].map(rate=><button key={rate} aria-pressed={rate===sampleRate} onClick={()=>{setSampleRate(rate);setSampleExplored(true)}}>{rate} Hz</button>)}</div><figure className="signalPlot"><svg viewBox="0 0 640 180" role="img" aria-label={`${sampleRate} Hz 对 10 Hz 信号的采样示意`}><path d="M20 90H620" stroke="#d8d1e2"/><polyline points={points(Array.from({length:1001},(_,i)=>Math.sin(2*Math.PI*10*i/1000)),1000,55)} fill="none" stroke="#b8a6cc" strokeWidth="2"/><polyline points={points(sampleValues,sampleRate,55)} fill="none" stroke="#a25a39" strokeDasharray="4 3"/>{sampleValues.map((v,i)=><circle key={i} cx={20+i/sampleRate*600} cy={90-v*55} r="3" fill="#694987"/>)}</svg><figcaption><span>0 s</span><span>{sampleRate} 个采样点 / 通道</span><span>1 s</span></figcaption></figure><p className="beginnerNotice">{sampleRate===15?'15 Hz 不足以还原 10 Hz 信号，连线看起来像更慢的变化，这就是混叠。':'采样率应高于所关注最高频率的两倍；实际采集还需考虑抗混叠滤波与余量。'} 此处只改变演示采样点，下方 CSV 保持 250 Hz。</p></section>
  {error?<section className="guidePanel" role="alert">样例读取失败。<button onClick={()=>setAttempt(n=>n+1)}>重新加载</button></section>:!rows.length?<p role="status">正在读取本地样例…</p>:<>
  <section id="lab-step-1" className="guidePanel"><small>02 / 观察与排查</small><h2>先看波形，再问它是否可靠</h2><p>本地 CSV：3 个通道 × 250 个采样点，时长 1 秒。先切换通道，再选择一种干扰，比较处理前后的同一段信号。</p><LabElectrodes channel={channel} onSelect={i=>{setChannel(i);setAnalyzed(false)}}/><div className="guideChoices" aria-label="选择通道">{channels.map((c,i)=><button key={c} aria-pressed={i===channel} onClick={()=>{setChannel(i);setAnalyzed(false)}}>{c}</button>)}</div><div className="guideChoices beginnerModes" aria-label="模拟干扰">{modes.map(m=><button key={m.id} aria-pressed={mode===m.id} onClick={()=>{setMode(m.id);setAnalyzed(false);if(m.id!=='clean')setNoiseExplored(true)}}>{m.name}</button>)}</div><p aria-live="polite">{modes.find(m=>m.id===mode)?.hint}</p><ArtifactControl mode={mode} strength={strength} onChange={n=>{setStrength(n);setAnalyzed(false);if(n>0)setNoiseExplored(true)}}/><figure className="signalPlot"><svg viewBox="0 0 640 180" role="img" aria-label={`${channels[channel]} 原始与当前信号对比，共用幅值刻度`}><path d="M20 90H620 M170 10V170 M320 10V170 M470 10V170" stroke="#d8d1e2"/><polyline points={points(values,250)} fill="none" stroke="#b8a6cc" strokeWidth="2"/><polyline points={points(processed,250)} fill="none" stroke="#694987" strokeWidth="2"/></svg><figcaption><span>0 s</span><span>浅色：原始 · 深色：当前 · 共用幅值刻度</span><span>1 s</span></figcaption></figure><SampleProbe values={processed} probe={probe} onChange={setProbe}/><a className="guideLink" href="./visual-signal.csv" download>下载原始 CSV ↓</a><p>打开文件会看到时间列 time_s，以及 O1、Oz、O2 三列信号。干扰只在页面内叠加，不会修改下载的原始数据。</p></section>
  <section id="lab-step-2" className="guidePanel"><small>03 / 频谱验证</small><h2>把“波形怎么变了”变成可比较的数值</h2><p>点击计算，将当前通道去均值后，计算 1–60 Hz 各频点的功率。横轴是频率，柱高是相对于当前最大值的功率。</p><button className="guidePrimary" onClick={()=>setAnalyzed(true)}>计算 {channels[channel]} 主频</button>{analyzed?<div className="beginnerSpectrum"><p role="status">当前最强频率：<strong>{peak.frequency} Hz</strong> · {modes.find(m=>m.id===mode)?.name}</p><figure className="signalPlot"><svg viewBox="0 0 640 210" role="img" aria-label={`1 至 60 Hz 相对频谱，最高峰 ${peak.frequency} Hz`}><path d="M30 20V170H625" stroke="#b8a6cc" fill="none"/><text x="0" y="24">1</text><text x="0" y="174">0</text>{powers.map(p=><rect key={p.frequency} x={30+(p.frequency-1)*9.8} y={170-p.power/peak.power*150} width="6" height={p.power/peak.power*150} fill={p.frequency===peak.frequency?'#a25a39':'#80639b'}><title>{p.frequency} Hz：{p.power.toFixed(5)}</title></rect>)}{[1,10,20,30,40,50,60].map(f=><text key={f} x={33+(f-1)*9.8} y="195" textAnchor="middle">{f}</text>)}</svg><figcaption><span>相对频点功率</span><span>频率 / Hz</span></figcaption></figure><p>当前最强频率为 {peak.frequency} Hz。比较原始的 10 Hz 成分与新增干扰：峰值只描述信号，不代表脑活动强弱。</p><p className="beginnerNotice">这里使用 1 秒矩形窗的简化 DFT（|DFT|²/N²），不是功率谱密度估计。真实数据分析还需考虑窗口长度、加窗、分段平均和单位。</p><button onClick={download}>导出本次实验记录 JSON ↓</button></div>:<p className="beginnerNotice">选择通道或干扰后，需要重新计算，结果才对应当前波形。</p>}</section></>}
  <section id="lab-step-3" className="guidePanel beginnerQuiz"><small>04 / 检查理解</small><h2>三个问题，巩固刚刚的发现</h2>{questions.map((q,i)=><fieldset key={q.title}><legend>{i+1}. {q.title}</legend><div className="guideChoices">{q.options.map((option,j)=><button key={option} aria-pressed={answers[i]===j} onClick={()=>setAnswers(old=>({...old,[i]:j}))}>{option}</button>)}</div>{answers[i]!==undefined&&<p role="status">{answers[i]===q.answer?'答对了。':'再想一想。'}{q.why}</p>}</fieldset>)}</section>
  <section className="guidePanel"><small>05 / 从练习走向开发</small><h2>下一步，选一条适合你的路线</h2><div className="beginnerNext"><a href="#/guide/paradigms"><b>我想设计一个实验 →</b><span>从静息态、运动想象或视觉任务入手，确定条件与事件标记。</span></a><a href="#/guide/devices"><b>我准备连接设备 →</b><span>比较采集参数，确认电极、触发与采集前准备。</span></a><a href={regionUrl('left-occipital','models')}><b>我想体验解码模型 →</b><span>进入视觉脑区的模型资源，查看现有回放与分析入口。</span></a><a href="#/forum"><b>我想交流实验发现 →</b><span>分享通道、干扰条件、频谱结果，以及仍然不理解的问题。</span></a></div><h3>开始真实数据前，记住这四件事</h3><ul><li>核对通道名称、采样率、物理单位与参考方式。</li><li>先检查波形和坏段，再选择预处理方法。</li><li>保存事件时刻、实验条件与处理参数。</li><li>训练与测试分开，避免把同一数据重复用作效果证明。</li></ul><p>继续阅读：<a href="https://mne.tools/stable/auto_tutorials/raw/10_raw_overview.html" target="_blank" rel="noreferrer">MNE 原始数据结构 ↗</a> · <a href="https://mne.tools/stable/auto_tutorials/time-freq/10_spectrum_class.html" target="_blank" rel="noreferrer">频谱分析教程 ↗</a></p></section>
 </div>
}
