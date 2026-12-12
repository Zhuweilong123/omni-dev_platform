import mi from '../models/mi-replay.json'
import lee from '../models/lee2019-replay.json'
import ucsd from '../models/ucsd-replay.json'

function metric(label:string,pairs:{actual:number|string;predicted:number|string}[]){
 const correct=pairs.filter(t=>t.actual===t.predicted).length
 return {label,correct,total:pairs.length,accuracy:100*correct/pairs.length}
}
const results:Record<string,ReturnType<typeof metric>[]>={
 'mi-lightweight':mi.map(pack=>metric(pack.title.replace('BCI Competition ','').split(' / ')[0],pack.trials)),
 'lee2019-ssvep':(['cca_1s','etrca_1s'] as const).map(k=>metric(k==='cca_1s'?'CCA · 1 s':'eTRCA · 1 s',
  Object.values(lee).flatMap(p=>p[k].map(([actual,predicted])=>({actual,predicted}))))),
 'ucsd-12jfpm':(['cca_1s','etrca_1s','etrca_3s'] as const).map(k=>metric(k==='cca_1s'?'CCA · 1 s':k==='etrca_1s'?'eTRCA · 1 s':'eTRCA · 3 s',
  Object.values(ucsd).flatMap(p=>p[k])))
}

export function ModelPreview({id}:{id:string}){
 if(id==='spectral-baseline')return <div className="rsPipeline">
  {['三通道输入','计算功率谱','跨通道平均','输出峰值'].map((s,i)=><span key={s}>{i>0&&<i aria-hidden="true">→</i>}{s}</span>)}
 </div>
 if(!results[id])return null
 return <figure className="rsMetrics">
  <figcaption>离线回放　/　正确数与准确率</figcaption>
  {results[id].map(({label,correct,total,accuracy})=><div key={label}>
   <span>{label}</span><i aria-hidden="true"><b style={{width:accuracy+'%'}}/></i>
   <span>{correct} / {total}</span><strong>{Number(accuracy.toFixed(1))}%</strong>
  </div>)}
 </figure>
}
