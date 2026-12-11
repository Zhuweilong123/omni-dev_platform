import {afterEach,describe,expect,it,vi} from 'vitest'
import {connectGame,dispatchGameAction,keyboardAction} from './control'
import {directionOffset} from './direction'

describe('keyboardAction',()=>{
  it('maps arrow keys, Enter and Backspace',()=>{
    expect(keyboardAction('ArrowUp')).toBe('up')
    expect(keyboardAction('ArrowDown')).toBe('down')
    expect(keyboardAction('ArrowLeft')).toBe('left')
    expect(keyboardAction('ArrowRight')).toBe('right')
    expect(keyboardAction('Enter')).toBe('confirm')
    expect(keyboardAction('Backspace')).toBe('delete')
  })
  it('maps single letters to upper-case letter actions',()=>{
    expect(keyboardAction('a')).toEqual({letter:'A'})
    expect(keyboardAction('Z')).toEqual({letter:'Z'})
  })
  it('ignores other keys',()=>{
    for(const key of ['Shift','F1','1',' ','Escape','ab'])expect(keyboardAction(key)).toBeUndefined()
  })
})

describe('game dispatch',()=>{
  let disconnect:(()=>void)|undefined
  afterEach(()=>{disconnect?.();disconnect=undefined})

  it('returns undefined when no game is connected',()=>{
    expect(dispatchGameAction('up')).toBeUndefined()
  })
  it('delivers actions with their source and defaults the source to bci',()=>{
    const receiver=vi.fn(()=>true)
    disconnect=connectGame(receiver)
    expect(dispatchGameAction('left')).toBe(true)
    dispatchGameAction('up','keyboard')
    expect(receiver).toHaveBeenNthCalledWith(1,'left','bci')
    expect(receiver).toHaveBeenNthCalledWith(2,'up','keyboard')
  })
  it('a newer connection replaces the older one, and the old disconnect does not remove it',()=>{
    const first=vi.fn(),second=vi.fn()
    const offFirst=connectGame(first)
    disconnect=connectGame(second)
    offFirst()
    dispatchGameAction('down','replay')
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledWith('down','replay')
  })
  it('stops delivering after disconnect',()=>{
    const receiver=vi.fn()
    connectGame(receiver)()
    dispatchGameAction('up')
    expect(receiver).not.toHaveBeenCalled()
  })
})

describe('directionOffset',()=>{
  it('returns grid offsets for the four directions',()=>{
    expect(directionOffset('up')).toEqual([0,-1])
    expect(directionOffset('down')).toEqual([0,1])
    expect(directionOffset('left')).toEqual([-1,0])
    expect(directionOffset('right')).toEqual([1,0])
  })
  it('returns undefined for non-direction actions, including inherited object keys',()=>{
    expect(directionOffset('confirm')).toBeUndefined()
    expect(directionOffset('delete')).toBeUndefined()
    expect(directionOffset({letter:'A'})).toBeUndefined()
    expect(directionOffset('toString' as never)).toBeUndefined()
  })
})
