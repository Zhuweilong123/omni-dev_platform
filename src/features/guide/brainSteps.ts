export type Position={chapter:number;offset:number}

export function advance({chapter,offset}:Position,direction:number,lengths:number[]):Position{
 const next=offset+direction
 if(next<0)return chapter?{chapter:chapter-1,offset:lengths[chapter-1]-1}:{chapter,offset}
 if(next>=lengths[chapter])return chapter<lengths.length-1?{chapter:chapter+1,offset:0}:{chapter,offset}
 return {chapter,offset:next}
}

// A touchpad can emit dozens of decreasing deltas after a single flick.
export function wheelSteps(){
 let last=-Infinity,total=0,fired=false,lastDelta=0
 return (delta:number,mode:number,now:number)=>{
  if(!delta)return 0
  const gap=now-last
  const tick=mode!==0||Math.abs(delta)===100||Math.abs(delta)===120
  const reversed=delta*lastDelta<0
  if(gap>165||reversed||(tick&&delta===lastDelta&&gap>35)){
   total=0;fired=false
  }
  last=now;lastDelta=delta
  if(fired)return 0
  total+=delta
  if(!tick&&Math.abs(total)<28)return 0
  fired=true
  return Math.sign(delta)
 }
}
