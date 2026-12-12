import {useEffect,useRef,useState} from 'react'
import {connectGame,dispatchGameAction,keyboardAction} from '../controls/control'
import {controlCar,drive,lapLength,leaveLaneControl,newDrive,roadCenter,selectLane,tapSteeringDuration,type SteeringDirection} from './driving'
import {nightSky} from './night'
import {paintRace} from './scene'
import {createChaseView} from './chaseView'
import {RaceReplay,type ReplayResult,type ReplayTrial} from './RaceReplay'
import './race.css'
import {FullscreenButton} from '../shared/FullscreenButton'
import {LaunchPrompt} from '../shared/LaunchPrompt'

const simulationHz=120
const simulationStep=1/simulationHz
const maxFrameTime=.2
type ControlMode='keyboard'|'brain'

export function RaceGame(){
  const [playing,setPlaying]=useState(false)
  const playingRef=useRef(false)
  const [paused,setPaused]=useState(false)
  const [hud,setHud]=useState(newDrive)
  const [mode,setMode]=useState<ControlMode>('keyboard')
  const currentMode=useRef<ControlMode>('keyboard')
  const [replayStatus,setReplayStatus]=useState<'idle'|'running'|'stopped'|'complete'>('idle')
  const [replayResult,setReplayResult]=useState<ReplayResult|null>(null)
  const replay=useRef<{trials:ReplayTrial[];ticks:number}|null>(null)
  const car=useRef(newDrive())
  const panel=useRef<HTMLDivElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const chase=useRef<ReturnType<typeof createChaseView>>(null)
  const keys=useRef<SteeringDirection[]>([])
  const pointer=useRef<{id:number;direction:SteeringDirection}|null>(null)

  function clearSteering(){
    keys.current=[]
    pointer.current=null
  }

  function switchMode(next:ControlMode){
    if(next===currentMode.current)return
    currentMode.current=next
    clearSteering()
    if(replay.current){
      replay.current=null
      setReplayStatus('stopped')
    }
    const vehicle=car.current
    vehicle.input=0
    vehicle.target=0
    vehicle.pulse=0
    vehicle.steer=0
    vehicle.cruise=vehicle.speed
    if(next==='brain'){
      const lane=vehicle.x<roadCenter(vehicle.distance)?'left':'right'
      if(playingRef.current)selectLane(vehicle,lane)
      else car.current=newDrive(lane)
    }else{
      leaveLaneControl(vehicle)
      if(!playingRef.current)car.current=newDrive()
    }
    setHud({...car.current})
    setMode(next)
    panel.current?.focus({preventScroll:true})
  }

  useEffect(()=>{
    function handleShortcut(event:KeyboardEvent){
      if(event.defaultPrevented||event.repeat||event.isComposing||event.ctrlKey||event.altKey||event.metaKey||event.key.toLowerCase()!=='q')return
      if(event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,[contenteditable="true"]'))return
      event.preventDefault()
      switchMode(currentMode.current==='keyboard'?'brain':'keyboard')
    }
    window.addEventListener('keydown',handleShortcut)
    return ()=>window.removeEventListener('keydown',handleShortcut)
  },[])

  function restart(trials?:ReplayTrial[]){
    replay.current=trials?{trials,ticks:0}:null
    setReplayStatus(trials?'running':'idle')
    setReplayResult(null)
    car.current=newDrive(currentMode.current==='brain'?'right':null)
    playingRef.current=true
    clearSteering()
    setHud({...car.current})
    setPaused(false)
    setPlaying(true)
    panel.current?.focus()
  }

  function stopReplay(status:'stopped'|'complete'){
    replay.current=null
    car.current.pulse=0
    setReplayStatus(status)
    setPaused(true)
  }

  function endGame(){
    replay.current=null
    setReplayStatus('idle')
    setReplayResult(null)
    car.current=newDrive(currentMode.current==='brain'?'right':null)
    playingRef.current=false
    setHud({...car.current})
    setPaused(false)
    setPlaying(false)
  }

  useEffect(()=>{
    const view=chase.current=createChaseView(canvas.current!)
    return ()=>{view?.dispose();chase.current=null}
  },[])

  useEffect(()=>{
    const surface=canvas.current!
    const view=chase.current
    const ctx=view?null:surface.getContext('2d')
    let width=1,height=1,sky:HTMLCanvasElement|undefined
    function paint(dt=0){
      if(view)view.paint(car.current,dt)
      else if(ctx&&sky)paintRace(ctx,car.current,width,height,sky)
    }
    function resize(){
      width=surface.clientWidth
      height=surface.clientHeight
      if(view)view.resize(width,height)
      else if(ctx){
        sky=nightSky(width,height)
        const ratio=Math.min(window.devicePixelRatio,2)
        surface.width=Math.round(width*ratio)
        surface.height=Math.round(height*ratio)
        ctx.setTransform(ratio,0,0,ratio,0,0)
      }
      paint()
    }
    resize()
    const observer=new ResizeObserver(resize)
    observer.observe(surface)
    if(!playing)return ()=>observer.disconnect()
    let frame=0,last=performance.now(),lastHud=0,simulationTime=0,lastInput=0
    const disconnect=connectGame((action,source)=>{
      if(paused)return
      const expectedSource=currentMode.current==='keyboard'?'keyboard':replay.current?'replay':'bci'
      if(source===expectedSource)return controlCar(car.current,action)
    })
    function animate(now:number){
      const dt=Math.min(maxFrameTime,(now-last)/1000)
      const held=pointer.current?.direction??keys.current.at(-1)??null
      // Accumulate frame time as in JavaScript Racer's Game.run loop (common.js).
      simulationTime+=dt
      while(simulationTime>=simulationStep){
        const session=replay.current
        if(session){
          if(session.ticks%simulationHz===0){
            const trial=session.trials[session.ticks/simulationHz]
            if(!trial){
              stopReplay('complete')
              return
            }
            const applied=dispatchGameAction(trial.predicted,'replay')===true
            setReplayResult({...trial,applied})
          }
          session.ticks++
        }
        drive(car.current,simulationStep,held)
        simulationTime-=simulationStep
      }
      last=now
      paint(dt)
      if(now-lastHud>80||car.current.input!==lastInput){
        setHud({...car.current})
        lastHud=now
        lastInput=car.current.input
      }
      frame=requestAnimationFrame(animate)
    }
    const pauseOnBlur=()=>{clearSteering();setPaused(true)}
    const visibility=()=>{if(document.hidden)pauseOnBlur()}
    window.addEventListener('blur',pauseOnBlur)
    document.addEventListener('visibilitychange',visibility)
    if(!paused){panel.current?.focus();frame=requestAnimationFrame(animate)}
    return ()=>{
      disconnect();observer.disconnect();cancelAnimationFrame(frame)
      clearSteering()
      window.removeEventListener('blur',pauseOnBlur)
      document.removeEventListener('visibilitychange',visibility)
    }
  },[playing,paused,mode])

  const lapDistance=hud.distance%lapLength
  const steeringPercent=Math.round(Math.abs(hud.steer)*100)
  const steeringStatus=paused?'已暂停':hud.input<0?'左转指令':hud.input>0?'右转指令':steeringPercent?'回正中':'无转向指令'
  const steeringResponse=steeringPercent===0?'0%':`${hud.steer<0?'左':'右'} ${steeringPercent}%`
  const replaying=replayStatus==='running'
  const brainMode=mode==='brain'
  const laneLabel=hud.lane==='left'?'左车道':'右车道'

  return <div className="raceCockpit" ref={panel} tabIndex={playing?0:-1} aria-label="驾驶操作区"
    onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))clearSteering()}}
    onKeyDown={event=>{
      if(!playing||event.ctrlKey||event.metaKey||event.altKey||paused||currentMode.current!=='keyboard'||event.target instanceof HTMLSelectElement)return
      const action=keyboardAction(event.key)
      if(action!=='left'&&action!=='right'&&action!=='up'&&action!=='down')return
      event.preventDefault()
      if(event.repeat)return
      if(action==='left'||action==='right'){
        keys.current.push(action)
        controlCar(car.current,action,tapSteeringDuration)
      }else dispatchGameAction(action,'keyboard')
    }}
    onKeyUp={event=>{
      const action=keyboardAction(event.key)
      if(action==='left'||action==='right')keys.current=keys.current.filter(key=>key!==action)
    }}>
    <div className="raceModeBar">
      <div className="raceModeChoices" role="group" aria-label="驾驶模式">
        <button type="button" aria-pressed={!brainMode} onClick={()=>switchMode('keyboard')}>按键控制</button>
        <button type="button" aria-pressed={brainMode} onClick={()=>switchMode('brain')}>脑控模式</button>
      </div>
      <span className="raceModeShortcut"><kbd>Q</kbd> 切换</span>
    </div>
    <div className="raceViewport"><canvas ref={canvas} aria-label="夜间循环赛道与小车"/>
      <span className="raceFlag">第 {Math.floor(hud.distance/lapLength)+1} 圈</span>
      <div className="raceLap" aria-label="单圈进度" role="progressbar" aria-valuenow={Math.floor(lapDistance)} aria-valuemax={lapLength}>
        <i style={{transform:'scaleX('+(lapDistance/lapLength)+')'}}/>
      </div>
      {(paused||hud.impact>0||hud.offRoad)&&<span className="raceNotice">{paused?'已暂停':hud.impact>0?'碰到路锥 · 减速':'驶入路肩 · 减速'}</span>}
    </div>
    {playing&&<div className="instruments">
      {brainMode?<div className="raceSteering" role="group" aria-label="车道状态">
        <div className="raceSteeringReadout">
          <span>{paused?'已暂停':hud.laneChange?'正在换道':'当前车道'}</span><span>{laneLabel}</span>
        </div>
        <div className="raceLaneStatus">
          {(['left','right'] as const).map(lane=><span key={lane} data-selected={hud.lane===lane}>
            {lane==='left'?'← 左车道':'右车道 →'}
          </span>)}
        </div>
      </div>:<div className="raceSteering" role="group" aria-label="转向仪表">
        <div className="raceSteeringReadout"><span>{steeringStatus}</span><span>响应 {steeringResponse}</span></div>
        <div className="raceSteeringMeter" aria-hidden="true">
          <div><i style={{width:`${hud.steer<0?steeringPercent:0}%`}}/></div>
          <div><i style={{width:`${hud.steer>0?steeringPercent:0}%`}}/></div>
        </div>
        <div className="raceSteeringKeys">
          {(['left','right'] as const).map(direction=>{
            const left=direction==='left'
            return <button key={direction} type="button" disabled={!playing||paused||brainMode}
              data-active={!paused&&hud.input===(left?-1:1)}
              onPointerDown={event=>{
                if(event.button!==0||pointer.current)return
                event.preventDefault()
                event.currentTarget.setPointerCapture(event.pointerId)
                pointer.current={id:event.pointerId,direction}
                controlCar(car.current,direction,tapSteeringDuration)
              }}
              onLostPointerCapture={event=>{if(pointer.current?.id===event.pointerId)pointer.current=null}}
              onClick={event=>{if(event.detail===0)controlCar(car.current,direction,tapSteeringDuration)}}>
              {left?<><kbd>←</kbd> 左转</>:<>右转 <kbd>→</kbd></>}
            </button>
          })}
        </div>
      </div>}
      <div><strong>{Math.round(hud.speed*3.6)}</strong><small>km/h</small></div>
      <div><strong>{Math.floor(hud.distance)}</strong><small>行驶米数</small></div>
      <div><strong>{hud.hits}</strong><small>碰锥次数</small></div>
    </div>}
    <div hidden={!brainMode}>
      <RaceReplay status={replaying&&paused?'paused':replayStatus} result={replayResult}
        onStart={restart} onStop={()=>stopReplay('stopped')}/>
    </div>
    <div className="gameToolbar">{playing?<span>{replaying?'离线脑控回放':brainMode?'等待脑控指令':'方向键控制车辆'}</span>:
        <LaunchPrompt title="赛道小车" onStart={()=>restart()}
          keys={brainMode?['模型回放切换车道','Q 切回按键控制']:['← → 转向 · ↑ ↓ 调速','避开路锥 · 每圈 1.2 km']}/>}
      <FullscreenButton panel={panel}/>
      {playing ? <>
      <button className="gameButton" onClick={()=>setPaused(!paused)}>{paused?'继续驾驶':'暂停'}</button>
      <button className="gameButton" onClick={()=>restart(replay.current?.trials)}>重新开始</button>
      <button className="gameButton" onClick={endGame}>结束游戏</button>
      </> : null}
    </div>
  </div>
}
