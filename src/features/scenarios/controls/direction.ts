import type {Direction,GameAction} from './control'
const delta:Record<Direction,[number,number]>={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
export function directionOffset(action:GameAction){
  return typeof action==='string' && Object.hasOwn(delta,action) ? delta[action as Direction] : undefined
}
