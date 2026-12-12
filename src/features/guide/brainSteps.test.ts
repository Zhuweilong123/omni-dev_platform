import {describe,it,expect} from 'vitest'
import {advance,wheelSteps} from './brainSteps'

describe('brain story navigation',()=>{
 it.each([3,4])('retraces all stages of a %i-step scene',count=>{
  const lengths=[6,count,5,1]
  const states=lengths.flatMap((size,chapter)=>Array.from({length:size},(_,offset)=>({chapter,offset})))
  states.forEach((p,i)=>{
   expect(advance(p,1,lengths)).toEqual(states[i+1]??p)
   expect(advance(p,-1,lengths)).toEqual(states[i-1]??p)
  })
 })
 it('ignores a trackpad tail but accepts a fresh swipe',()=>{
  const move=wheelSteps()
  expect([3,9,18,37,58,33,15,5,2].map((v,i)=>move(v,0,i*16))).toEqual([0,0,1,0,0,0,0,0,0])
  expect(move(45,0,400)).toBe(1)
  expect(move(-41,0,470)).toBe(-1)
 })
 it('allows individual mouse detents and immediate reversal',()=>{
  const move=wheelSteps()
  expect([100,100,-100].map((v,i)=>move(v,0,i*95))).toEqual([1,1,-1])
  expect(move(3,1,350)).toBe(1)
 })
})
