import {useEffect,useRef,useState} from 'react'
import {BrainV2} from '../features/guide/BrainV2'
import {DemoAtlasPage} from '../features/atlas/DemoAtlasPage'
import {regions} from '../features/atlas/regions'
import {RegionPage} from '../features/workspace/RegionPage'
import {tabs,type Tab} from './routes'
import {GuidePage,chapters,type Chapter} from '../features/guide/GuidePage'
import {DeveloperDocs} from '../features/guide/DeveloperDocs'
import {ForumPage} from '../features/forum/ForumPage'
import './styles.css'
import './workspace.css'
import './darkModules.css'

function DiveArrival(){
  const [color]=useState(()=>{
    try{
      const raw=sessionStorage.getItem('atlasDive');sessionStorage.removeItem('atlasDive')
      const dive=raw?JSON.parse(raw) as {color:string,at:number}:null
      return dive&&Date.now()-dive.at<4000&&/^#[0-9a-f]{6}$/i.test(dive.color)?dive.color:null
    }catch{return null}
  })
  const [done,setDone]=useState(false)
  if(!color||done)return null
  return <div className="diveArrival" style={{'--rc':color} as React.CSSProperties} onAnimationEnd={()=>setDone(true)} aria-hidden="true"/>
}

export function App(){
  const [hash,setHash]=useState(location.hash)
  const [,base,id,key]=hash.slice(1).split('/')
  const docs=base==='docs'
  const forum=base==='forum'
  const project=base==='projects'||(base==='guide'&&(id==='start'||id==='brain')&&key==='project')
  const lab=base==='guide'&&(id==='start'||(id==='brain'&&key==='lab'))
  const chapter:Chapter|undefined=project||lab?'start':base==='guide'?(id&&Object.hasOwn(chapters,id)?id as Chapter:'brain'):undefined
  const region=base==='regions'?regions.find(r=>r.id===id):undefined
  const lastRegion=useRef<string|undefined>(undefined)
  if(region)lastRegion.current=region.id
  const tab:Tab=key && Object.hasOwn(tabs,key)?key as Tab:'datasets'
  useEffect(()=>{
    function navigate(){
      setHash(location.hash)
      window.scrollTo(0,0)
    }
    window.addEventListener('hashchange',navigate)
    return ()=>window.removeEventListener('hashchange',navigate)
  },[])
  useEffect(()=>{
    document.title=(docs?'开发者文档':project?'第一个脑机接口项目':forum?'开发者论坛':chapter==='start'?'脑电信号实验':region?region.name+' · '+tabs[tab]:chapter?chapters[chapter]:'全脑图谱')+' | 脑域 Atlas'
  },[region,tab,chapter,forum,project,docs])
  if(chapter==='brain')return <BrainV2 entry={key}/>
  if(region)return <>
    <RegionPage region={region} tab={tab}/>
    <DiveArrival key={region.id}/>
  </>
  return <>
    <header className="portalHeader"><a className="brand" href="#/"><i>∿</i>脑域 <strong>Atlas</strong></a><span className="divider"/><span className="platformName">脑机接口开发者平台</span><a className="portalProjectLink" href="#/guide/brain/project" aria-current={project?'page':undefined}>开始开发</a><a className="portalDocsLink" href="#/docs" aria-current={docs?'page':undefined}>开发者文档</a><a className="portalGuideLink" href="#/forum" aria-current={forum?'page':undefined}>开发者论坛 ↗</a></header>
    {!chapter&&!docs&&!forum&&!project&&<DemoAtlasPage key={hash}
      from={base==='atlas'&&id?undefined:lastRegion.current}
      arrived={base==='atlas'&&(!id||key==='brain')}/>}
    {docs&&<DeveloperDocs key={id} page={id}/>}
    {forum&&<ForumPage view={id} id={key}/>}
    {chapter&&<GuidePage chapter={chapter} workbench={project}/>}
  </>
}
