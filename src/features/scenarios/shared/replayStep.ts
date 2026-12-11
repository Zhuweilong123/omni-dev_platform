import type {GameAction} from '../controls/control'
import {targetAction} from '../speller/targets'

const mazeDirections=['down','right','left','up'] as const
const mazeNames=['下','右','左','上']
const pageCount=3
const emptyLabel='空位（不输入）'

export type ReplayStep={action?:GameAction;label:string;page:number}

/** Turns one model prediction into the game action, a display label and the next speller page. */
export function replayStep(kind:'maze'|'speller',predicted:number,page:number):ReplayStep{
  if(kind==='maze'){
    const action=mazeDirections[predicted-1]
    return action?{action,label:mazeNames[predicted-1],page}:{label:emptyLabel,page}
  }
  if(predicted===12){
    const next=(page+1)%pageCount
    return {label:'切换到第 '+(next+1)+' 页',page:next}
  }
  const action=targetAction(predicted,page)
  if(!action)return {label:emptyLabel,page}
  return {action,label:action==='delete'?'退格':typeof action==='object'?action.letter:'',page}
}
