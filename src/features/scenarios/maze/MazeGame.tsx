import {GamePanel} from '../shared/GamePanel'
import type {GameAction} from '../controls/control'
import {directionOffset} from '../controls/direction'
import {MazeSurface} from './MazeSurface'
import './maze.css'

// Seeded depth-first carving creates a connected maze with reproducible levels.
function carve(size:number,seed:number){
  const grid=Array.from({length:size},()=>Array<string>(size).fill('#'))
  function visit(x:number,y:number){
    grid[y][x]='.'
    const directions=[[2,0],[-2,0],[0,2],[0,-2]]
    for(let i=3;i>0;i--){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const j=Math.floor(seed/4294967296*(i+1))
      ;[directions[i],directions[j]]=[directions[j],directions[i]]
    }
    for(const [dx,dy] of directions){
      const nx=x+dx,ny=y+dy
      if(nx<=0||ny<=0||nx>=size-1||ny>=size-1||grid[ny][nx]!== '#')continue
      grid[y+dy/2][x+dx/2]='.'
      visit(nx,ny)
    }
  }
  visit(1,1)
  return grid.map(row=>row.join(''))
}
const levels=[
  ['#########','#...#...#','###.#.#.#','#...#.#.#','#.###.#.#','#.....#.#','#######.#','#.......#','#########'],
  carve(13,582),carve(17,619)
]
function begin(level:number){
  return {level,x:1,y:1,steps:0,trail:new Set(['1,1']),hint:'',won:false}
}
const initial=begin(0)
function advance(state:typeof initial,action:GameAction){
  const offset=directionOffset(action)
  if(!offset)return state
  const x=state.x+offset[0],y=state.y+offset[1]
  const board=levels[state.level]
  if(board[y][x]==='#')return {...state,hint:'前方有墙'}
  const exitX=state.level===0?1:board.length-2
  return {...state,x,y,steps:state.steps+1,trail:new Set(state.trail).add(x+','+y),hint:'',won:x===exitX&&y===board.length-2}
}
export function MazeGame(){
  return <GamePanel model="maze" launch={{title:'四向迷宫',keys:['方向键或点按移动','抵达菱形出口']}} initial={initial} advance={advance} next={s=>begin(s.level+1)} canContinue={s=>s.level<levels.length-1}>
    {(s,send)=>{
      const board=levels[s.level]
      return <section className="mazeStage">
        <div className="gameReadout"><span>关卡 <b>{s.level+1} / {levels.length}</b></span><span>移动 <b>{s.steps} 步</b></span></div>
        <MazeSurface key={s.level} board={board} state={s}/>
        <div className="mazeNav">
          <span>当前位置</span>
          <div role="group" aria-label="移动方向">
            {(['left','up','down','right'] as const).map((direction,i)=>
              <button type="button" key={direction} disabled={!send} aria-label={'向'+'左上下右'[i]+'移动'}
                onClick={()=>send?.(direction)}>{'←↑↓→'[i]}</button>)}
          </div>
          <span>出口</span>
        </div>
      </section>
    }}
  </GamePanel>
}
