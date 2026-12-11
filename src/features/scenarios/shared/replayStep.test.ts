import {describe,expect,it} from 'vitest'
import {replayStep} from './replayStep'

describe('maze replay',()=>{
  it('maps classes 1-4 to down, right, left, up',()=>{
    expect(replayStep('maze',1,0)).toEqual({action:'down',label:'下',page:0})
    expect(replayStep('maze',2,0)).toEqual({action:'right',label:'右',page:0})
    expect(replayStep('maze',3,0)).toEqual({action:'left',label:'左',page:0})
    expect(replayStep('maze',4,0)).toEqual({action:'up',label:'上',page:0})
  })
  it('gives no action for classes outside 1-4',()=>{
    for(const predicted of [0,5,-1])expect(replayStep('maze',predicted,0).action).toBeUndefined()
    expect(replayStep('maze',9,0).label).toBe('空位（不输入）')
  })
})

describe('speller replay',()=>{
  it('types the letter for the current page',()=>{
    expect(replayStep('speller',1,0)).toEqual({action:{letter:'A'},label:'A',page:0})
    expect(replayStep('speller',3,1)).toEqual({action:{letter:'M'},label:'M',page:1})
    expect(replayStep('speller',6,2)).toEqual({action:{letter:'Z'},label:'Z',page:2})
  })
  it('target 11 is backspace without changing the page',()=>{
    expect(replayStep('speller',11,1)).toEqual({action:'delete',label:'退格',page:1})
  })
  it('target 12 cycles A-J → K-T → U-Z → A-J without typing',()=>{
    let page=0
    const visited:number[]=[]
    for(let i=0;i<4;i++){
      const step=replayStep('speller',12,page)
      expect(step.action).toBeUndefined()
      expect(step.label).toBe('切换到第 '+(step.page+1)+' 页')
      page=step.page
      visited.push(page)
    }
    expect(visited).toEqual([1,2,0,1])
  })
  it('empty slots on the last page do not type',()=>{
    expect(replayStep('speller',8,2)).toEqual({label:'空位（不输入）',page:2})
  })
})
