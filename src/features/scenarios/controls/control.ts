export type Direction = 'up'|'down'|'left'|'right'
export type GameAction = Direction|'confirm'|'delete'|{letter:string}
type ActionSource = 'keyboard'|'bci'|'replay'
type Receiver = (action:GameAction,source:ActionSource)=>boolean|void
let active:Receiver|undefined

/** Both keyboard and decoded BCI commands enter the currently running game here. */
export function dispatchGameAction(action:GameAction,source:ActionSource='bci'){
  return active?.(action,source)
}
export function connectGame(receiver:Receiver){
  active=receiver
  return ()=>{if(active===receiver)active=undefined}
}
const keys:Record<string,GameAction>={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'confirm',Backspace:'delete'}
export function keyboardAction(key:string):GameAction|undefined{
  return keys[key]??(/^[a-z]$/i.test(key)?{letter:key.toUpperCase()}:undefined)
}
