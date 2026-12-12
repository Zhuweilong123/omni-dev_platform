import {useState} from 'react'
import replay from '../models/mi-replay.json'

const trials=replay.find(row=>row.id==='bciciv2b')!.trials
const key='atlas.challenge.ball.001'
function earned(){try{return sessionStorage.getItem(key)==='100'}catch{return false}}
export function ChallengeCard({demo}:{demo:boolean}){
 return <a className="ballCard" href={demo?'#/forum/demo/ball':'#/forum/challenge'}>
  <span>本周挑战 · 001</span><strong>用脑电预测控制小球</strong>
  <small>{earned()?'已完成 · 100 体验分':'入门 · 100 体验分'}　→</small></a>
}
export function BallChallenge({demo}:{demo:boolean}){
 const [threshold,setThreshold]=useState(65)
 const [count,setCount]=useState(0)
 const [won,setWon]=useState(earned)
 const moves=trials.slice(0,count).filter(t=>t.probability*100>=threshold)
 const good=moves.filter(t=>t.predicted===t.actual).length
 const position=moves.reduce((sum,t)=>sum+(t.predicted==='left'?-1:1),0)
 const done=count===trials.length
 const success=done&&good>=2&&good===moves.length
 function next(){
  const active=trials.slice(0,count+1).filter(t=>t.probability*100>=threshold)
  if(count+1===trials.length&&active.length>=2&&active.every(t=>t.predicted===t.actual)){
   setWon(true)
   try{sessionStorage.setItem(key,'100')}catch{}
  }
  setCount(count+1)
 }
 return <div className="forumDetail"><a href={demo?'#/forum/demo':'#/forum'}>← 返回讨论</a>
 <article className="forumArticle ballGame"><small>本周开发者挑战 · 001</small><h1>用脑电预测控制小球</h1>
 <p>回放新手项目的 4 次运动想象预测。左手向左移，右手向右移。低于门槛时小球停留。调节门槛，让小球至少正确移动两次，且没有误移。</p>
 <div className="ballTrack"><i style={{left:(50+position*10)+'%'}}/></div>
 <label>置信度门槛　{threshold}%<input type="range" min="50" max="100" value={threshold} onChange={e=>{setThreshold(Number(e.target.value));setCount(0)}}/></label>
 <div aria-live="polite">回放 {count} / {trials.length}　正确 {good}　误移 {moves.length-good}　停留 {count-moves.length}
 {trials.slice(0,count).map(t=><p key={t.trialId}>试次 {t.trialId} · 真值{t.actual==='left'?'左':'右'} · 预测{t.predicted==='left'?'左':'右'} {(100*t.probability).toFixed(1)}% · {100*t.probability<threshold?'停留':t.actual===t.predicted?'正确':'误移'}</p>)}
 {done&&<strong>{success?'挑战成功！':moves.length>good?'试试提高门槛，过滤置信度较低的错误动作。':'试试降低门槛，保留更多正确动作。'}</strong>}</div>
 <button className="forumPrimary" onClick={()=>done?setCount(0):next()}>{done?'重新挑战':count?'下一次预测 →':'开始回放 →'}</button>
 <p>{won?'已获得 100 体验分':'通关可得 100 体验分'} · 仅本标签页有效，不计入开发者贡献榜。调整门槛会重置回放。</p>
 <a href="#/guide/brain/project">打开新手项目，复现这四次预测 ↗</a></article></div>
}
