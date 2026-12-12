import {useState} from 'react'
import {Choices,Scene,Spectrum,Wave,type ActivityProps} from './LessonGraphics'
import {letters,signal,strongest,targetHz} from './lessonSignals'

const conditions=['睁眼','闭眼']
const resting=[signal(10,.32),signal(10,.91)]

function Eye({closed}:{closed:boolean}){
 return <svg className="lessonEye" viewBox="0 0 320 132" role="img" aria-label={closed?'闭眼示意':'睁眼示意'} fill="none" stroke="currentColor">
  <path d="M5 66H65 M255 66H315" strokeDasharray="1 5"/>
  <path d="M74 66Q160 155 246 66" strokeWidth="2"/>
  {closed?Array.from({length:9},(_,i)=>{
   const t=(i+1)/10,x=74+t*172,y=66+178*t*(1-t)
   return <path key={i} d={'M'+x+' '+y+'l'+(t-.5)*23+' 12'}/>
  }):<>
   <path d="M74 66Q160 -23 246 66" strokeWidth="2"/>
   <circle cx="160" cy="66" r="35" strokeDasharray="1 3" strokeWidth="4"/>
   <circle cx="160" cy="66" r="27" fill="currentColor" fillOpacity=".09"/>
   <circle cx="160" cy="66" r="11" fill="currentColor"/>
   <circle cx="172" cy="50" r="4" fill="white"/>
  </>}
 </svg>
}

export function RestLesson(props:ActivityProps){
 const [condition,choose]=useState(0)
 const [overlay,show]=useState(false)
 const trace=resting[condition]
 const peak=strongest(trace)
 const selector=<Choices values={conditions} value={condition} onChange={choose} label="切换模拟条件"/>
 if(props.step===1)return <Scene {...props} caption="条件切换　/　模拟信号" title={<>切换到<em>{conditions[condition]}</em><br/>观察节律</>}
  description="点选一种状态，屏幕会同步改变眼睛图示和波形。两段各长一秒，背景信号保持相同。">
  <Eye closed={condition===1}/><Wave values={trace} label={conditions[condition]+'模拟波形'}/>{selector}
 </Scene>
 if(props.step===2)return <Scene {...props} caption="时域对照　/　相同纵轴" title={<>起伏变大，<br/><em>节奏变了吗？</em></>}
  description="这两段信号都叠加了 10 Hz 节律。闭眼样例中该成分的幅度更大，但每秒重复的次数相同。">
  <div className="lessonLegend"><span>睁眼</span><span>闭眼</span></div>
  <Wave label={overlay?'睁眼与闭眼波形叠加':'睁眼波形'} values={resting[0]} other={overlay?resting[1]:undefined}/>
  {!overlay&&<div className="restSecond"><Wave values={resting[1]} label="闭眼波形"/></div>}
  <Choices values={['分开看','叠加看']} label="波形显示方式" value={Number(overlay)} onChange={i=>show(Boolean(i))}/>
 </Scene>
 return <Scene {...props} caption="频域对照　/　合成样例" title={<>{conditions[condition]}主峰<br className="valueSplit"/><em>{peak.hz} Hz</em></>}
  description={'当前主峰幅度为 '+peak.value.toFixed(2)+'。这里的幅度由示例参数设置，实际记录需要分段比较。'}>
  <Spectrum samples={trace}/>{selector}
 </Scene>
}

const targets=targetHz.map((hz,i)=>letters[i]+' · '+hz+' Hz')
const responses=targetHz.map(hz=>signal(hz,.8,.32))
export function VisualLesson(props:ActivityProps){
 const [target,choose]=useState(0)
 const [mystery,setMystery]=useState(2)
 const [guess,pick]=useState(-1)
 const test=props.step===3
 const index=test?mystery:target
 const samples=responses[index]
 const hz=strongest(samples).hz
 const correct=guess===mystery
 const choices=<Choices label={test?'根据主峰选择字符':'选择目标字符'} values={targets} value={test?guess:target} onChange={test?pick:choose}/>
 if(props.step===1)return <Scene {...props} caption="静态目标　/　无闪烁" title={<>字符 {letters[target]}<br className="valueSplit"/><em>{hz} Hz</em></>}
  description="点选字符代替注视，观察对应的模拟信号。字符保持常亮，网页不会检测眼动。">
  <div className="visualKeys" role="group" aria-label="字符与频率映射">
   {letters.map((letter,i)=><button key={letter} aria-pressed={target===i} onClick={()=>choose(i)}>{letter}<small>{targetHz[i]} Hz</small></button>)}
  </div>
  <Wave label={targets[target]+' 模拟波形'} values={samples}/>
 </Scene>
 return <Scene {...props} caption={test?'根据主峰反推目标':'频谱演示　/　合成数据'}
  title={test?<>主峰 {hz} Hz<br className="valueSplit"/><em>{correct?'匹配到 '+letters[guess]:'对应哪个字符？'}</em></>:<>主峰与<br/><em>二次谐波</em></>}
  description={test?(guess<0?'在图下选择对应字符。':correct?'匹配正确。试着换一个频率，再做一次。':'你选择的字符对应 '+targetHz[guess]+' Hz，请再看一下最高的峰。'):
  '字符 '+letters[target]+' 对应 '+hz+' Hz。样例中还加入了 '+hz*2+' Hz 成分，频率是主峰的两倍。'}
  controls={test&&<button className="kLink" onClick={()=>{setMystery((mystery+1)%4);pick(-1)}}>换一题 ↻</button>}>
  <Spectrum samples={samples} mark={hz*2}/>{choices}
 </Scene>
}
