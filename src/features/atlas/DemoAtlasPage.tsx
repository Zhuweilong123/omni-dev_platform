import {useEffect,useRef,useState} from 'react'
import {regionUrl} from '../../app/routes'
import {regions} from './regions'
import './demoAtlas.css'

const scenes = {
  v4: {name:'星尘汇聚 · V4', path:'atlas-themes/v4.html'},
  glowV3: {name:'流光星轨 · V3', path:'atlas-themes/glow.html?edition=3'},
  glowV4: {name:'流光星轨 · V4', path:'atlas-themes/glow.html?edition=4'},
  glowV5: {name:'流光星轨 · V5', path:'atlas-themes/glow.html?edition=5'}
}
type Theme = keyof typeof scenes
type SceneWindow = Window & {atlasView?:()=>{progress:number, auto:boolean}}
function initialTheme():Theme {
  try {const value=localStorage.getItem('atlas.theme');if(value&&Object.hasOwn(scenes,value))return value as Theme} catch {}
  return 'v4'
}

export function DemoAtlasPage({from,arrived}:{from?:string,arrived:boolean}){
  const [theme,setTheme]=useState(initialTheme)
  const [view,setView]=useState(from||arrived?'?view=brain'+(from?'&from='+encodeURIComponent(from):''):'')
  const frame=useRef<HTMLIFrameElement>(null)
  function applyPalette(){
    const root=frame.current?.contentDocument?.documentElement
    if(root)root.dataset.theme=theme
  }
  useEffect(applyPalette,[theme])
  useEffect(()=>{try {localStorage.setItem('atlas.theme',theme)} catch {}},[theme])
  function switchTheme(next:Theme){
    const state=(frame.current?.contentWindow as SceneWindow|null)?.atlasView?.()
    if(state&&scenes[next].path!==scenes[theme].path)setView(state.progress>.96?'?view=brain':'?progress='+state.progress+'&auto='+Number(state.auto))
    setTheme(next)
  }
  const sceneUrl=new URL(scenes[theme].path,document.baseURI)
  new URLSearchParams(view).forEach((value,key)=>sceneUrl.searchParams.set(key,value))
  return <main className="demoAtlas" data-theme={theme}>
    <div className="atlasControls"><label>图谱主题 <select value={theme} onChange={e=>switchTheme(e.target.value as Theme)}>{Object.entries(scenes).map(([key,t])=><option key={key} value={key}>{t.name}</option>)}</select></label><a href="#/guide/start">新手入门 ↗</a></div>
    <iframe ref={frame} onLoad={applyPalette} className="demoAtlasFrame" title="交互式脑区图谱" src={sceneUrl.href}/>
    <details className="demoAtlasDirectory">
      <summary>脑区资源目录 · 直接进入</summary>
      <nav aria-label="脑区资源目录">{regions.map(region=><a key={region.id} href={regionUrl(region.id)}>{region.name}</a>)}</nav>
    </details>
  </main>
}
