import {describe,expect,it} from 'vitest'
import {averageEpoch,labEvents,signal,spectrum,strongest,targetHz} from './lessonSignals'

describe('范式体验中的合成信号',()=>{
 it('睁眼与闭眼样例改变幅度，保留主频',()=>{
  for(const amplitude of [.32,.91]){
   const peak=strongest(signal(10,amplitude))
   expect(peak.hz).toBe(10)
   expect(peak.value).toBeCloseTo(amplitude)
  }
 })
 it.each(targetHz)('字符 %i Hz 的主峰与二次谐波来自同一段波形',hz=>{
  const samples=signal(hz,.8,.32)
  const ranked=spectrum(samples).sort((a,b)=>b.value-a.value)
  expect(ranked.slice(0,2).map(bin=>bin.hz)).toEqual([hz,hz*2])
 })
 it('以提示前 200 ms 为基线，平均后可辨认模拟目标响应',()=>{
  for(const count of [1,8,32]){
   for(const target of [true,false]){
    const trace=averageEpoch(target,count)
    expect(trace).toHaveLength(251)
    expect(trace.slice(0,50).reduce((sum,v)=>sum+v,0)).toBeCloseTo(0)
   }
  }
  expect(averageEpoch(true,32)[136]-averageEpoch(false,32)[136]).toBeGreaterThan(.4)
 })
 it('质检练习仅一条记录缺少标记，所有按键都晚于提示',()=>{
  expect(labEvents.filter(row=>row.marker===null).map(row=>row.id)).toEqual(['03'])
  expect(labEvents.every(row=>row.key>row.cue)).toBe(true)
 })
})
