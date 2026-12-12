const shapes=[
 'M5 30Q4 10 29 6L35 6 29 21 15 26 12 34Z',
 'M35 6Q51 4 62 18L48 26 29 21Z',
 'M14 29L28 22 49 27 43 37 23 38Q14 37 14 29Z',
 'M62 18Q73 33 56 35L46 34 49 26Z',
 'M45 35Q66 33 56 44Q46 48 40 41Z',
 'M32 37L39 36 43 48 38 48Z'
]
export function MiniBrain({index}:{index:number}){
 return <svg viewBox="0 0 72 52" aria-hidden="true">{shapes.map((d,i)=><path key={i} d={d} fill={i===index?'currentColor':'none'} stroke="currentColor" strokeWidth="1.2" opacity={i===index?1:.5}/>)}</svg>
}
