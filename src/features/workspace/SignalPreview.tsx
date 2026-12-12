import {useEffect,useState} from 'react'

const channels=['O1','Oz','O2']
const url='./visual-signal.csv'
type Trace={rows:number[][];paths:string[]}

async function readTrace():Promise<Trace>{
 const response=await fetch(url)
 if(!response.ok)throw Error('CSV')
 const [header,...lines]=(await response.text()).trim().split(/\r?\n/)
 const rows=lines.map(line=>line.split(',').map(Number))
 if(header!=='time_s,O1,Oz,O2'||!rows.length||rows.some(row=>row.length!==4||!row.every(Number.isFinite)))throw Error('CSV')
 const paths=channels.map((_,i)=>rows.map(([t,...values],j)=>
  (j?'L':'M')+(t*500).toFixed(2)+' '+(24+i*48-values[i]*15).toFixed(2)).join(''))
 return {rows,paths}
}

export function SignalPreview(){
 const [trace,setTrace]=useState<Trace>()
 const [failed,setFailed]=useState(false)
 const [sample,select]=useState(0)
 useEffect(()=>{
  let active=true
  readTrace().then(data=>{if(active)setTrace(data)}).catch(()=>{if(active)setFailed(true)})
  return ()=>{active=false}
 },[])
 if(!trace)return <p role="status">{failed?'波形预览暂时不可用，可下载 CSV 查看。':'正在读取信号…'}</p>
 const {rows,paths}=trace
 const [t,...values]=rows[sample]
 return <figure className="rsSignal">
  <figcaption><span>采样点　{sample+1} / {rows.length}</span><output>{(t*1000).toFixed(0)} ms</output></figcaption>
  <div className="rsTrace">
   <svg viewBox="0 0 500 144" preserveAspectRatio="none" aria-hidden="true">
    {[0,125,250,375,500].map(x=><path key={x} d={'M'+x+' 0v144'} stroke="#203445" strokeDasharray="2 5"/>)}
    {paths.map((path,i)=><path d={path} key={i} fill="none" stroke={['#00bcff','#83e7ff','#829fff'][i]} strokeWidth="1.45" vectorEffect="non-scaling-stroke"/>)}
    <path d={'M'+t*500+' 0v144'} stroke="#a3dbff" opacity=".6"/>
    {values.map((v,i)=><circle key={i} cx={t*500} cy={24+i*48-v*15} r="3.2" fill="white"/>)}
   </svg>
   <input type="range" min={0} max={rows.length-1} value={sample} aria-label="查看信号采样点"
    aria-valuetext={Math.round(t*1000)+' 毫秒，'+channels.map((c,i)=>c+' '+values[i].toFixed(3)).join('，')}
    onPointerMove={e=>{
     if(e.pointerType!=='mouse')return
     const box=e.currentTarget.getBoundingClientRect()
     select(Math.max(0,Math.min(rows.length-1,Math.round((e.clientX-box.left)/box.width*rows.length))))
    }} onChange={e=>select(e.target.valueAsNumber)}/>
   {channels.map((c,i)=><div className="rsChannel" key={c}><span>{c}</span><span>{values[i].toFixed(3)}</span></div>)}
  </div>
  <div className="rsAxis" aria-hidden="true">{['0','0.25','0.50','0.75','1 s'].map(v=><span key={v}>{v}</span>)}</div>
 </figure>
}
