import {useState,useEffect,useRef,type ReactNode} from 'react'
import {connectGame,dispatchGameAction,keyboardAction,type GameAction} from '../controls/control'
import './panel.css'
import {FullscreenButton} from './FullscreenButton'
import {ModelReplay} from './ModelReplay'
import {LaunchPrompt} from './LaunchPrompt'

type PanelProps<State> = {
  initial:State
  advance:(state:State,action:GameAction)=>State
  next?:(state:State)=>State
  canContinue?:(state:State)=>boolean
  children:(state:State,send:((action:GameAction)=>void)|undefined)=>ReactNode
  model?:'maze'|'speller'
  launch:{title:string;keys:string[]}
}

export function GamePanel<State extends {won:boolean,hint:string}>({initial,advance,next,canContinue,children,model,launch}:PanelProps<State>){
  const [playing,start]=useState(false)
  const [state,set]=useState(initial)
  const panel=useRef<HTMLDivElement>(null)
  const [replaying,setReplaying]=useState(false)
  const [epoch,setEpoch]=useState(0)
  useEffect(()=>{
    if(!playing)return
    panel.current?.focus({preventScroll:true})
    return connectGame((action,source)=>{if(!replaying&&source==='keyboard')set(s=>s.won ? s : advance(s,action))})
  },[advance,playing,replaying])
  function send(action:GameAction){
    if(!playing)start(true)
    set(s=>advance(playing?s:initial,action))
    panel.current?.focus({preventScroll:true})
  }
  return <div className="gamePanel" ref={panel} tabIndex={playing?0:-1} aria-label="游戏操作区" onKeyDown={e=>{
    if(!playing||replaying||e.target!==panel.current||e.ctrlKey||e.metaKey||e.altKey)return
    const action=keyboardAction(e.key)
    if(action){e.preventDefault();dispatchGameAction(action,'keyboard')}
  }}>
    <div className="stageSlot">
      {children(playing?state:initial,replaying||state.won?undefined:send)}
    </div>
    {model&&<ModelReplay key={epoch} kind={model} playing={playing} won={state.won}
      onStart={()=>{set(initial);start(true)}} onRunning={setReplaying}
      onAction={action=>set(s=>s.won?s:advance(s,action))}/>}
    <div className="gameToolbar">
      <FullscreenButton panel={panel}/>
      {playing?<span role="status">{state.won?'挑战完成':replaying?'模型回放中':state.hint||'手动控制'}</span>:
          <LaunchPrompt {...launch} onStart={()=>{set(initial);start(true)}}/>}
      {playing ? <>
        {state.won&&next&&canContinue?.(state)&&<button className="gameButton primary" onClick={()=>{set(next(state));panel.current?.focus()}}>下一关</button>}
        <button className="gameButton" onClick={()=>{setEpoch(e=>e+1);setReplaying(false);set(initial);panel.current?.focus()}}>重新开始</button>
        <button className="gameButton" onClick={()=>{start(false);set(initial);setEpoch(e=>e+1);setReplaying(false)}}>结束游戏</button>
      </> : null}
    </div>
  </div>
}
