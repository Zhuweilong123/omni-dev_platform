export const groups = [
  {id:'frontal', name:'额叶', english:'Frontal lobe', color:'#c89a9a'},
  {id:'parietal', name:'顶叶', english:'Parietal lobe', color:'#a0b29e'},
  {id:'temporal', name:'颞叶', english:'Temporal lobe', color:'#728a9c'},
  {id:'occipital', name:'枕叶', english:'Occipital lobe', color:'#c6937b'},
  {id:'cerebellum', name:'小脑', english:'Cerebellum', color:'#cdb088'},
  {id:'brainstem', name:'脑干', english:'Brainstem', color:'#967753'}
]
export const regions = groups.flatMap((g,i) => (i<4 ? ['left','right'] : ['']).map(side=>({
  ...g, id:side ? side+'-'+g.id : g.id, name:(side==='left'?'左':side==='right'?'右':'')+g.name
})))
export type Region = (typeof regions)[number]
