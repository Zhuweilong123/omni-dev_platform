import {GamePanel} from '../shared/GamePanel'
import type {GameAction} from '../controls/control'
import {directionOffset} from '../controls/direction'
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
  return <GamePanel model="maze" launch={{title:'四向迷宫',hint:'沿通道走到菱形出口，共 3 张逐级变大的迷宫。',keys:['↑ ↓ ← → 移动','或使用右侧模型回放']}} initial={initial} advance={advance} next={s=>begin(s.level+1)} canContinue={s=>s.level<levels.length-1}>
    {s=>{
      const board=levels[s.level],size=board.length
      return <section className="mazeStage">
        <div className="gameReadout"><span>关卡 <b>{s.level+1} / {levels.length}</b></span><span>移动 <b>{s.steps} 步</b></span></div>
        <div className="maze" style={{gridTemplateColumns:'repeat('+size+', 1fr)'}}>{board.flatMap((row,y)=>[...row].map((cell,x)=>{
          const exit=x===(s.level===0?1:size-2)&&y===size-2
          return <span key={y*size+x} className={cell==='#'?'wall':'path'}>{exit&&<i className="mazeExit"/>}{x===s.x&&y===s.y?<i className="mazePlayer"/>:s.trail.has(x+','+y)&&<i className="mazeTrail"/>}</span>
        }))}</div>
        <div className="mazeKey"><span>● 当前位置</span><span>◇ 出口</span></div>
      </section>
    }}
  </GamePanel>
}
