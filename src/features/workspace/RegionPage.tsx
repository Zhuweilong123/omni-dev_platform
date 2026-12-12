import {useState} from 'react'
import {groups,type Region} from '../atlas/regions'
import {MiniBrain} from '../atlas/MiniBrain'
import {regionUrl,tabs,type Tab} from '../../app/routes'
import {AtlasCloud} from '../guide/AtlasCloud'
import {anatomy} from '../guide/BrainGuide'
import {ScenarioGame} from '../scenarios/ScenarioGame'
import {ScenarioHub} from '../scenarios/ScenarioHub'
import {forRegion,records,resourceLink,resourceTabs,type Resource} from './resources'
import {SignalPreview} from './SignalPreview'
import {ModelPreview} from './ModelPreview'
import '../scenarios/scenarios.css'
import './regionResources.css'

const number=(n:number)=>String(n).padStart(2,'0')
const groupId=(index:number,side:number)=>(index<4?(side<0?'left-':'right-'):'')+groups[index].id

function Links({item,region}:{item:Resource;region:Region}){
 const related=records.filter(r=>item.links.includes(r.id))
 if(!related.length&&item.id!=='visual-signal')return null
 return <div className="rsLinks">
  {item.id==='visual-signal'&&<>
   <a download href="./visual-signal.csv"><span aria-hidden="true">↓</span> 下载 CSV 样例</a>
   <a href={regionUrl(region.id,'models')}>查看解码模型 ↗</a>
  </>}
  {related.map(target=><a key={target.id} href={resourceLink(region.id,target)}>{target.title} ↗</a>)}
 </div>
}

function Models({items,region}:{items:Resource[];region:Region}){
 const [open,select]=useState(items[0].id)
 return <div className="rsModels">
  {items.map((item,i)=>{
   const active=open===item.id
   return <section key={item.id} className="rsModel">
    <h2><button type="button" aria-expanded={active} aria-controls={'model-'+item.id} onClick={()=>select(active?'':item.id)}>
     <span>{number(i+1)}</span>{item.title}<i aria-hidden="true">{active?'−':'+'}</i>
    </button></h2>
    <div hidden={!active} id={'model-'+item.id}>
     <div className="rsSource">{item.source}</div>
     <ModelPreview id={item.id}/>
     {item.id!=='mi-lightweight'&&<div className="rsMeta">{item.meta}</div>}
     <p>{item.description}</p>
     <Links item={item} region={region}/>
    </div>
   </section>
  })}
 </div>
}

function Alternatives({region,tab,index}:{region:Region;tab:Tab;index:number}){
 const other=resourceTabs.filter(t=>t!==tab&&forRegion(region.id,t).length)
 const examples=groups.flatMap((g,i)=>{
  const id=groupId(i,region.id.startsWith('right-')?1:-1)
  const entries=forRegion(id,tab)
  return entries.length?[{id,label:g.name,name:entries[0].title}]:[]
 })
 return <section className="rsEmpty">
  <h2>{region.name}暂无专属{tab==='models'?'模型':tabs[tab]}</h2>
  <p>{anatomy[index].connection}</p>
  <div className="rsChoices">
   {other.map(t=><a href={regionUrl(region.id,t)} key={t}><span>本脑区</span>{tabs[t]}<i>↗</i></a>)}
   {examples.map(example=><a key={example.id} href={regionUrl(example.id,tab)}>
    <span>{example.label}示例</span>{example.name}<i>↗</i>
   </a>)}
   <a href="#/guide/paradigms"><span>采集范式</span>浏览脑电采集场景<i>↗</i></a>
  </div>
 </section>
}

function Experiments({region,items}:{region:Region;items:Resource[]}){
 return <div className="rsExperiments">
  <ScenarioHub region={region.id} isCurrent={id=>items.some(item=>item.id===id)}/>
  {items.map(item=><section key={item.id} className="rsExperiment" data-scenario={item.id}>
   <div className="rsExperimentHead">
    <h2>{item.title}</h2>
    <span>{item.source}　/　离线演示</span>
    <details className="rsHelp"><summary>操作说明</summary><div><p>{item.description}</p><p>{item.meta}</p></div></details>
   </div>
   {item.id==='visual-demo'?<><div className="rsPipeline"><span>O1 · Oz · O2</span><span><i>→</i>平均功率谱</span><span><i>→</i>预期峰值 10 Hz</span></div><p>{item.description}</p></>:<ScenarioGame key={region.id+item.id} id={item.id}/>}
   <Links item={item} region={region}/>
  </section>)}
 </div>
}

export function RegionPage({region,tab}:{region:Region;tab:Tab}){
 const index=groups.findIndex(g=>g.id===region.id.replace(/^(left|right)-/,''))
 const side=region.id.startsWith('right-')?1:-1
 const [reset,recenter]=useState(0)
 const [preview,hover]=useState(-1)
 const items=forRegion(region.id,tab)
 const games=tab==='applications'&&items.length>0
 const switchRegion=(i:number,s:number)=>{
  const target=groupId(i,s)
  if(target===region.id)recenter(n=>n+1)
  else location.hash=regionUrl(target,tab)
 }
 const identity=<div className="rsIdentity">
  <small>{number(index+1)}　/　06　 ·　 {region.english}</small>
  <div><h1>{region.name}</h1><span>{anatomy[index].verb}</span></div>
 </div>
 const hemisphere=index<4&&<div className="rsSides" role="group" aria-label="半球">
  {[-1,1].map(s=><a key={s} href={regionUrl(groupId(index,s),tab)} aria-current={side===s?'page':undefined}>{s<0?'左':'右'}半球</a>)}
 </div>
 return <main className={'resourceWorkspace rsPage'+(games?' scenarioWorkspace':'')}>
  <div className="rsTop">
   <a className="brand" href="#/atlas"><i>∿</i>脑域 <strong>Atlas</strong></a>
   <nav aria-label="资源类型" className="rsTabs">{resourceTabs.map(t=>
    <a key={t} aria-current={t===tab?'page':undefined} href={regionUrl(region.id,t)}>{tabs[t]}<sup>{forRegion(region.id,t).length}</sup></a>
   )}</nav>
   <div className="rsUtilities"><a href="#/docs">开发者文档</a><a href="#/forum">开发者论坛 ↗</a></div>
  </div>
  {games?<div className="rsGameBody">
   <div className="rsGameIdentity">{identity}{hemisphere}</div>
   <Experiments region={region} items={items}/>
  </div>:<div className="rsStage">
   {identity}
   <div className="rsVisual">
    <AtlasCloud index={index} side={side} reset={reset} preview={preview} network={[]} chapter={0} stage={0}
     sequence={0} command="LEFT" onSelect={switchRegion}/>
    <div className="rsControls">{hemisphere}<button onClick={()=>recenter(n=>n+1)}>↺ 重置视角</button></div>
   </div>
   <div className="rsContent" key={region.id+tab}>
    {!items.length?<Alternatives region={region} tab={tab} index={index}/>:
     tab==='models'?<Models region={region} items={items}/>:items.map(item=>
      <section key={item.id}>
       <h2>{item.title}</h2>
       <div className="rsMeta">{item.meta}　 ·　{item.source}</div>
       {item.id==='visual-signal'&&<SignalPreview/>}
       <p>{item.description}</p>
       <Links region={region} item={item}/>
      </section>)}
   </div>
  </div>}
  <div className="rsBottom">
   <nav className="rsRegions" aria-label="切换脑区" onMouseLeave={()=>hover(-1)}>
    {groups.map((group,i)=><a key={group.id} href={regionUrl(groupId(i,side),tab)}
     aria-current={index===i?'page':undefined} onMouseEnter={()=>hover(i)} onFocus={()=>hover(i)} onBlur={()=>hover(-1)}>
     <MiniBrain index={i}/>{group.name}
    </a>)}
   </nav>
   <div className="rsFoot"><a href={'#/guide/brain/'+region.id}>← 返回探索大脑</a>
    {!games&&<span>点击选择脑区　·　拖动旋转</span>}
    <a href="#/guide/brain/project">开始开发 ↗</a>
   </div>
  </div>
 </main>
}
