import {useRef,useState} from 'react'
import {hardware,hardwareAsset,type Hardware} from './hardware'
import './customCollection.css'
import './devices.css'

const categories=[['eeg','便携脑电'],['accessory','柔性电极'],['vehicle','车载脑电'],['emg','肌电扩展']] as const
function Preparation({device,rate,setRate}:{device:Hardware;rate:string;setRate:(value:string)=>void}){
 const key='atlas.prep.omni.v1.'+device.id
 const [checked,setChecked]=useState<boolean[]>(()=>{
  try{const value=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(value)&&value.length===device.checks.length&&value.every(x=>typeof x==='boolean'))return value}catch{}
  return device.checks.map(()=>false)
 })
 const [saved,setSaved]=useState(true)
 function toggle(i:number){const next=checked.map((v,k)=>k===i?!v:v);setChecked(next);try{localStorage.setItem(key,JSON.stringify(next));setSaved(true)}catch{setSaved(false)}}
 function download(){
  const record={device:device.name,category:device.category,channels:device.channels,confirmedSamplingHz:rate?Number(rate):null,connection:device.connection,source:{document:'全域智能 硬件产品手册.pdf',page:device.page},specifications:device.specs,notes:device.notes,created:new Date().toISOString(),checklist:device.checks.map((item,i)=>({item,confirmed:checked[i]}))}
  const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download=device.id+'-preparation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section id="devicePrep" className="devicePreparation" tabIndex={-1}><div><small>采集准备　/　{device.name}</small><h2>采集前核对</h2><p>在设备配套软件中完成检查后逐项勾选。勾选状态按设备保存在本机，导出记录包含设备参数和手册来源。</p>
 {device.rates.length>0&&<label className="deviceRate">本次已确认的采样率<select value={rate} onChange={e=>setRate(e.target.value)}><option value="">尚未确认</option>{device.rates.map(r=><option key={r} value={r}>{r} Hz</option>)}</select></label>}
 </div><div><div className="prepChecks">{device.checks.map((c,i)=><label key={c}><input type="checkbox" checked={checked[i]} onChange={()=>toggle(i)}/>{c}</label>)}</div><div className="deviceExport"><button className="ccPrimary" onClick={download}>导出准备记录 ↓</button><span aria-live="polite">已确认 {checked.filter(Boolean).length} / {device.checks.length} 项</span></div>{!saved&&<p role="status">当前浏览器无法保存清单，请导出记录以保留本次检查结果。</p>}</div></section>
}
function ChannelComparison({device,onSelect}:{device:Hardware,onSelect:(id:string)=>void}){
 return <section id="deviceCompare" className="deviceCompare" tabIndex={-1}><small>OMNI-BCI　/　型号对照</small><h2>比较便携脑电设备</h2><p>选择通道型号，下方对照表与采集清单将同步更新。</p>
 <div className="deviceChannelBars" role="group" aria-label="选择 OMNI-BCI 通道型号">{hardware.filter(d=>d.category==='eeg').map(d=><button key={d.id} aria-pressed={device.id===d.id} onClick={()=>onSelect(d.id)}><span>{d.name}</span><span className="deviceTrack" aria-hidden="true"><i style={{width:`${d.channels!/64*100}%`}}/></span><b>{d.channels} 通道</b></button>)}</div>
 <div className="deviceTableWrap" tabIndex={0} role="region" aria-label="型号参数对照"><table><caption>参数摘自手册第 7 页。空缺参数请与设备方确认。</caption><thead><tr><th scope="col">参数</th>{hardware.slice(0,3).map(d=><th scope="col" data-current={device.id===d.id} key={d.id}><span className="deviceSeries">OMNI-BCI </span>{d.channels}ch</th>)}</tr></thead><tbody>{['采样率','传输方式','重量','电池续航','二次开发'].map(label=><tr key={label}><th scope="row">{label}</th>{hardware.slice(0,3).map(d=><td key={d.id} data-current={device.id===d.id}>{label==='传输方式'?d.connection:d.specs.find(([key])=>key===label)?.[1]??'手册未注明'}</td>)}</tr>)}</tbody></table></div></section>
}
function jump(id:string){
 const target=document.getElementById(id)
 target?.focus({preventScroll:true})
 target?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'})
}

export function DeviceGuide(){
 const [rates,setRates]=useState<Record<string,string>>({})
 const preset=hardware.find(d=>d.id===location.hash.split('/')[3])
 const [model,setModel]=useState(preset?.category==='eeg'?preset.id:'omni-bci-32')
 const [category,setCategory]=useState<Hardware['category']>(preset?.category??'eeg')
 const eeg=category==='eeg'
 const device=hardware.find(d=>eeg?d.id===model:d.category===category)!
 const viewer=useRef<HTMLDialogElement>(null)
 const description=eeg?'OMNI-BCI 32 通道佩戴示例':device.name+'产品展示'
 const image=hardwareAsset(device.image+'.jpg')
 return <main className="collectionPage deviceGuide" data-chapter="devices"><div className="ccWrap">
  <div className="ccNav"><a href="#/atlas">← 脑区图谱</a><div><a href="#/guide/paradigms">02　脑电采集范式</a><a href="#/guide/custom">03　定制化神经数据采集 ↗</a></div></div>
  <header><div><small>04　/　OMNI HARDWARE</small><h1>脑电设备</h1>
   <p>选择全域智能采集设备和配件，对照型号参数，生成采集前核对清单。</p></div>
   <button className="ccPrimary" onClick={()=>jump('devicePrep')}>采集前核对 ↓</button>
  </header>
  <div className="ccSteps deviceCategories" role="group" aria-label="选择产品类别">
   {categories.map(([key,label],i)=><button key={key} aria-pressed={category===key} onClick={()=>setCategory(key)}><span>0{i+1}</span>{label}</button>)}
  </div>
  <section className="deviceProduct" aria-labelledby="device-title">
   <figure>
    <button className="deviceZoom" aria-label={'放大查看'+description} onClick={()=>viewer.current?.showModal()}>
     <img key={device.image} src={image} alt={description}/><span aria-hidden="true">⤢</span>
    </button>
    <figcaption>{eeg?'系列配图 · 32 通道佩戴示例':'全域智能 · 手册产品图'}</figcaption>
   </figure>
   <dialog ref={viewer} className="deviceViewer" aria-label={description} onClick={e=>{if(e.target===viewer.current)viewer.current.close()}}>
    <img src={image} alt={description}/><button onClick={()=>viewer.current?.close()}>关闭 ×</button>
   </dialog>
   <div className="deviceInfo" aria-live="polite">
    <small>{device.tag}</small><h2 id="device-title">{device.name}</h2>
    {eeg&&<div className="deviceModels ccTasks" role="group" aria-label="选择通道型号">{hardware.filter(d=>d.category==='eeg').map(d=><button key={d.id} aria-pressed={model===d.id} onClick={()=>setModel(d.id)}>{d.channels} 通道</button>)}</div>}
    <p>{device.summary}</p>
    <div className="deviceHighlights">{device.specs.slice(0,4).map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="deviceLinks"><a href={'#/docs/'+device.id}>开发者文档 ↗</a>{eeg&&<button onClick={()=>jump('deviceCompare')}>对比型号 ↓</button>}
    <a href={hardwareAsset('handbook-page-'+device.page+'.jpg')} target="_blank" rel="noreferrer">手册第 {device.page} 页 ↗</a></div>
   </div>
  </section>
  <div className="deviceResources"><div><small>开发者资源</small><h2>{device.name}</h2></div>
   <a href={'#/docs/'+device.id}>接入准备 ↗</a>
   <a href={'#/docs/interfaces-'+device.id}>{device.category==='accessory'?'配套设备接口':'SDK 与协议状态'} ↗</a>
   {eeg&&<a href="#/docs/replay">离线示例工程 ↗</a>}
   <a href={'#/docs/faq-'+device.id}>常见问题 ↗</a>
  </div>
  <details className="deviceDetails"><summary>详细规格与注意事项</summary>
   <dl className="deviceSpecs">{device.specs.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
   {device.notes.map(note=><p key={note}>{note}</p>)}
  </details>
 {device.category==='eeg'&&<ChannelComparison device={device} onSelect={setModel}/>}
 {device.category==='accessory'&&<section className="deviceAccessory"><h2>从皮肤接触，到脑电记录</h2><ol className="deviceConnection"><li><b>01</b><strong>柔性电极</strong><span>水凝胶触点与皮肤接触</span></li><li><b>02</b><strong>OMNI-BCI 8ch / 32ch</strong><span>配套采集设备记录信号</span></li><li><b>03</b><strong>配套采集软件</strong><span>检查质量并记录数据</span></li></ol><p>采集时请检查实际阻抗、通道映射与信号质量。</p></section>}
 <Preparation key={device.id} device={device} rate={rates[device.id]??''} setRate={rate=>setRates(prev=>({...prev,[device.id]:rate}))}/>
 <div className="deviceFootnote">资料来自《全域智能 硬件产品手册》第 4–11 页。此页面只提供选型与准备工具，未连接真实设备。</div>
 </div></main>
}
