import {examples} from './demo'
import {useEffect,useState} from 'react'
import './community.css'

const boards={day:'今日',week:'本周',classic:'精华',help:'求助'}
type Period=keyof typeof boards
type Entry={id:string;title:string;excerpt:string;score:number;trend:number[]}
type Rankings=Record<Period,Entry[]>&{sampleDay?:Entry[];contributors:{author:string;points:number}[]}
type Activity={counts:Record<string,number>;mine:string[];owner:boolean;accepted:string|null}

function makeVisitor(){
 const bytes=crypto.getRandomValues(new Uint8Array(16))
 return Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
}
export const visitor=(()=>{
 try{
  const key='atlas.forum.visitor'
  const saved=localStorage.getItem(key)
  if(saved&&/^[a-f0-9]{32}$/.test(saved))return saved
  const id=makeVisitor()
  localStorage.setItem(key,id)
  return id
 }catch{return makeVisitor()}
})()

export function CommunityRankings({refresh,demo}:{refresh:number;demo:boolean}){
 const [period,setPeriod]=useState<Period>('day')
 const [showSamples,setShowSamples]=useState(true)
 const [data,setData]=useState<Rankings|null>(null)
 const [showUsers,setShowUsers]=useState(false)
 const [failed,setFailed]=useState(false)
 const [retry,setRetry]=useState(0)
 useEffect(()=>{
  if(demo){setData(examples().rankings);return}
  const controller=new AbortController()
  setFailed(false)
  fetch('./api/forum/rankings',{signal:controller.signal}).then(response=>{
   if(!response.ok)throw Error()
   return response.json()
  }).then(setData).catch(()=>{if(!controller.signal.aborted)setFailed(true)})
  return ()=>controller.abort()
 },[refresh,retry,demo])
 const hasSamples=!demo&&period==='day'&&!!data?.sampleDay?.length
 const sampleDay=hasSamples&&showSamples
 const entries=(sampleDay?data?.sampleDay:data?.[period])||[]
 return <div className="communityBoards">
  <div className="rankHeading"><h2>{demo?'示例热榜':'社区热榜'}</h2><span>热度</span></div>
  <div className="rankPeriods">{(Object.keys(boards) as Period[]).map(key=><button key={key} aria-pressed={period===key} onClick={()=>setPeriod(key)}>{boards[key]}</button>)}</div>
  {hasSamples&&<div className="rankSource">
   <span>{sampleDay?'示例 · 模拟热度':'近 24 小时 · 真实互动'}</span>
   <button onClick={()=>setShowSamples(!showSamples)}>{sampleDay?'查看真实榜':'查看示例榜'}</button>
  </div>}
  {failed?<button onClick={()=>setRetry(n=>n+1)}>重新加载榜单</button>:!data?<p>加载中…</p>:<>
   <ol className="rankList">{entries.map((entry,i)=>{
    const peak=Math.max(1,...entry.trend)
    return <li key={entry.id}><a href={(demo?'#/forum/demo/':'#/forum/topic/')+encodeURIComponent(entry.id)}>
     <b>{i+1}</b><div>{entry.title}<p>{entry.excerpt}</p></div>
     <span>{entry.trend.some(Boolean)&&<svg viewBox="0 0 48 20" aria-label="分时活动趋势"><polyline points={entry.trend.map((v,j)=>j*8+','+(18-16*v/peak)).join(' ')}/></svg>}{entry.score}</span>
    </a></li>
   })}</ol>
   {!entries.length&&<div className="rankEmpty">{period==='help'?<>暂无待解决的求助。<a href="#/forum/new/help">发起积分求助 ↗</a></>:<>这段时间还没有新动态。<button onClick={()=>setPeriod('classic')}>查看长期精华 →</button></>}</div>}
   <details><summary>热度怎么算？</summary>{demo?'示例趋势、热度与贡献分为模拟值。正式论坛的规则如下。':sampleDay?'当前展示示例帖子和模拟热度。真实榜单的规则如下。':''}今日和本周分别统计近 24 小时和 7 天，越新的活动权重越高。发帖 2 分、浏览 1 分、点赞 3 分、收藏 4 分、回复 5 分。精华按累计热度排序，求助显示未采纳的积分问题。折线按时间分为七段，累计榜展示近七天活动。</details>
   <div className="contributorBoard"><h2>开发者贡献榜</h2>
    <button className="toggleContributors" aria-expanded={showUsers} onClick={()=>setShowUsers(!showUsers)}>开发者贡献榜 {showUsers?'−':'＋'}</button>
    <div className="userScores">
    {data.contributors.map((user,i)=><div key={user.author}><b>{i+1}</b><span>{user.author}</span><strong>{user.points} 分</strong></div>)}
    {!data.contributors.length&&<p>分享一篇实践或回答问题，获得首笔积分。</p>}
    <small>按昵称累计 · 发帖 +2，回复 +1，获采纳 +10。同名合并统计。</small></div>
   </div>
  </>}
 </div>
}

export function useActivity(id:string){
 const [state,setState]=useState<Activity|null>(null)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 async function act(action:string,reply?:string){
  setBusy(true);setError('')
  try{
   const response=await fetch('./api/forum/topics/'+encodeURIComponent(id)+'/activity',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({visitor,action,reply,enabled:!state?.mine.includes(action)})
   })
   const next=await response.json()
   if(!response.ok)throw Error(next.error)
   setState(next)
  }catch(e){setError(e instanceof Error?e.message:'互动暂时不可用')}
  finally{setBusy(false)}
 }
 useEffect(()=>{if(!id.startsWith('example-'))void act('view')},[id])
 const controls=<div className="topicActivity">
  {state&&<><span>{state.counts.view||0} 浏览</span>
   {(['like','save'] as const).map(key=><button key={key} disabled={busy} aria-pressed={state.mine.includes(key)} onClick={()=>act(key)}>{state.mine.includes(key)?'已':''}{key==='like'?'点赞':'收藏'} · {state.counts[key]||0}</button>)}</>}
  {error&&<span role="alert">{error}<button onClick={()=>act('view')}>刷新</button></span>}
 </div>
 return {state,controls,busy,accept:(reply:string)=>act('accept',reply)}
}
