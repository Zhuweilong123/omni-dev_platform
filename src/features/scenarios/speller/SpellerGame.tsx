import {GamePanel} from '../shared/GamePanel'
import type {GameAction} from '../controls/control'
import {directionOffset} from '../controls/direction'
import './speller.css'

// Decorative response to cursor movement and input, independent of EEG playback.
const threads=Array.from({length:20},(_,i)=>{
  const y=(i-9.5)*3
  return 'M0 50 C130 '+(40-y)+' 195 '+(110+y)+' 313 50 S472 '+(16-y)+' 536 50 S685 '+(115+y)+' 800 50'
})
const rows=['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']
const words=['ATLAS','NEURAL','INTERFACE']
function begin(level:number){
  return {level,row:1,col:0,word:'',mistakes:0,hint:'',won:false}
}
const initial=begin(0)
function advance(state:typeof initial,action:GameAction){
  const direction=directionOffset(action)
  if(direction){
    const row=Math.max(0,Math.min(rows.length-1,state.row+direction[1]))
    const col=Math.max(0,Math.min(rows[row].length-1,state.col+direction[0]))
    return {...state,row,col}
  }
  if(action==='delete'){
    const word=state.word.slice(0,-1)
    return {...state,word,hint:words[state.level].startsWith(word)?'':'按退格修正输入'}
  }
  const letter=action==='confirm'?rows[state.row][state.col]:typeof action==='object'?action.letter.toUpperCase():''
  if(!/^[A-Z]$/.test(letter))return state
  const target=words[state.level]
  if(state.word.length>=target.length)return {...state,hint:'按退格修正输入'}
  const row=rows.findIndex(keys=>keys.includes(letter))
  const word=state.word+letter
  return {...state,row,col:rows[row].indexOf(letter),word,won:word===target,
    mistakes:state.mistakes+Number(target[state.word.length]!==letter),hint:target.startsWith(word)?'':'按退格修正输入'}
}
export function SpellerGame(){
  return <GamePanel model="speller" launch={{title:'虚拟键盘',keys:['方向键选字 · 回车确认','点按或直接输入字母']}} initial={initial} advance={advance} next={s=>begin(s.level+1)} canContinue={s=>s.level<words.length-1}>
    {(s,send)=><section className="typingStage" data-error={!!s.hint}>
      <div className="gameReadout"><span>练习 <b>{s.level+1} / {words.length}</b></span><span>错键 <b>{s.mistakes}</b></span></div>
      <div className="wordTarget" aria-label={'目标 '+words[s.level]}>{[...words[s.level]].map((c,i)=>
        <span key={i} className={i===s.word.length?'next':s.word[i]===undefined?'':s.word[i]===c?'correct':'incorrect'}>{c}</span>)}</div>
      <svg className="keyWave" viewBox="0 0 800 100" preserveAspectRatio="none" aria-hidden="true">
        {threads.map((path,i)=><path key={i} d={path}/>)}
        <path className="keyImpulse" key={s.word+s.row+s.col} d={threads[9]}/>
      </svg>
      <div className="keyDeck">{rows.map((keys,row)=><div key={keys} className="keyRow">{[...keys].map((key,col)=>
        <button key={key} type="button" disabled={!send} aria-pressed={s.row===row&&s.col===col}
          data-target={key===words[s.level][s.word.length]} onClick={()=>send?.({letter:key})}>{key}</button>)}</div>)}</div>
      <div className="keyOutput">
        <output className="typedWord">{s.word||'等待输入'}</output>
        <button type="button" disabled={!send||!s.word} onClick={()=>send?.('delete')}>⌫ 退格</button>
      </div>
    </section>}
  </GamePanel>
}
