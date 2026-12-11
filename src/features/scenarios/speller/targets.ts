import type {GameAction} from '../controls/control'
export const letterPages=['ABCDEFGHIJ','KLMNOPQRST','UVWXYZ']
export function targetAction(target:number,page:number):GameAction|undefined{
  if(target===11)return 'delete'
  const letter=letterPages[page]?.[target-1]
  return target>=1&&target<=10&&letter?{letter}:undefined
}
