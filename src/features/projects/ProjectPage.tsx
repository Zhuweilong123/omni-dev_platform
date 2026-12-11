import {useEffect,useRef,useState} from 'react'
import replay from '../models/mi-replay.json'
import {evaluate,parsePredictions,type Prediction} from './predictions'
import './projects.css'

const labels={left_hand:'左手',right_hand:'右手'}
const stages=['认识数据','本地运行','检验结果','驱动小车','交付项目']
const reference:Prediction[]=replay.find(item=>item.id==='bciciv2b')!.trials.map(row=>({trial:row.trialId,actual:row.actualClass as Prediction['actual'],predicted:row.predictedClass as Prediction['predicted'],confidence:row.probability}))
type Sample={sampleRate:number;displayStride:number;shape:number[];trials:{id:number;label:number;channels:number[][]}[]}
const kit='./projects/mi/mi-starter.zip'
const command='python -m venv .venv\n.venv\\Scripts\\python.exe -m pip install -r requirements.txt\n.venv\\Scripts\\python.exe -X utf8 replay.py --dataset bciciv2b'
const unixCommand='python3 -m venv .venv\n.venv/bin/python -m pip install -r requirements.txt\n.venv/bin/python -X utf8 replay.py --dataset bciciv2b'

function download(name:string,content:string){
 const url=URL.createObjectURL(new Blob([content],{type:'application/json;charset=utf-8'}))
 const a=document.createElement('a');a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}

export function ProjectPage({active=true}:{active?:boolean}){
 const [step,setStep]=useState(0),[sample,setSample]=useState<Sample|null>(null),[sampleError,setSampleError]=useState(''),[retry,setRetry]=useState(0)
 const [trial,setTrial]=useState(0),[channel,setChannel]=useState(0),[rows,setRows]=useState<Prediction[]>(reference)
 const [source,setSource]=useState('内置参考结果'),[imported,setImported]=useState(false),[error,setError]=useState(''),[copied,setCopied]=useState(false),[os,setOs]=useState('windows')
 const [playing,setPlaying]=useState(false),[cursor,setCursor]=useState(-1),[speed,setSpeed]=useState(900),[filter,setFilter]=useState('all')
 const [checks,setChecks]=useState([false,false,false]),[notice,setNotice]=useState('')
 const fileRequest=useRef(0)
 useEffect(()=>{if(!active)setPlaying(false)},[active])
 useEffect(()=>{
  const controller=new AbortController();setSampleError('')
  fetch('./projects/mi/sample.json',{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(setSample).catch(()=>{if(!controller.signal.aborted)setSampleError('样例加载失败，请重试。')})
  return ()=>controller.abort()
 },[retry])
 useEffect(()=>{
  if(!playing)return
  const timer=setTimeout(()=>{
   if(cursor+1>=rows.length)setPlaying(false)
   else setCursor(cursor+1)
  },speed)
  return ()=>clearTimeout(timer)
 },[playing,cursor,rows,speed])
 useEffect(()=>()=>{fileRequest.current++},[])
 const report=evaluate(rows)
 const current=cursor>=0?rows[cursor]:null
 const shown=filter==='errors'?rows.filter(row=>row.actual!==row.predicted):rows
 const matched=rows.length===reference.length&&reference.every(expected=>rows.some(row=>row.trial===expected.trial&&row.actual===expected.actual&&row.predicted===expected.predicted))
 async function importFile(file:File){
  const request=++fileRequest.current
  setError('')
  if(file.size>2_000_000){setError('文件过大，请导入 2 MB 以内的预测 CSV。');return}
  try{
   const parsed=parsePredictions(await file.text())
   if(request!==fileRequest.current)return
   setPlaying(false);setCursor(-1);setRows(parsed);setSource(file.name);setImported(true);setNotice('已读取本地结果，评估和小车将使用这份预测。')
  }catch(e){if(request===fileRequest.current)setError(e instanceof Error?e.message:'无法读取文件。')}
 }
 function exportReport(){
  download('mi-project-report.json',JSON.stringify({schemaVersion:1,project:'mi-bciciv2b',edition:'integrated',created:new Date().toISOString(),source,sourceType:imported?'user_import':'bundled_reference',dataset:'bciciv2b',subject:'S01',evaluation:report,referencePredictionsMatch:matched,manualChecks:checks,playback:{trialsShown:cursor+1,total:rows.length},predictions:rows,limitations:['离线 S01 被试内模型','参考包仅包含 4 个测试试次，准确率不代表完整基准','导入结果不能证明文件在本机重新推理生成','模型概率未经校准']},null,2))
  setNotice('项目报告已导出。')
 }
 async function copyCommands(){
  try{await navigator.clipboard.writeText(os==='windows'?command:unixCommand);setCopied(true)}catch{setNotice('请在代码框中选择并复制命令。')}
 }
 function discuss(){
  const body=`项目：运动想象 IV-2b / S01\n学习路径：新手模式 / 第一个项目\n当前步骤：${stages[step]}\n结果来源：${source}\n试次数：${rows.length}\n片段准确率：${(report.accuracy*100).toFixed(1)}%\n\n运行环境：\n复现步骤：\n预期结果：\n实际结果与日志：`
  try{sessionStorage.setItem('atlas.project.question',body)}catch{}
  location.hash='#/forum/new'
 }
 const dataView=<section className="projectPanel"><div className="projectPanelTitle"><h2>真实信号，从这里开始</h2><span>BCI IV-2b · S01</span></div>
  <p>公开研究数据中的 4 个测试试次。每个试次含 3 个通道、1375 个采样点，采样率 250 Hz。</p>
  {sample?<><div className="projectControls"><label>试次<select value={trial} onChange={e=>setTrial(Number(e.target.value))}>{sample.trials.map((item,i)=><option key={item.id} value={i}>Trial {item.id} · {item.label===1?'左手':'右手'}</option>)}</select></label><label>通道<select value={channel} onChange={e=>setChannel(Number(e.target.value))}>{[0,1,2].map(i=><option key={i} value={i}>通道 {i+1}</option>)}</select></label></div>
  <Signal values={sample.trials[trial].channels[channel]}/><small>归一化显示 · 每 5 点取 1 点预览 · 原始数据保留在复现包 NPZ 中</small></>:<p role="status">{sampleError||'正在加载真实信号…'}{sampleError&&<button onClick={()=>setRetry(x=>x+1)}>重试</button>}</p>}
  <div className="projectPipeline"><span>8–30 Hz 滤波</span><b>→</b><span>CSP 特征</span><b>→</b><span>LDA 分类</span></div>
  <details><summary>输入约定与数据边界</summary><p>X 为 trial × channel × time 的 float32 数组，y 为类别，trial_ids 保留原始试次编号。模型在本地脚本内完成带通滤波、边缘裁切和特征提取。</p><p>本包固定选择 S01 测试集中每类最先出现的两个试次。它用于检查推理链路；换被试、换通道或换单位时，需要重新验证模型适配。</p><p>原始许可与来源见包内 DATA_NOTICE.md、provenance.json。通道顺序沿用包内训练输入，页面用序号显示。</p></details>
 </section>
 const runView=<section className="projectPanel"><div className="projectPanelTitle"><h2>在你的电脑上运行</h2><a className="projectPrimary" href={kit} download>下载复现包 ↓</a></div><p>解压后进入 mi_lightweight_replay 文件夹，在该目录打开终端。包内包含模型、真实测试片段、依赖版本、来源与校验清单。</p>
  <div className="projectControls"><label>系统<select value={os} onChange={e=>{setOs(e.target.value);setCopied(false)}}><option value="windows">Windows</option><option value="unix">macOS / Linux</option></select></label><button onClick={copyCommands}>{copied?'已复制':'复制命令'}</button></div>
  <pre><code>{os==='windows'?command:unixCommand}</code></pre>
  <p>脚本重新计算每个试次的预测。完成后，把 outputs/replay_predictions.csv 拖入下方结果区。</p>
  <div className="projectExpected"><strong>参考输出 2 / 4 正确</strong><span>Trial 1、2、6、11 · 左右手二分类 · 片段准确率 50%</span></div>
  <details><summary>依赖、命令失败与环境检查</summary><p>本项目已用 Windows / Python 3.14 和包内依赖版本验证。先安装 Python，并确保终端可以运行 python（macOS / Linux 为 python3）。requirements.txt 固定 NumPy、SciPy、scikit-learn 版本。安装依赖需要网络。</p><p>找不到 replay.py → 检查当前目录。找不到包 → 用上面同一个虚拟环境 Python 安装并运行。哈希不一致 → 重新解压复现包。版本不一致 → 检查虚拟环境与 requirements.txt，避免直接使用系统环境加载模型。</p><p>只加载你信任的模型文件。包内脚本会在加载前校验所附模型与数据的 SHA-256。</p></details>
 </section>
 const resultView=<section className="projectPanel"><div className="projectPanelTitle"><h2>检查你的结果</h2><span>{imported?'已导入本地文件':'参考结果预览'}</span></div>
  <div className="projectDrop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const file=e.dataTransfer.files[0];if(file)void importFile(file)}}>
   <label>导入预测 CSV<input type="file" accept=".csv,text/csv" onChange={e=>{const file=e.target.files?.[0];if(file)void importFile(file);e.target.value=''}}/></label><p>拖放 replay_predictions.csv，或点击选择 · 文件仅在当前浏览器读取</p>
  </div>{error&&<p className="projectError" role="alert">{error}</p>}
  <div className="projectMetrics"><div><strong>{(report.accuracy*100).toFixed(1)}<small>%</small></strong><span>当前片段准确率</span></div><div><strong>{report.correct}<small> / {report.total}</small></strong><span>正确试次</span></div><div><strong>{matched?'一致':'不同'}</strong><span>试次真值与预测对照参考</span></div></div>
  <p className="projectSource">来源 {source}。{imported?'已按导入内容重新统计；导入操作本身不能证明完成了本地推理。':'当前读取包内预测；完成本地命令并导入后，可核对你自己的运行结果。'}</p>
  <div className="projectEvaluation"><div><h3>混淆矩阵</h3><table className="projectMatrix"><caption>行是真值，列是预测；单元格为试次数</caption><thead><tr><th>真值 / 预测</th><th>左手</th><th>右手</th></tr></thead><tbody>{report.matrix.map((line,i)=><tr key={i}><th>{i===0?'左手':'右手'}</th>{line.map((value,j)=><td key={j} className={i===j?'correct':'incorrect'}>{value}</td>)}</tr>)}</tbody></table></div><div><h3>试次明细</h3><label className="projectCheck"><input type="checkbox" checked={filter==='errors'} onChange={e=>setFilter(e.target.checked?'errors':'all')}/>只看错误试次</label><div className="projectTableScroll"><table><thead><tr><th>Trial</th><th>真值</th><th>预测</th></tr></thead><tbody>{shown.map(row=><tr key={row.trial}><td>{row.trial}</td><td>{labels[row.actual]}</td><td>{labels[row.predicted]} {row.actual===row.predicted?'✓':'×'}</td></tr>)}</tbody></table>{!shown.length&&<p>当前结果没有错误试次。</p>}</div></div></div>
  <button onClick={()=>{fileRequest.current++;setRows(reference);setImported(false);setSource('内置参考结果');setPlaying(false);setCursor(-1);setError('')}}>恢复参考结果</button>
 </section>
 const controlView=<section className="projectPanel"><div className="projectPanelTitle"><h2>把预测变成动作</h2><span>离线指令演示</span></div><p>左手预测映射到左车道，右手预测映射到右车道。小车使用上方当前结果，错误预测也会如实执行。</p>
  <div className="projectRoad"><div className="projectLane">左手</div><div className="projectLane">右手</div><div className="projectCar" style={{left:current?.predicted==='left_hand'?'25%':current?.predicted==='right_hand'?'75%':'50%'}} aria-label={current?'预测'+labels[current.predicted]:'等待回放'}><i/><b/><i/></div></div>
  <div className="projectControls"><button className="projectPrimary" onClick={()=>{if(cursor>=rows.length-1)setCursor(-1);setPlaying(!playing)}}>{playing?'暂停':cursor>=rows.length-1?'重新播放':'播放预测'}</button><button onClick={()=>{setPlaying(false);setCursor(-1)}}>重置</button><label>步进间隔<select value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={1400}>1.4 秒</option><option value={900}>0.9 秒</option><option value={500}>0.5 秒</option></select></label></div>
  <progress max={rows.length} value={cursor+1}/><p role="status">{current?`Trial ${current.trial} · 真值 ${labels[current.actual]} → 预测 ${labels[current.predicted]} · ${cursor+1}/${rows.length}`:'等待播放。这里按试次执行预测，采集设备尚未接入。'}</p>
 </section>
 const acceptance=<section className="projectPanel projectAcceptance"><div className="projectPanelTitle"><h2>准备交付你的第一个项目</h2><button onClick={exportReport}>导出项目报告 ↓</button></div>
  <div className="projectEvidence"><span>{imported?'✓':'○'} 已导入本地结果</span><span>{matched?'✓':'○'} 预测与参考一致</span><span>{cursor===rows.length-1?'✓':'○'} 已播放全部指令</span></div>
  {['我已在独立虚拟环境完成推理，并核对日志','我知道当前准确率只覆盖这几个测试试次','我已核对数据来源、许可和模型适用范围'].map((text,i)=><label className="projectCheck" key={text}><input type="checkbox" checked={checks[i]} onChange={()=>setChecks(values=>values.map((v,j)=>j===i?!v:v))}/>{text}</label>)}
  <p>手动确认和页面可观察的证据分别记录在报告中。步骤切换保留当前工作，刷新页面后可重新导入 CSV。</p>
  <details><summary>接入自己的数据与真实设备</summary><p>现阶段支持导入本项目格式的预测 CSV。自有原始 EEG 需要在本地按训练时的通道顺序、采样率、单位和分段规则整理，再经过模型推理；替换数据前需检查被试与模型的适用性。</p><p>下一步真实设备链路需要持续采集、事件同步、在线预处理、模型校准及安全的指令输出。平台设备页可用于核对硬件，当前项目完成的是离线复现。</p><a href="#/guide/devices">查看设备与采集准备 ↗</a></details>
  <div className="projectControls"><button onClick={discuss}>带着项目信息去提问 ↗</button><a href="#/guide/paradigms">回到范式橱窗</a></div>
 </section>
 return <section className="projectPage integratedProject" aria-label="完成第一个项目">
  <header className="projectHero"><div><span className="projectEyebrow">运动想象 / FIRST PROJECT</span><h2>从一段脑电<br/>到一次<span>转向。</span></h2><p>跟随五个步骤，完成一次可核对的离线复现。</p><p className="projectHeroFine">真实测试片段 · 本地 CSP / LDA 推理 · 浏览器检验与交互</p></div><div className="projectHeroVisual" aria-hidden="true"><div className="projectOrbit"/><span>EEG</span><b>∿</b><span>← →</span></div></header>
  <nav className="projectStages" aria-label="项目步骤">{stages.map((title,i)=><button key={title} aria-current={step===i?'step':undefined} onClick={()=>setStep(i)}><small>0{i+1}</small>{title}</button>)}</nav>
  <div className="projectVersionNote"><span>当前步骤 · {stages[step]}</span><span>结果来源 · {source}</span></div>
  {notice&&<p className="projectNotice" role="status">{notice}</p>}
  {step===0&&dataView}
  {step===1&&runView}
  {step===2&&<div className="projectWorkbench"><div>{dataView}</div><div>{resultView}</div></div>}
  {step===3&&<div className="projectWorkbench"><div>{resultView}</div><div>{controlView}</div></div>}
  {step===4&&acceptance}
  <div className="projectStepActions"><button disabled={step===0} onClick={()=>setStep(s=>s-1)}>上一步</button>{step<4&&<button className="projectPrimary" onClick={()=>setStep(s=>s+1)}>下一步 · {stages[step+1]} →</button>}</div>
 </section>
}

function Signal({values}:{values:number[]}){
 const [probe,setProbe]=useState(0)
 const max=Math.max(...values.map(Math.abs),1e-12)
 const index=Math.min(probe,values.length-1)
 const points=values.map((v,i)=>`${i/(values.length-1)*600},${90-v/max*65}`).join(' ')
 return <figure className="projectSignal"><svg viewBox="0 0 600 180" role="img" aria-label="真实 EEG 片段，归一化显示"><path d="M0 90H600 M150 20V160 M300 20V160 M450 20V160"/><polyline points={points}/><line x1={index/(values.length-1)*600} x2={index/(values.length-1)*600} y1="10" y2="170"/><circle cx={index/(values.length-1)*600} cy={90-values[index]/max*65} r="4"/></svg><label>信号游标 <output>{(index*.02).toFixed(2)} 秒 · 相对幅值 {(values[index]/max).toFixed(3)}</output><input type="range" min="0" max={values.length-1} value={index} onChange={e=>setProbe(Number(e.target.value))}/></label></figure>
}
