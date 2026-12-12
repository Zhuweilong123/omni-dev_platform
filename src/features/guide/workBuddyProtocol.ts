export const phases=[
 {code:101,name:'注视',onset:0},
 {code:102,name:'提示',onset:2},
 {code:103,name:'想象或放松',onset:3},
 {code:104,name:'休息',onset:6}
]
export const trialSeconds=8
export const cues={left:'左手',right:'右手',idle:'放松'}
export type Cue=keyof typeof cues

export function schedule(repeats=1){
 const order=Array.from({length:repeats},()=>Object.keys(cues) as Cue[]).flat()
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 return order.flatMap((cue,index)=>phases.map(phase=>({
  ...phase,cue,trial:index+1,planned:index*trialSeconds+phase.onset
 })))
}

export function demoLog(order:ReturnType<typeof schedule>,times:number[]){
 if(times.length!==order.length+1)throw Error('Incomplete run')
 return ['onset\tduration\ttrial\tcode\tcue\tplanned_onset\tsource',...order.map((phase,i)=>
  [((times[i]-times[0])/1000).toFixed(4),((times[i+1]-times[i])/1000).toFixed(4),
   phase.trial,phase.code,phase.cue,phase.planned,'browser_demo'].join('\t')
 )].join('\n')
}

export const tasks=[
 {name:'总结要点',prompt:'请用两句话总结会议要点。'},
 {name:'提取待办',prompt:'请按事项、负责人、截止日期列出待办。未明确的信息标为待定。'},
 {name:'生成提纲',prompt:'请按进展、风险、下一步生成汇报提纲。'}
]
export function moveFocus(index:number,prediction:string){
 if(prediction==='left')return (index+tasks.length-1)%tasks.length
 if(prediction==='right')return (index+1)%tasks.length
 return index
}

export function plannedEvents(rate:number){
 const rows=['block,trial,code,cue,onset_s,duration_s,sample,source']
 for(let block=1;block<=4;block++){
  const order=schedule(10)
  order.forEach(({trial,code,cue,planned},i)=>{
   const end=order[i+1]?.planned??trial*trialSeconds
   rows.push([block,trial,code,cue,planned,end-planned,planned*rate,'plan'].join(','))
  })
 }
 return rows.join('\n')
}
