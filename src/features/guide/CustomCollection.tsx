import {useState} from 'react'
import {hardware} from './hardware'
import {phases,plannedEvents,trialSeconds} from './workBuddyProtocol'
import './customCollection.css'

const tasks=[
 {id:'mi',name:'运动想象',goal:'训练左右手方向解码模型',events:['注视','左手提示','动作想象','休息'],labels:'提示侧别、试次编号、有效性',check:'核对左右手标签，按参与者和类别统计有效试次。'},
 {id:'rest',name:'静息态',goal:'对比睁眼与闭眼时的脑电节律',events:['准备','睁眼','闭眼','结束'],labels:'条件、起止时间、干扰区间',check:'分别检查两种条件的有效时长，标记眨眼和移动片段。'},
 {id:'ssvep',name:'视觉稳态响应',goal:'识别注视目标，验证字符选择器',events:['准备','目标提示','注视','结束'],labels:'目标编号、刺激参数、起止时间',check:'核对目标编号与刺激参数的映射，检查事件遗漏。'},
 {id:'erp',name:'事件相关电位',goal:'比较目标音和普通音下的事件相关响应',events:['基线','目标音','按键','结束'],labels:'刺激类型、按键时间、反应结果',check:'按试次对齐声音和按键，区分漏按、误按和正确反应。'},
 {id:'lab',name:'自定义任务',goal:'同步记录任务提示、脑电与行为反馈',events:['准备','提示','响应','结束'],labels:'任务条件、响应时间、完成状态',check:'逐项核对事件字典，检查缺失标记和时间偏差。'},
 {id:'k12',name:'教学演示',goal:'使用模拟或预录数据演示图形识别任务',events:['准备','图形出现','按键','回顾'],labels:'图形编号、按键事件、试次编号',check:'确认演示数据来源，核对提示与响应的对应关系。'},
 {id:'workbuddy',name:'脑控办公 · WorkBuddy',goal:'区分左手想象、右手想象和空闲，验证桌面选择与人工复核',events:phases.map(p=>p.name),labels:'组号、试次、提示类别、预测、焦点前后、确认或取消、有效性',check:'分组评估左右手与空闲，单独统计阅读、打字时每分钟误触次数。'}
]
const colors=['#a893ff','#55dcc9','#ffac70','#a0c6ff']
const steps=[
 ['任务设计','把模型目标拆成任务条件，确定每个试次需要记录的标签。'],
 ['试采验证','先回读一段样本，核对通道顺序、信号单位和事件时间。'],
 ['采集质控','按场次核对缺失片段与异常通道，记录排除原因。'],
 ['整理交付','将信号、事件和质量记录按匿名编号关联，便于开发者按需读取。']
]
function save(file:string,text:string){
 const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}))
 const a=document.createElement('a')
 a.href=url;a.download=file;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1500)
}
function signal(row:number,task:number){
 return Array.from({length:750},(_,x)=>{
  const t=x*.105+row*11
  const amplitude=8+5*Math.sin(t*.15+task)+3*Math.cos(t*.4+row)
  const v=amplitude*Math.sin(t*(1+task*.13))+4*Math.cos(t*2.42)+3*Math.sin(t*4.8)+2*Math.cos(t*t*.32)
  return x+','+(36+row*60+v).toFixed(1)
 }).join(' ')
}
const lines=tasks.map((_,i)=>colors.map((_,r)=>signal(r,i)))
const files=['原始脑电','事件表','通道说明','质控报告','预处理片段','数据划分表']
export function CustomCollection({preset}:{preset?:string}){
 const [index,select]=useState(Math.max(0,tasks.findIndex(t=>t.id===preset)))
 const task=tasks[index]
 const [stage,setStage]=useState(0)
 const [event,mark]=useState(1)
 const [people,setPeople]=useState('12')
 const [rounds,setRounds]=useState('2')
 const [minutes,setMinutes]=useState(preset==='workbuddy'?'40':'20')
 const [channels,setChannels]=useState(32)
 const [rate,setRate]=useState(500)
 const [drafts,setDrafts]=useState(()=>tasks.map(({goal,labels})=>({goal,labels})))
 const {goal,labels}=drafts[index]
 function edit(field:'goal'|'labels',value:string){
  setDrafts(current=>current.map((draft,i)=>i===index?{...draft,[field]:value}:draft))
 }
 const [notes,setNotes]=useState('')
 const [outputs,setOutputs]=useState(files.slice(0,4))
 const [status,setStatus]=useState('')
 const device=hardware.find(h=>h.category==='eeg'&&h.channels===channels)!
 const total=Number(people)*Number(rounds)*Number(minutes)
 const teaching=task.id==='k12'
 const fields=[[teaching?'示例记录数':'参与人数',people,setPeople],[teaching?'每组场次':'每人场次',rounds,setRounds],['每场分钟',minutes,setMinutes]] as const
 const valid=[people,rounds,minutes].every(v=>/^[1-9]\d{0,3}$/.test(v))&&goal.trim()&&labels.trim()&&outputs.length
 const office=task.id==='workbuddy'
 const events=task.events.map((name,i)=>{
  const onset=office?phases[i].onset:i*2
  return {event:name,code:office?phases[i].code:101+i,onset_s:onset,sample:onset*rate}
 })
 const span=office?trialSeconds:8
 const from=events[event].onset_s,until=events[event+1]?.onset_s??span
 const manifest={任务:task.name,开发目标:goal,数据来源:teaching?'模拟或预录':'拟定制采集',规模:{[teaching?'示例记录数':'参与人数']:+people,[teaching?'每组场次':'每人场次']:+rounds,每场分钟:+minutes,合计分钟:total},脑电通道:channels,采样率Hz:rate,参考设备:device.name,标签:labels,示意事件表:events,...(office?{试次时长秒:trialSeconds,组内各条件试次数:{left:10,right:10,idle:10},建议组数:4,交接范围:'人工复核后的任务文本'}:{}),质控关注:task.check,期望交付:outputs,补充需求:notes,说明:'仅供需求沟通。事件时间为模拟值，正式执行前需确认数据授权、任务协议、同步精度与交付范围。'}
 function exportPlan(){
  save('EEG-'+task.id+'-brief.json',JSON.stringify(manifest,null,2))
  setStatus('已生成 JSON 需求单，可交给项目团队评估。')
 }
 function changeTask(i:number){
  select(i);mark(1);setStatus('')
 }
 return <main className="collectionPage"><div className="ccWrap">
  <div className="ccNav"><a href="#/atlas">← 脑区图谱</a><div><a href="#/guide/paradigms">02　脑电采集范式</a><a href="#/guide/devices">04　脑电设备 ↗</a></div></div>
  <header><div><small>03　/　CUSTOM EEG DATA</small><h1>定制化神经数据采集</h1>
   <p>从任务设计到试采验证，我们和你一起确定采集条件、标注字段和数据验收标准。</p></div>
   <a className="ccPrimary" href="#ccForm" onClick={e=>{e.preventDefault();document.getElementById('ccForm')?.scrollIntoView({block:'start'});document.getElementById('ccGoal')?.focus({preventScroll:true})}}>定制采集需求 ↓</a></header>
  <div className="ccSteps">{steps.map(([title],i)=><button key={title} aria-pressed={stage===i} onClick={()=>setStage(i)}><span>0{i+1}</span>{title}</button>)}</div>
  <div className="ccShow">
   <div className="ccScope">
    <div className="ccLine"><strong>{task.name} · 事件对齐</strong><small>模拟信号　/　{rate} Hz</small></div>
    <div className="ccWave">
     <svg viewBox="0 0 750 240" preserveAspectRatio="none" aria-label="四路示意脑电与事件时间轴">
      <defs><pattern id="ccGrid" patternUnits="userSpaceOnUse" width="46.875" height="30"><path d="M0 30V0H46.875" fill="none" stroke="#ffffff20"/></pattern></defs>
      <rect width="750" height="240" fill="url(#ccGrid)"/>
      <rect x={from*750/span} width={(until-from)*750/span} height="240" fill={colors[event]} opacity=".09"/>
      {lines[index].map((line,i)=><polyline key={i} points={line} stroke={colors[i]} fill="none" strokeWidth="1.4" vectorEffect="non-scaling-stroke"/>)}
      <path d={'M'+(from*750/span+1)+' 0v240'} stroke={colors[event]} strokeWidth="2"/>
     </svg>
     <div className={office?'ccOfficeEvents':undefined} style={office?{gridTemplateColumns:events.map((e,i)=>((events[i+1]?.onset_s??span)-e.onset_s)+'fr').join(' ')}:undefined}>{events.map((e,i)=><button key={i} aria-pressed={event===i} onClick={()=>mark(i)} style={{color:event===i?colors[i]:undefined}}>{office?<><span>{e.onset_s}s</span><span>{e.event}</span></>:<>{e.onset_s}s　{e.event}</>}</button>)}</div>
    </div>
    <div className="ccLine"><span aria-live="polite">事件 {events[event].code}　/　样本索引 {events[event].sample.toLocaleString()}</span>
    {office?<button className="ccCsv" onClick={()=>save('workbuddy-plan.csv',plannedEvents(rate))}>4 组随机排程 ↓</button>:<button className="ccCsv" onClick={()=>save(task.id+'-example-events.csv','\uFEFFevent,code,onset_s,sample\n'+events.map(e=>Object.values(e).join(',')).join('\n'))}>示例事件表 ↓</button>}</div>{office&&<p>每组 30 次，左手、右手与放松各 10 次。每次下载重新随机排列，时间和样本索引从每组起点算起。</p>}
   </div>
   <div className="ccExplain" aria-live="polite"><small>0{stage+1}　/　{steps[stage][0]}</small>
    <h2>{[goal||'填写你的开发目标',device.name+' · '+rate+' Hz',task.check.split('，')[0],outputs.length+' 项交付内容'][stage]}</h2>
    <p>{steps[stage][1]}</p>
    <div><small>{['标注字段','试采核对','验收重点','期望交付'][stage]}</small><p>{[labels||'待补充',task.events.join(' → '),task.check,outputs.join('、')||'请选择交付项'][stage]}</p></div>
   </div>
  </div>
  <div className="ccTasks" aria-label="任务模板">{tasks.map((t,i)=><button key={t.id} aria-pressed={index===i} onClick={()=>changeTask(i)}>{t.name}</button>)}</div>
  <form id="ccForm" onSubmit={e=>{e.preventDefault();if(valid)exportPlan()}} onChange={()=>setStatus('')}>
   <div className="ccConfig"><h2>定义数据需求</h2>
    <label>开发目标<input id="ccGoal" value={goal} maxLength={120} required onChange={e=>edit('goal',e.target.value)}/></label>
    <label>标注字段<input value={labels} maxLength={200} required onChange={e=>edit('labels',e.target.value)}/></label>
    <div className="ccFields">{fields.map(([title,value,set])=><label key={String(title)}>{String(title)}<input type="number" required min="1" max="9999" value={String(value)} onChange={e=>set(e.target.value)}/></label>)}</div>
    <div className="ccFields"><label>脑电通道<select value={channels} onChange={e=>setChannels(+e.target.value)}>{[8,32].map(n=><option key={n}>{n}</option>)}</select></label>
    <label>采样率（Hz）<select value={rate} onChange={e=>setRate(+e.target.value)}>{device.rates.map(n=><option key={n}>{n}</option>)}</select></label></div>
    <label>补充需求<textarea rows={3} maxLength={800} placeholder="例如任务场景、分组方式、同步信号或文件格式。请勿填写个人信息。" value={notes} onChange={e=>setNotes(e.target.value)}/></label>
   </div>
   <div className="ccSummary"><small>采集计划　/　草案</small><h2>{valid?(total/60).toLocaleString('zh-CN',{maximumFractionDigits:2})+' 小时':'待完善'}<span>　{teaching?'示例时长':'计划记录'}</span></h2>
    <p>{task.name} · {channels} 通道 · {rate} Hz</p><a href={'#/guide/devices/'+device.id}>参考设备　{device.name} ↗</a>
    <h3>期望交付</h3><div className="ccChecks">{files.map(f=><label key={f}><input type="checkbox" checked={outputs.includes(f)} onChange={e=>setOutputs(e.target.checked?[...outputs,f]:outputs.filter(o=>o!==f))}/>{f}</label>)}</div>
    <button type="submit" className="ccPrimary" disabled={!valid}>导出需求单　↓</button>
    <p role="status">{!valid?'请补齐目标、标签和正整数规模，并选择交付项。':status||'仅在本机生成 JSON。实际采集、数据授权及交付范围需另行确认。'}</p>
   </div>
  </form>
 </div></main>
}
