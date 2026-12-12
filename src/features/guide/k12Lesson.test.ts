import {describe,expect,it} from 'vitest'
import {demo,makeRound,outcome,windowMs} from './k12Lesson'

describe('K12 课堂图形任务',()=>{
 it('每轮有三个圆形和三次需要等待的提示',()=>{
  const shapes=makeRound()
  expect(shapes).toHaveLength(6)
  expect(shapes.filter(shape=>shape==='圆形')).toHaveLength(3)
  expect(shapes).toContain('方形')
  expect(shapes).toContain('三角形')
 })
 it('根据提示种类和是否按键，区分四种行为',()=>{
  expect(demo.map(outcome)).toEqual(['按下','等待','误按','按下','漏按','等待'])
  expect(outcome({shape:'圆形',response:0,start:0})).toBe('按下')
 })
 it('示例的响应不会跨到下一次提示',()=>{
  demo.forEach(({response,start},i)=>{
   if(response!==null)expect(response).toBeLessThan(windowMs)
   if(i>0)expect(start-demo[i-1].start).toBeGreaterThan(windowMs)
  })
 })
})
