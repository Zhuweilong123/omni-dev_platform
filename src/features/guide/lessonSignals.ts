// Synthetic, one-second, 250-sample examples. Spectrum values are amplitudes
// in the same arbitrary units as the input samples.
export const targetHz=[8,10,12,15]
export const letters=['A','B','C','D']
const tau=2*Math.PI
export function signal(hz:number,amplitude:number,harmonic=0){
 return Array.from({length:250},(_,i)=>{
  const t=tau*i/250
  return amplitude*Math.sin(hz*t)+harmonic*Math.sin(2*hz*t+.7)+
   .15*Math.sin(5*t)+.11*Math.cos(18*t)+.09*Math.sin(31*t)+.05*Math.cos(52*t)
 })
}

export function spectrum(samples:number[]){
 return Array.from({length:32},(_,i)=>{
  const hz=i+1
  let re=0,im=0
  samples.forEach((v,j)=>{
   const phase=tau*hz*j/samples.length
   re+=v*Math.cos(phase)
   im+=v*Math.sin(phase)
  })
  return {hz,value:2*Math.hypot(re,im)/samples.length}
 })
}

export function strongest(samples:number[]){
 return spectrum(samples).reduce((best,bin)=>bin.value>best.value?bin:best)
}

// Align synthetic epochs at 0 ms, remove the pre-event mean and average.
// Identical seeds keep the same first n trials when the slider is moved.
export function averageEpoch(target:boolean,count:number){
 const sum=Array<number>(251).fill(0)
 let seed=target?109:887
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/4294967296
 }
 for(let n=0;n<count;n++){
  const phase=random()*tau,slow=random()*tau
  const epoch=sum.map((_,i)=>{
   const ms=i*4-200
   const peak=(center:number,width:number)=>Math.exp(-(((ms-center)/width)**2))
   return .16*peak(90,45)-.27*peak(172,56)+(target ? .86 : .21)*peak(344,105)
    +.31*Math.cos(ms*.047+phase)+.29*Math.sin(ms*.019+slow)+(random()-.5)*.58
  })
  const baseline=epoch.slice(0,50).reduce((a,b)=>a+b,0)/50
  epoch.forEach((v,i)=>{sum[i]+=(v-baseline)/count})
 }
 return sum
}

export const labEvents=[
 {id:'01',cue:420,marker:420,key:815},
 {id:'02',cue:570,marker:570,key:960},
 {id:'03',cue:370,marker:null,key:728},
 {id:'04',cue:510,marker:510,key:853}
]
