import {useState} from 'react'
import {hardware,hardwareAsset,type Hardware} from './hardware'
import './devices.css'

const categories=[['eeg','便携脑电'],['accessory','柔性电极'],['vehicle','车载脑电'],['emg','肌电扩展']] as const
function Preparation({device}:{device:Hardware}){
 const key='atlas.prep.omni.v1.'+device.id
 const [checked,setChecked]=useState<boolean[]>(()=>{
  try{const value=JSON.parse(localStorage.getItem(key)||'null');if(Array.isArray(value)&&value.length===device.checks.length&&value.every(x=>typeof x==='boolean'))return value}catch{}
  return device.checks.map(()=>false)
 })
 const [rate,setRate]=useState(''),[saved,setSaved]=useState(true)
 function toggle(i:number){const next=checked.map((v,k)=>k===i?!v:v);setChecked(next);try{localStorage.setItem(key,JSON.stringify(next));setSaved(true)}catch{setSaved(false)}}
 function download(){
  const record={device:device.name,category:device.category,channels:device.channels,confirmedSamplingHz:rate?Number(rate):null,connection:device.connection,source:{document:'全域智能 硬件产品手册.pdf',page:device.page},specifications:device.specs,notes:device.notes,created:new Date().toISOString(),checklist:device.checks.map((item,i)=>({item,confirmed:checked[i]}))}
  const url=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download=device.id+'-preparation.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section className="guidePanel devicePreparation"><small>采集前 / 核对与记录</small><h2>{device.name} 采集准备</h2><p>在设备配套软件中完成检查后逐项勾选。清单按产品保存在当前浏览器，导出时附带手册来源和参数说明。</p>
 {device.rates.length>0&&<label className="deviceRate">本次已确认的采样率<select value={rate} onChange={e=>setRate(e.target.value)}><option value="">尚未确认</option>{device.rates.map(r=><option key={r} value={r}>{r} Hz</option>)}</select></label>}
 <div className="prepChecks">{device.checks.map((c,i)=><label key={c}><input type="checkbox" checked={checked[i]} onChange={()=>toggle(i)}/>{c}</label>)}</div><div className="guideActions"><button className="guidePrimary" onClick={download}>导出准备记录 ↓</button><span aria-live="polite">已确认 {checked.filter(Boolean).length} / {device.checks.length} 项</span></div>{!saved&&<p role="status">当前浏览器无法保存清单，请导出记录以保留本次检查结果。</p>}</section>
}
function ChannelComparison({device,onSelect}:{device:Hardware,onSelect:(id:string)=>void}){
 return <section className="guidePanel"><small>OMNI-BCI / 型号对照</small><h2>8、32、64 通道，怎样比较？</h2><p>通道数表示可同时采集的信号通道数量。先核对实验所需位置，再比较采样率、传输和事件标记能力。</p>
 <div className="deviceChannelBars" role="group" aria-label="选择 OMNI-BCI 通道型号">{hardware.filter(d=>d.category==='eeg').map(d=><button key={d.id} aria-pressed={device.id===d.id} onClick={()=>onSelect(d.id)}><span>{d.name}</span><span className="deviceTrack" aria-hidden="true"><i style={{width:`${d.channels!/64*100}%`}}/></span><b>{d.channels} 通道</b></button>)}</div>
 <div className="deviceTableWrap" tabIndex={0} role="region" aria-label="型号参数对照，可横向滚动"><table><caption>参数来自手册第 7 页；未注明的型号参数保留为空缺说明。</caption><thead><tr><th scope="col">参数</th>{hardware.slice(0,3).map(d=><th scope="col" key={d.id}>{d.name}</th>)}</tr></thead><tbody>{['采样率','重量','电池续航','二次开发'].map(label=><tr key={label}><th scope="row">{label}</th>{hardware.slice(0,3).map(d=><td key={d.id}>{d.specs.find(([key])=>key===label)?.[1]??'手册未注明'}</td>)}</tr>)}</tbody></table></div></section>
}
export function DeviceGuide(){
 const [id,setId]=useState('omni-bci-32')
 const device=hardware.find(d=>d.id===id)!
 function choose(category:Hardware['category']){setId(hardware.find(d=>d.category===category)!.id)}
 return <div className="deviceGuide"><div className="deviceBrand"><span>全域智能</span><small>OMNI INTELLIGENCE / HARDWARE</small></div><p>从便携脑电采集到柔性电极与应用硬件，了解产品形态、关键参数和采集准备。内容整理自《全域智能 硬件产品手册》。</p>
 <div className="guideChoices deviceCategories" role="group" aria-label="选择产品类别">{categories.map(([key,label])=><button key={key} aria-pressed={device.category===key} onClick={()=>choose(key)}>{label}</button>)}</div>
 {device.category==='eeg'&&<div className="guideChoices deviceModels" role="group" aria-label="选择通道型号">{hardware.slice(0,3).map(d=><button key={d.id} aria-pressed={id===d.id} onClick={()=>setId(d.id)}>{d.channels} 通道</button>)}</div>}
 <section className="guidePanel deviceProduct" aria-labelledby="device-title"><div className="deviceProductLayout"><figure><img key={device.image} src={hardwareAsset(device.image+'.jpg')} alt={device.category==='eeg'?'OMNI-BCI 32 通道脑电帽佩戴示例':device.name+'产品展示'} width="800" height="800"/><figcaption>手册产品图{device.category==='eeg'?' · 32 通道佩戴示例':''}</figcaption></figure><div aria-live="polite"><small>{device.tag}</small><h2 id="device-title">{device.name}</h2><p>{device.summary}</p><div className="deviceHighlights">{device.specs.slice(0,4).map(([label,value])=><div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><a className="guideLink" href={hardwareAsset(`handbook-page-${device.page}.jpg`)} target="_blank" rel="noreferrer">查看手册第 {device.page} 页原文 ↗</a></div></div>
 <h3>详细规格</h3><dl className="deviceSpecs">{device.specs.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="deviceNotes">{device.notes.map(note=><p key={note}>{note}</p>)}</div></section>
 {device.category==='eeg'&&<ChannelComparison device={device} onSelect={setId}/>}
 {device.category==='accessory'&&<section className="guidePanel"><h2>从皮肤接触，到脑电记录</h2><ol className="deviceConnection"><li><b>01</b><strong>柔性电极</strong><span>水凝胶触点与皮肤接触</span></li><li><b>02</b><strong>OMNI-BCI 8ch / 32ch</strong><span>配套采集设备记录信号</span></li><li><b>03</b><strong>配套采集软件</strong><span>检查质量并记录数据</span></li></ol><p>电极材料与贴合方式影响接触体验；采集时仍需检查实际阻抗、通道映射与信号质量。</p></section>}
 <Preparation key={device.id} device={device}/>
 <footer className="deviceFootnote">来源：《全域智能 硬件产品手册》，产品与规格页 4–11。页面用于产品了解与采集准备；手册中的 SDK / 二次开发能力不代表此网页已经连接真实设备。</footer></div>
}
