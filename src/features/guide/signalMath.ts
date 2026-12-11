export type Artifact = 'clean' | 'mains' | 'drift' | 'clip'
export function parseSignalCsv(text:string){
 const [header,...lines]=text.trim().split(/\r?\n/)
 const rows=lines.map(line=>line.split(',').map(value=>value.trim()===''?NaN:Number(value)))
 if(header!=='time_s,O1,Oz,O2'||rows.length!==250||rows.some((row,i)=>row.length!==4||!row.every(Number.isFinite)||Math.abs(row[0]-i/250)>1e-6))throw Error('Invalid sample CSV')
 return rows
}
export function addArtifact(values:number[],rate:number,mode:Artifact,strength=1){
 const limit=1-.55*strength
 return values.map((v,i)=>mode==='mains'?v+1.3*strength*Math.sin(2*Math.PI*50*i/rate):mode==='drift'?v+1.5*strength*Math.sin(2*Math.PI*2*i/rate):mode==='clip'?Math.max(-limit,Math.min(limit,v)):v)
}
export function spectrum(values:number[],rate:number){
 const mean=values.reduce((a,b)=>a+b,0)/values.length
 return Array.from({length:Math.min(60,Math.floor(rate/2))},(_,k)=>{
  const frequency=k+1
  let re=0,im=0
  values.forEach((v,i)=>{const phase=2*Math.PI*frequency*i/rate;re+=(v-mean)*Math.cos(phase);im+=(v-mean)*Math.sin(phase)})
  return {frequency,power:(re*re+im*im)/values.length**2}
 })
}
