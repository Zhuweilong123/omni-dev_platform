import {describe,expect,it} from 'vitest'
import {letterPages,targetAction} from './targets'

describe('speller targets',()=>{
  it('maps targets 1-10 across the three pages to all 26 letters in order',()=>{
    const letters:string[]=[]
    for(let page=0;page<3;page++)for(let target=1;target<=10;target++){
      const action=targetAction(target,page)
      if(typeof action==='object')letters.push(action.letter)
    }
    expect(letters.join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ')
  })
  it('target 11 is backspace on every page',()=>{
    for(let page=0;page<3;page++)expect(targetAction(11,page)).toBe('delete')
  })
  it('target 12 (next page) and out-of-range targets produce no input',()=>{
    for(let page=0;page<3;page++){
      expect(targetAction(12,page)).toBeUndefined()
      expect(targetAction(0,page)).toBeUndefined()
      expect(targetAction(13,page)).toBeUndefined()
    }
  })
  it('empty slots on the last page produce no input',()=>{
    for(let target=7;target<=10;target++)expect(targetAction(target,2)).toBeUndefined()
  })
  it('an invalid page produces no letter',()=>{
    expect(targetAction(1,3)).toBeUndefined()
    expect(targetAction(1,-1)).toBeUndefined()
  })
  it('has three pages A-J, K-T, U-Z',()=>{
    expect(letterPages).toEqual(['ABCDEFGHIJ','KLMNOPQRST','UVWXYZ'])
  })
})
