import {GamePanel} from '../shared/GamePanel'
import type {GameAction} from '../controls/control'
import {directionOffset} from '../controls/direction'
import './speller.css'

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
  if(action==='delete')return {...state,word:state.word.slice(0,-1),hint:''}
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
  return <GamePanel model="speller" launch={{title:'虚拟键盘',hint:'依次拼出 ATLAS、NEURAL、INTERFACE，并修正错键。',keys:['方向键选字 · 回车确认','退格删除 · 或直接按字母键']}} initial={initial} advance={advance} next={s=>begin(s.level+1)} canContinue={s=>s.level<words.length-1}>
    {s=><section className="typingStage">
      <div className="gameReadout"><span>练习 <b>{s.level+1} / {words.length}</b></span><span>错键 <b>{s.mistakes}</b></span></div>
      <div className="wordTarget" aria-label={'目标 '+words[s.level]}>{[...words[s.level]].map((c,i)=>
        <span key={i} className={i===s.word.length?'next':s.word[i]===undefined?'':s.word[i]===c?'correct':'incorrect'}>{c}</span>)}</div>
      <output className="typedWord">{s.word||'等待输入'}</output>
      <div className="keyDeck">{rows.map((keys,row)=><div key={keys} className="keyRow">{[...keys].map((key,col)=>
        <span key={key} className={s.row===row&&s.col===col?'current':''}>{key}</span>)}</div>)}</div>
    </section>}
  </GamePanel>
}
