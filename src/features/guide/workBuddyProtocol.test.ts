import {describe,expect,it} from 'vitest'
import {demoLog,moveFocus,plannedEvents,schedule} from './workBuddyProtocol'

describe('WorkBuddy office paradigm',()=>{
 it('balances the 3 cues within each independent block and restarts the sample counter',()=>{
  const rows=plannedEvents(500).split('\n').slice(1).map(r=>r.split(','))
  expect(rows).toHaveLength(480)
  for(const n of ['1','2','3','4']){
   const block=rows.filter(r=>r[0]===n)
   for(const cue of ['left','right','idle']){
    expect(block.filter(r=>r[2]==='103'&&r[3]===cue)).toHaveLength(10)
   }
   expect(block.slice(0,4).map(r=>r.slice(4,7))).toEqual([
    ['0','2','0'],['2','1','1000'],['3','3','1500'],['6','2','3000']
   ])
   expect(block.at(-1)?.[4]).toBe('238')
  }
 })
 it('keeps measured intervals distinct from planned timing and rejects partial runs',()=>{
  const order=schedule()
  const times=order.map(p=>p.planned*1000+200)
  times[1]+=50
  expect(()=>demoLog(order,times)).toThrow()
  const rows=demoLog(order,[...times,24200]).split('\n')
  expect(rows).toHaveLength(13)
  expect(rows[2].split('\t')).toEqual(['2.0500','0.9500','1','102',order[0].cue,'2','browser_demo'])
 })
 it('moves only for directional predictions',()=>{
  expect(moveFocus(0,'left')).toBe(2)
  expect(moveFocus(2,'right')).toBe(0)
  for(const value of ['idle','reject','unknown'])expect(moveFocus(1,value)).toBe(1)
 })
})
