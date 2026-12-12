import {useId} from 'react'

type Board=string[]
type Position={x:number;y:number;level:number;trail:Set<string>}

// Each wall edge is drawn once. The same topology connects visited cells.
function segments(size:number,includes:(x:number,y:number)=>boolean){
  let lines=''
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    if(!includes(x,y))continue
    const start='M'+(x*40+20)+' '+(y*40+20)
    if(includes(x+1,y))lines+=start+'h40'
    if(includes(x,y+1))lines+=start+'v40'
  }
  return lines
}

export function MazeSurface({board,state}:{board:Board;state:Position}){
  const id=useId()
  const size=board.length
  const width=size*40
  const walls=segments(size,(x,y)=>board[y]?.[x]==='#')
  const route=segments(size,(x,y)=>state.trail.has(x+','+y))
  const goal=state.level===0?60:width-60
  return <div className="mazeProjection">
    <svg className="mazeSurface" viewBox={'0 0 '+width+' '+(width+16)} role="img"
      aria-label={'迷宫，当前位置第 '+state.y+' 行第 '+state.x+' 列，出口第 '+(size-2)+' 行第 '+(state.level===0?1:size-2)+' 列'}>
      <defs>
        <linearGradient id={id+'wall'} x2=".65" y2="1">
          <stop stopColor="#1d435e"/><stop offset=".46" stopColor="#0a192a"/><stop offset="1" stopColor="#18375a"/>
        </linearGradient>
        <radialGradient id={id+'orb'}><stop stopColor="white"/><stop offset=".28" stopColor="#84faff"/>
          <stop offset=".36" stopColor="#00c4ff"/><stop offset="1" stopColor="#008dff" stopOpacity="0"/></radialGradient>
        <pattern id={id+'grid'} width="40" height="40" patternUnits="userSpaceOnUse">
          <circle cx="20" cy="20" r="1.25" fill="#426c96"/>
        </pattern>
      </defs>
      <rect x="7" y="8" width={width-14} height={width-9} rx="12" fill="#030b14"/>
      <rect width={width} height={width} fill={'url(#'+id+'grid)'}/>
      <g strokeLinecap="round" fill="none">
        <path d={walls} stroke="#1f6698" strokeWidth="25" transform="translate(0 13)"/>
        <path d={walls} stroke="#081c36" strokeWidth="25" transform="translate(0 11)"/>
        <path d={walls} stroke="#13406a" strokeWidth="25" transform="translate(0 7)"/>
        <path d={walls} stroke="#71d9ff" strokeWidth="26"/>
        <path d={walls} stroke={'url(#'+id+'wall)'} strokeWidth="24"/>
        <path d={walls} stroke="#8ddcff" strokeOpacity=".28" strokeWidth="1" strokeDasharray="1 4"/>
        <path d={route} stroke="#009dff" strokeWidth="8" opacity=".28"/>
        <path d={route} stroke="#54eaff" strokeWidth="2.6"/>
        <path d={route} stroke="#fff" strokeWidth="3" strokeDasharray=".1 10"/>
      </g>
      <g transform={'translate('+goal+' '+(width-56)+')'} className="mazeBeacon">
        <path d="M0 -14L14 0 0 14 -14 0Z" fill="#793fff" stroke="#e8dfff" strokeWidth="2"/>
        <path d="M0 -6L6 0 0 6 -6 0Z" fill="white"/>
      </g>
      <g className="mazeCursor" style={{transform:'translate('+(state.x*40+20)+'px,'+(state.y*40+24)+'px)'}}>
        <circle r="25" fill={'url(#'+id+'orb)'}/>
        <circle r="8" fill="white"/>
        <circle className="mazePulse" r="12" stroke="#54faff" strokeWidth="1.6" fill="none"/>
      </g>
    </svg>
  </div>
}
