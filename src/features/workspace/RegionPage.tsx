import type {Region} from '../atlas/regions'
import {regionUrl,tabs,type Tab} from '../../app/routes'
import {records} from './resources'
import {ScenarioGame} from '../scenarios/ScenarioGame'
import {ScenarioHub} from '../scenarios/ScenarioHub'
import '../scenarios/scenarios.css'

export function RegionPage({region,tab}:{region:Region,tab:Tab}){
  return (<main className={'resourceWorkspace '+(tab==='applications'?'scenarioWorkspace':'')}><div className="workspaceBreadcrumb"><a href="#/">全脑图谱</a><span>/</span><span>{region.name}</span><span>/</span><span>{tabs[tab]}</span></div><div className="heading"><div><small>DEVELOPER WORKSPACE</small><h1>{region.name}</h1></div><p>从数据与模型，到可交互的应用实验。</p></div>
    <nav aria-label="资源类型" className="resourceTabs">{(Object.keys(tabs) as Tab[]).map(t=><a key={t} aria-current={t===tab?'page':undefined} href={regionUrl(region.id,t)}>{tabs[t]}</a>)}</nav>
    {tab==='applications'&&<ScenarioHub isCurrent={id=>records.some(r=>r.id===id&&r.regions.includes(region.id))}/>}
    {records.filter(r=>r.regions.includes(region.id)&&r.tab===tab).map(r=><article className="resourceCard" key={r.id} data-scenario={tab==='applications'?r.id:undefined}>
      <div className="resourceIntro"><div><small>{r.source}</small><h2>{r.title}</h2></div>
        {tab==='applications'&&<div className="introTools">
          <details className="resourceHelp"><summary>操作说明</summary><div className="resourceHelpBody"><p>{r.description}</p><p className="meta">{r.meta}</p></div></details>
          <span className="workspaceTag"><i aria-hidden="true"/>交互实验 · 离线演示</span>
        </div>}
      </div>
      {tab!=='applications'&&<><p>{r.description}</p><p className="meta">{r.meta}</p></>}
      {r.id==='visual-signal'&&<a className="action" href="./visual-signal.csv" download>下载 CSV 样例</a>}
      <ScenarioGame key={region.id+r.id} id={r.id}/>
      {r.links.map(link=>{
        const target=records.find(x=>x.id===link)!
        const targetRegion=target.regions.includes(region.id)?region.id:target.regions[0]
        return <a className="action" key={link} href={regionUrl(targetRegion,target.tab as Tab)}>{target.title}</a>
      })}</article>)}
    {!records.some(r=>r.regions.includes(region.id)&&r.tab===tab)&&<article><h2>暂无{tabs[tab]}资源</h2><p>可前往左枕叶体验视觉节律示例。</p><a className="action" href={regionUrl('left-occipital',tab)}>查看左枕叶示例</a></article>}
  </main>
  )
}

