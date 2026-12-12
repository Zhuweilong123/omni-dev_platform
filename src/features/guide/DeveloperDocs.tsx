import {useState,type ReactNode} from 'react'
import {hardware,hardwareAsset,type Hardware} from './hardware'
import {deviceResources,resourceLabels,type ResourceKey} from './deviceResources'
import {kit,command,unixCommand} from '../projects/replayKit'
import {parsePredictions,evaluate} from '../projects/predictions'
import './developerDocs.css'

const csv='./projects/mi/expected.csv'
const script=`import csv

with open("expected.csv", encoding="utf-8-sig") as source:
    rows = [row for row in csv.DictReader(source)
            if row["dataset"] == "bciciv2b" and row["subject"] == "S01"]

for row in rows:
    print(row["trial_id"], row["true_class"], row["predicted_class"])

hits = sum(r["true_class"] == r["predicted_class"] for r in rows)
print(f"{hits} / {len(rows)}")`

function Code({text,lang}:{text:string;lang:string}){
 const [notice,setNotice]=useState('复制代码')
 function download(){
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([text+'\n'],{type:'text/plain'}))
  link.download='check_predictions.py'
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),1500)
 }
 return <div className="docsCode"><div>{lang}
  {lang==='Python'&&<button onClick={download}>下载 .py ↓</button>}
  <button onClick={async()=>{try{await navigator.clipboard.writeText(text);setNotice('已复制')}catch{setNotice('请选中代码手动复制')}}}>{notice}</button></div>
  <pre><code>{text.split(/("[^"]*"|\b(?:for|as|in|with|if|import|and|print|python3?|pip|install)\b)/g).map((part,i)=>i%2?<span className={part.startsWith('"')?'literal':''} key={i}>{part}</span>:part)}</code></pre></div>
}

function Verify(){
 const [message,setMessage]=useState('')
 async function verify(){
  try{
   const res=await fetch(csv)
   if(!res.ok)throw Error()
   const rows=parsePredictions(await res.text())
   setMessage('试次 '+rows.map(r=>r.trial).join('、')+'　·　预测正确 '+evaluate(rows).correct+' / '+rows.length)
  }catch{setMessage('参考文件读取失败，请重新加载后再试。')}
 }
 return <div className="docsVerify"><button onClick={verify}>在浏览器核对参考 CSV →</button><p role="status">{message}</p></div>
}

function ReleaseList({device}:{device:Hardware}){
 if(device.category==='accessory')return <p>柔性电极通过配套设备记录信号。请选择 <a href="#/docs/interfaces-omni-bci-8">8 通道</a> 或 <a href="#/docs/interfaces-omni-bci-32">32 通道</a> 设备查阅接口资料。</p>
 return <div className="docsReleases">{(Object.keys(resourceLabels) as ResourceKey[]).map(key=>{
  const release=deviceResources[device.id]?.[key]
  const download=key==='sdk'||key==='sample'
  return <div key={key}><strong>{resourceLabels[key]}</strong>
   {release?.url?<><span>{release.version} {release.platform}</span><a href={release.url} download={download} target={download?undefined:'_blank'} rel="noreferrer">{download?'下载 ↓':'查阅 ↗'}</a></>:<span>待提供</span>}</div>
 })}</div>
}

const questions:Record<string,[string,string]>={
 'omni-bci-8':['如何选择采样率？','从配套软件实际支持的 250、500、1,000 Hz 中选择，并确认导出文件记录的采样率和当前设置相符。'],
 'omni-bci-32':['离线存储容量是多少？','手册概述给出 32 GB，规格表给出 32 h。两个单位含义不同，项目排期前请确认实际存储容量和对应的记录条件。'],
 'omni-bci-64':['能直接采用 32 通道的采样率吗？','手册没有单列 64 通道采样率，请先取得当前型号的独立规格或配套软件实测配置。'],
 'flexible-electrode':['可以直接通过电极订阅脑电吗？','需要配套 OMNI-BCI 8ch 或 32ch 记录信号，接入前核对通道映射。'],
 'vehicle-headband':['五个电极等于五个脑电通道吗？','手册给出的是电极配置。导出通道数和传感器字段请以配套软件实际输出为准。'],
 'semg-wristband':['可以直接使用脑电示例模型吗？','手环输出表面肌电。运动想象示例使用脑电数据，输入信号和任务定义不同。']
}

type Guide={title:string;intro:string;parts:[string,ReactNode][]}
function material(page:string,device:Hardware,unix:boolean,toggle:()=>void):Guide{
 const docs='#/docs/'+device.id
 const deviceLink=<a href={'#/guide/devices/'+device.id}>查看设备与采集清单 ↗</a>
 const manual=<a href={hardwareAsset('handbook-page-'+device.page+'.jpg')} target="_blank" rel="noreferrer">《全域智能 硬件产品手册》第 {device.page} 页 ↗</a>
 const dataLink=<a href="#/docs/data">查看 CSV 字段和读取示例 →</a>
 const apiLink=<a href={'#/docs/interfaces-'+device.id}>查看接口资料 ↗</a>
 const online=<a href="#/guide/brain/project">进入新手项目 →</a>
 if(page==='start')return {title:'开发者文档',intro:'先用一份运动想象数据跑通预测回放，或从目录选择手里的设备，核对接入条件。',parts:[
  ['快速入门',<><p>无需连接设备。打开新手项目，选择「认识数据」，对照左右手标签观察四个脑电片段。进入「检验结果」后，逐行比较真实类别和模型预测。</p><div className="docsLinks">{online}<a href="#/docs/replay">本地运行 Python 示例 ↗</a></div></>],
  ['验证第一份数据',<><p>示例使用 BCI IV-2b 的 S01 片段。点击下方按钮读取项目自带的参考 CSV，检查四个试次的预测结果。</p><Verify/>{dataLink}</>],
  ['准备接入设备',<><p>先确认设备型号、通道和传输方式，再检查对应的开发包与通信协议。离线回放包没有设备驱动。</p><div className="docsLinks"><a href="#/guide/devices">对比设备 ↗</a><a href="#/guide/custom">定制采集需求 ↗</a></div></>]
 ]}
 if(page==='replay')return {title:'运行运动想象示例',intro:'在本地对四个测试片段执行左右手分类。压缩包包含模型、数据和脚本，运行前需安装 Python 和依赖。',parts:[
  ['获取工程',<><p>解压后，在 mi_lightweight_replay 目录打开终端。数据来源与使用说明见 DATA_NOTICE.md，依赖版本见 requirements.txt。</p><a href={kit} download>下载示例工程 ZIP ↓</a></>],
  ['运行脚本',<><div className="docsSwitch">{['Windows','macOS / Linux'].map((name,i)=><button key={name} aria-pressed={unix===!!i} onClick={()=>{if(unix!==!!i)toggle()}}>{name}</button>)}</div><Code key={String(unix)} text={unix?unixCommand:command} lang="Shell"/></>],
  ['检查输出',<><p>打开 outputs/replay_predictions.csv，或将它导入新手项目。参考结果为 2 / 4 正确，四次均预测为左手。这个结果只描述所选片段。</p><div className="docsLinks">{online}{dataLink}</div></>],
  ['常见问题',<p>找不到 replay.py 时，请检查当前文件夹是否包含 requirements.txt 和 replay.py。若提示缺少模块，请使用运行脚本的同一个虚拟环境重新安装依赖。</p>]
 ]}
 if(page==='data')return {title:'读取预测 CSV',intro:'新手项目导入的是试次级预测。原始脑电波形和定制采集事件表需要单独处理。',parts:[
  ['字段约定',<><p>UTF-8 编码，文件不超过 2 MB。导入器只读取 dataset 为 bciciv2b 的行，最多 5,000 条。</p>
  <dl>{[['subject','固定为 S01'],['trial_id','每条试次唯一的正整数'],['true_class / predicted_class','真值与预测，取 left_hand 或 right_hand'],['p_left_hand / p_right_hand','可选。预测类别对应的概率为 0 到 1。']].map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></>],
  ['Python 读取示例',<><p>把两个文件放在同一文件夹，在该目录执行 python check_predictions.py。此脚本仅使用标准库。</p><a href={csv} download>下载参考数据 expected.csv ↓</a><Code text={script} lang="Python"/></>],
  ['核对结果',<><Verify/><p>如果导入失败，检查表头重名、缺列、试次编号重复和类别拼写。</p>{online}</>]
 ]}
 if(page.startsWith('interfaces-'))return {title:device.name+' · 接口资料',intro:device.summary,parts:[
  ['开发资源',<ReleaseList device={device}/>],
  ['接入前需确认',<><p>核对实际连接方式（{device.connection}）、设备固件、操作系统和开发包版本。接收实时数据前，需取得通道映射、单位、帧格式及时间戳说明。</p>{manual}</>],
  ['下一步',<div className="docsLinks"><a href={docs}>返回接入准备</a><a href={'#/docs/faq-'+device.id}>常见问题 ↗</a></div>]
 ]}
 if(page.startsWith('faq-')){
  const [q,a]=questions[device.id]
  return {title:device.name+' · 常见问题',intro:device.tag,parts:[
   [q,<><p>{a}</p>{manual}</>],
   ['在哪里获取接口资料？',<><p>安装包、API 定义和协议文件按型号单独维护。标注「待提供」的资料暂时无法下载。</p>{apiLink}</>],
   ['怎样反馈接入问题？',<><p>请列出型号、软件版本、连接方式、复现步骤和脱敏日志。请勿发布密钥或参与者的原始数据。</p><a href="#/forum/new/help">到论坛提问 ↗</a></>]
  ]}
 }
 return {title:device.name,intro:device.summary,parts:[
  ['接入准备',<><ol>{device.checks.map(item=><li key={item}>{item.replace(/^已/,'')}</li>)}</ol>{deviceLink}</>],
  ['规格与手册',<><dl>{device.specs.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>{device.notes.map(n=><p key={n}>{n}</p>)}{manual}</>],
  ['开发者资源',<><div className="docsLinks">{apiLink}<a href={'#/docs/faq-'+device.id}>常见问题 ↗</a></div><ReleaseList device={device}/></>]
 ]}
}

export function DeveloperDocs({page='start'}:{page?:string}){
 const [unix,setUnix]=useState(false)
 const [query,setQuery]=useState('')
 const device=hardware.find(d=>[d.id,'interfaces-'+d.id,'faq-'+d.id].includes(page))
 const current=device||hardware[1]
 const guide=material(device||['start','data','replay'].includes(page)?page:'start',current,unix,()=>setUnix(!unix))
 const items=[['start','快速入门'],['replay','示例工程 · Python'],['data','预测 CSV 字段'],...hardware.map(d=>[d.id,d.name])]
 const matches=items.filter(([,label])=>label.toLowerCase().includes(query.trim().toLowerCase()))
 const related=[['interfaces-'+current.id,'SDK、API 与通信协议'],['faq-'+current.id,'常见问题']]
 const links=(list:string[][])=>list.map(([id,label])=><a key={id} aria-current={page===id?'page':undefined} href={'#/docs/'+id}>{label}</a>)
 return <main className="docsPage"><div className="docsGrid">
  <div className="docsMenu">
   <label>开发者文档<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索目录或设备型号"/></label>
   <select className="docsPicker" aria-label="选择文档" value="" onChange={e=>{location.hash='#/docs/'+e.target.value}}>
    <option disabled value="">{matches.length?'选择文档或设备型号':'没有匹配的目录'}</option>
    {matches.map(([id,label])=><option key={id} value={id}>{label}</option>)}
   </select>
   <div className="docsDirectory">{matches.length===0&&<p>没有匹配的目录</p>}{links(matches)}</div>
   {device&&<><small>{current.name}</small>{links(related)}</>}
  </div>
  <div className="docsContent"><small>开发者文档　/　{device?'硬件接入':'离线开发'}</small>
   <h1>{guide.title}</h1><p>{guide.intro}</p>
   {guide.parts.map(([title,body],i)=><section key={title} id={'docPart'+i}><h2>{title}</h2>{body}</section>)}
  </div>
  <div className="docsOutline"><small>本页目录</small>{guide.parts.map(([title],i)=><button key={title} onClick={()=>document.getElementById('docPart'+i)?.scrollIntoView()}>{title}</button>)}
   <small>资料来源</small><p>{device?'硬件产品手册 · 第 '+device.page+' 页':'BCI IV-2b · S01'}</p>
   <a href="#/forum">开发者论坛 ↗</a>
  </div>
 </div></main>
}
