import {useEffect,useState,type FormEvent} from 'react'
import './forum.css'

const categories=[{id:'general',name:'交流与提问',icon:'◎',description:'问题、想法与开发心得'},{id:'acquisition',name:'数据与采集',icon:'∿',description:'实验范式、信号质量与数据处理'},{id:'models',name:'算法与模型',icon:'⌘',description:'解码方法、评估与复现'},{id:'hardware',name:'设备与接入',icon:'⊞',description:'设备使用、参数与连接'},{id:'applications',name:'应用实践',icon:'↗',description:'脑控交互与项目分享'}]
type Topic={id:string;title:string;body?:string;excerpt?:string;author:string;category:string;created:string;updated:string;kind:string;replies?:number}
type Reply={id:string;author:string;body:string;created:string}
type Listing={topics:Topic[];total:number;page:number;counts:Record<string,number>;replyCount:number}
const topicUrl=(id:string)=>'#/forum/topic/'+encodeURIComponent(id)
const categoryName=(id:string)=>categories.find(c=>c.id===id)?.name||'交流与提问'
const date=(s:string)=>new Date(s).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
async function api<T>(path:string,options:RequestInit={}):Promise<T>{
 const response=await fetch(new URL('api/forum/'+path,document.baseURI),options)
 if(!response.ok){let message='论坛服务暂时不可用，请稍后重试';try{message=(await response.json()).error||message}catch{}throw Error(message)}
 try{return await response.json()}catch{throw Error('论坛服务尚未启动。请使用 npm run dev 启动完整平台。')}
}
const post=<T,>(path:string,value:unknown)=>api<T>(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)})
function load<T>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}}
function authorName(){const name=load<unknown>('atlas.forum.author','');return typeof name==='string'?name:''}
function Author({name,kind}:{name:string,kind?:string}){return <span className="forumAuthor"><span className="forumAvatar" aria-hidden="true">{name.slice(0,1)}</span>{name}<small>{kind==='guide'?'平台整理':'昵称用户'}</small></span>}
function Notice({message,retry}:{message:string,retry:()=>void}){return <div className="forumNotice" role="alert"><strong>暂时无法加载讨论</strong><p>{message}</p><button onClick={retry}>重新加载</button></div>}

function Composer(){
 const cached=load<Record<string,unknown>>('atlas.forum.draft',{})
 const [title,setTitle]=useState(typeof cached.title==='string'?cached.title:'')
 const [body,setBody]=useState(()=>{
  if(typeof cached.body==='string'&&cached.body)return cached.body
  try{return sessionStorage.getItem('atlas.project.question')||''}catch{return ''}
 })
 const [projectContext]=useState(()=>{try{return sessionStorage.getItem('atlas.project.question')||''}catch{return ''}})
 const [category,setCategory]=useState(categories.some(c=>c.id===cached.category)?String(cached.category):'general')
 const [author,setAuthor]=useState(authorName),[busy,setBusy]=useState(false),[error,setError]=useState(''),[saved,setSaved]=useState(true)
 useEffect(()=>{try{localStorage.setItem('atlas.forum.draft',JSON.stringify({title,body,category}));setSaved(true)}catch{setSaved(false)}},[title,body,category])
 async function submit(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError('');try{
  const result=await post<{id:string}>('topics',{title,body,category,author})
  try{localStorage.removeItem('atlas.forum.draft');localStorage.setItem('atlas.forum.author',JSON.stringify(author.trim()))}catch{}
  location.hash=topicUrl(result.id)
 }catch(e){setError(e instanceof Error?e.message:'发布失败，草稿已保留');setBusy(false)}}
 return <section className="forumEditor"><a href="#/forum">← 返回讨论</a><small className="forumEyebrow">SHARE WHAT YOU LEARN</small><h1>把经验分享给同行</h1><p>提出一个具体问题，或记录一次值得复现的实践。</p>{projectContext&&<details><summary>来自项目的提问信息</summary><pre style={{whiteSpace:'pre-wrap'}}>{projectContext}</pre><button type="button" onClick={()=>setBody(value=>value.includes(projectContext)?value:value+'\n\n'+projectContext)}>加入正文</button></details>}<form onSubmit={submit}>
 <div className="forumFormRow"><label>你的昵称<input required maxLength={30} value={author} onChange={e=>setAuthor(e.target.value)} placeholder="用于展示在帖子和回复中" autoComplete="nickname"/></label><label>讨论分类<select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
 <label>主题标题<input required minLength={4} maxLength={100} value={title} onChange={e=>setTitle(e.target.value)} placeholder="例如：如何核对采集事件与脑电时间戳？"/></label><label>正文<textarea required minLength={10} maxLength={10000} rows={12} value={body} onChange={e=>setBody(e.target.value)} placeholder={'可以从这里开始：\n• 想解决的问题或分享的经验\n• 设备、数据、软件版本与实验条件\n• 复现步骤、预期结果和实际结果\n• 结论、参考资料或希望讨论的方向'}/></label>
 <div className="forumEditorMeta"><span>{saved?'草稿自动保存在当前浏览器':'当前浏览器无法保存草稿，请先复制正文备份'}</span><span>{body.length} / 10,000</span></div><p className="forumFine">以昵称参与，发布后访问同一论坛服务的用户可见。请勿贴出密钥或参与者个人信息。</p>{error&&<p role="alert" className="forumError">{error}</p>}<div className="forumEditorActions"><button className="forumPrimary" disabled={busy}>{busy?'正在发布…':'发布主题 ↗'}</button><a href="#/forum">返回，保留草稿</a></div></form></section>
}

function TopicDetail({id}:{id:string}){
 const [data,setData]=useState<{topic:Topic;replies:Reply[]}|null>(null),[error,setError]=useState(''),[version,setVersion]=useState(0)
 const [body,setBody]=useState(''),[author,setAuthor]=useState(authorName),[busy,setBusy]=useState(false),[replyError,setReplyError]=useState(''),[sent,setSent]=useState(false)
 useEffect(()=>{const controller=new AbortController();setError('');api<{topic:Topic;replies:Reply[]}>('topics/'+encodeURIComponent(id),{signal:controller.signal}).then(setData).catch(e=>{if(!controller.signal.aborted)setError(e.message)});return ()=>controller.abort()},[id,version])
 async function reply(e:FormEvent){e.preventDefault();if(busy)return;setBusy(true);setReplyError('');setSent(false);try{
  await post('topics/'+encodeURIComponent(id)+'/replies',{author,body});setBody('');setSent(true);setVersion(v=>v+1)
  try{localStorage.setItem('atlas.forum.author',JSON.stringify(author.trim()))}catch{}
 }catch(e){setReplyError(e instanceof Error?e.message:'回复未保存，请重试')}finally{setBusy(false)}}
 if(error)return <><a href="#/forum">← 返回讨论</a><Notice message={error} retry={()=>setVersion(v=>v+1)}/></>
 if(!data)return <p role="status">正在加载主题…</p>
 const {topic,replies}=data
 return <div className="forumDetail"><a className="forumBack" href="#/forum">← 返回全部讨论</a><article className="forumArticle"><div className="forumTopicMeta"><span className="forumTag">{categoryName(topic.category)}</span>{topic.kind==='guide'&&<span>知识库 · 平台整理</span>}</div><h1>{topic.title}</h1><div className="forumByline"><Author name={topic.author} kind={topic.kind}/><time dateTime={topic.created}>{date(topic.created)}</time></div><div className="forumProse">{topic.body}</div></article>
 <section className="forumReplies" aria-labelledby="forum-replies"><h2 id="forum-replies">讨论与回复 <span>{replies.length}</span></h2>{replies.length===0?<p className="forumEmptyReply">还没有回复。分享你的思路，成为讨论的开始。</p>:replies.map((r,i)=><article key={r.id}><div className="forumByline"><Author name={r.author}/><span>#{i+1} · <time dateTime={r.created}>{date(r.created)}</time></span></div><div className="forumProse">{r.body}</div></article>)}</section>
 <form className="forumReplyForm" onSubmit={reply}><h2>加入讨论</h2><label>你的昵称<input required maxLength={30} value={author} onChange={e=>setAuthor(e.target.value)} autoComplete="nickname" placeholder="输入昵称"/></label><label>回复内容<textarea required maxLength={10000} rows={5} value={body} onChange={e=>{setBody(e.target.value);setSent(false)}} placeholder="补充经验、提出建议，或分享复现结果…"/></label><p className="forumFine">昵称用户未经过身份认证。回复请围绕主题，尊重不同经验。</p>{replyError&&<p role="alert" className="forumError">{replyError}</p>}{sent&&<p role="status" className="forumSuccess">回复已保存。</p>}<button disabled={busy} className="forumPrimary">{busy?'正在提交…':'发表回复 →'}</button></form></div>
}

function TopicList(){
 const [category,setCategory]=useState(''),[query,setQuery]=useState(''),[search,setSearch]=useState(''),[sort,setSort]=useState('active'),[page,setPage]=useState(1),[version,setVersion]=useState(0)
 const [data,setData]=useState<Listing|null>(null),[error,setError]=useState(''),[loading,setLoading]=useState(true)
 useEffect(()=>{const timer=setTimeout(()=>{setSearch(query.trim());setPage(1)},250);return ()=>clearTimeout(timer)},[query])
 useEffect(()=>{const controller=new AbortController();setLoading(true);setError('');api<Listing>('topics?'+new URLSearchParams({category,q:search,sort,page:String(page)}),{signal:controller.signal}).then(value=>{setData(value);setLoading(false)}).catch(e=>{if(!controller.signal.aborted){setError(e.message);setLoading(false)}});return ()=>controller.abort()},[category,search,sort,page,version])
 return <><section className="forumHero"><div><small className="forumEyebrow">BRAIN · CODE · COMMUNITY</small><h1>让经验流动，<br/>让想法连接。</h1><p>从第一段脑电，到一个可运行的应用。<br/>在这里分享实践、交流问题，与开发者一起探索。</p><a className="forumPrimary" href="#/forum/new">＋ 发起讨论</a></div><div className="forumHeroArt" aria-hidden="true"><svg viewBox="0 0 320 230"><path d="M20 128H65L82 95L100 159L121 65L143 184L162 102L179 128H300" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="160" cy="120" r="86"/><circle cx="160" cy="120" r="58"/><path d="M66 55L250 174M67 181L253 63"/>{[[66,55],[250,174],[67,181],[253,63],[121,65],[143,184]].map(([x,y])=><circle key={x} className="forumArtNode" cx={x} cy={y} r="5"/>)}</svg><span>CONNECT THROUGH KNOWLEDGE</span></div></section>
 <div className="forumColumns"><aside className="forumSidebar"><h2>讨论板块</h2><button className={!category?'active':''} aria-pressed={!category} onClick={()=>{setCategory('');setPage(1)}}><span>▦ 全部讨论</span><small>{data?Object.values(data.counts).reduce((a,b)=>a+b,0):'—'}</small></button>{categories.map(c=><button key={c.id} className={category===c.id?'active':''} aria-pressed={category===c.id} onClick={()=>{setCategory(c.id);setPage(1)}}><span>{c.icon} {c.name}</span><small>{data?(data.counts[c.id]??0):'—'}</small></button>)}<div className="forumSidebarNote"><span>从问题到实践</span><p>说清背景，贴出步骤。<br/>一次复现，也是一份贡献。</p></div></aside>
 <section className="forumFeed" aria-label="主题列表"><div className="forumFeedHead"><div><h2>{category?categoryName(category):'全部讨论'}</h2><p>{category?categories.find(c=>c.id===category)?.description:'实践笔记、技术问答与可复现的经验'}</p></div><button className="forumRefresh" onClick={()=>setVersion(v=>v+1)} disabled={loading}>刷新</button></div><div className="forumTools"><label className="forumSearch"><span className="forumSrOnly">搜索主题标题或正文</span><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="搜索主题、设备、算法…"/></label><label><span className="forumSrOnly">主题排序</span><select value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="active">最近活跃</option><option value="newest">最新发布</option><option value="unanswered">等待回复</option></select></label></div>
 {error?<Notice message={error} retry={()=>setVersion(v=>v+1)}/>:loading?<div className="forumLoading" role="status">正在加载讨论…</div>:data?.topics.length?<><div className="forumTopicList">{data.topics.map(t=><article key={t.id} data-category={t.category}><div className="forumTopicMeta"><span className="forumTag">{categoryName(t.category)}</span>{t.kind==='guide'&&<span className="forumGuideBadge">平台知识库</span>}</div><h3><a href={topicUrl(t.id)}>{t.title}</a></h3><p>{t.excerpt}</p><div className="forumRowBottom"><Author name={t.author} kind={t.kind}/><span><time dateTime={t.updated}>{date(t.updated)}</time><span className="forumReplyCount">{t.replies} 回复</span></span></div></article>)}</div><div className="forumPagination"><span>共 {data.total} 个主题 · 第 {page} 页</span><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>上一页</button><button disabled={page*20>=data.total} onClick={()=>setPage(p=>p+1)}>下一页</button></div></>:<div className="forumEmpty"><span>◎</span><h3>{search?'没有找到相关主题':'这个板块，等待你的第一篇分享'}</h3><p>{search?'尝试更短的关键词，或切换讨论板块。':'分享一个问题、一段实践，开启新的讨论。'}</p>{search?<button onClick={()=>{setQuery('');setCategory('');setSort('active');setPage(1)}}>清除筛选</button>:<a href="#/forum/new">发起讨论 →</a>}</div>}
 </section><aside className="forumResources"><section><small className="forumEyebrow">START EXPLORING</small><h2>学习资源</h2><a href="#/guide/brain"><span>01</span><div>探索大脑<small>从功能地图认识脑区</small></div>↗</a><a href="#/guide/start"><span>02</span><div>新手实验<small>观察波形，验证频谱</small></div>↗</a><a href="#/guide/devices"><span>03</span><div>脑电设备<small>全域智能硬件与采集准备</small></div>↗</a><a href="#/guide/paradigms"><span>04</span><div>采集范式<small>从研究问题到任务设计</small></div>↗</a></section><section className="forumWelcome"><h2>好的分享，从具体开始</h2><p>说明环境与版本<br/>给出可复现的步骤<br/>区分观察与结论<br/>引用原始资料</p><a href={topicUrl('welcome')}>阅读社区说明 →</a></section><p className="forumFine">以昵称参与 · 内容保存到论坛服务<br/>平台知识库与用户讨论分别标注</p></aside></div></>
}

export function ForumPage({view,id}:{view?:string,id?:string}){
 return <main className="forumPage"><div className="forumContainer"><div className="forumBreadcrumb"><a href="#/atlas">← 脑区图谱</a><a href="#/forum">开发者论坛</a></div>{view==='new'?<Composer/>:view==='topic'&&id?<TopicDetail key={id} id={id}/>:<TopicList/>}</div></main>
}

