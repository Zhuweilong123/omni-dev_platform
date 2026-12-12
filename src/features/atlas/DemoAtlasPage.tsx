import {regions} from './regions'
import {tabs} from '../../app/routes'
import {resourceTabs,forRegion} from '../workspace/resources'
import {useRef} from 'react'
import {loadSurface} from '../guide/surfaceCache'
import './demoAtlas.css'

const resourceMenu=Object.fromEntries(regions.map(({id})=>[id,
  resourceTabs.map(tab=>({tab,label:tabs[tab],count:forRegion(id,tab).length}))
]))

type Action = 'replay'|'skip'
type SceneWindow = Window & {playEntrance?:(action:Action)=>void}

export function DemoAtlasPage({from,arrived}:{from?:string,arrived:boolean}){
  const frame=useRef<HTMLIFrameElement>(null)
  const sceneUrl=new URL('atlas-themes/obsidian.html',document.baseURI)
  if(from||arrived)sceneUrl.searchParams.set('view','brain')
  if(from)sceneUrl.searchParams.set('from',from)

  function attachFrame(node:HTMLIFrameElement|null){
    frame.current=node
    if(node){
      // Start the CPU work while the frame loads Three and the entrance shaders.
      const surface=loadSurface()
      // The frame awaits this promise after its script loads, including errors.
      void surface.catch(()=>{})
      Object.assign(node,{resourceMenu,loadObsidian:()=>import('./obsidianHome'),surface})
    }
  }
  function play(action:Action){
    const scene=frame.current?.contentWindow as SceneWindow|null
    if(scene?.playEntrance)scene.playEntrance(action)
    else if(frame.current)Object.assign(frame.current,{pendingEntrance:action})
  }
  return <main className="demoAtlas">
    <div className="entranceControls">
      <button onClick={()=>play('skip')}>直接查看大脑 ↗</button>
    </div>
    <iframe ref={attachFrame} className="demoAtlasFrame" title="交互式脑区图谱" src={sceneUrl.href}/>
  </main>
}
