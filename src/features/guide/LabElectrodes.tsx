const electrodes=[{name:'O1',x:82,y:174},{name:'Oz',x:130,y:191},{name:'O2',x:178,y:174}]
export function LabElectrodes({channel,onSelect}:{channel:number;onSelect:(value:number)=>void}){
 return <div className="labElectrodes"><svg viewBox="0 0 260 240" role="img" aria-label="头顶视角：上方为前侧，三个枕区电极位于后侧"><ellipse cx="130" cy="124" rx="85" ry="92"/><path d="M117 34 L130 17 143 34 M45 105 C24 91 24 150 45 142 M215 105 C236 91 236 150 215 142 M130 40V207 M55 124H205"/><text x="130" y="12" textAnchor="middle">前侧</text><text x="130" y="235" textAnchor="middle">后侧 / 枕区</text></svg>{electrodes.map((e,i)=><button key={e.name} style={{left:e.x/260*100+'%',top:e.y/240*100+'%'}} aria-label={'选择 '+e.name+' 电极'} aria-pressed={i===channel} onClick={()=>onSelect(i)}><i/>{e.name}</button>)}</div>
}
