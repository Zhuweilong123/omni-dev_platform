import {useState,type ComponentType} from 'react'
import {LessonSteps,LessonFilms} from './LessonMedia'
import {Scene,type ActivityProps} from './LessonGraphics'
import {RestLesson,VisualLesson} from './RhythmLessons'
import {MotorLesson,LabLesson} from './ControlLessons'
import {SoundLesson} from './SoundLesson'
import {WorkBuddyLesson} from './WorkBuddyLesson'
import './workshop.css'

type Lesson={
 stages:[string,string,string,string];heading:string;accent:string;description:string
 prompts:[string,string,string,string];Activity:ComponentType<ActivityProps>
}
const lessons:Record<string,Lesson>={
 workbuddy:{
  stages:['办公场景','意图试跑','桌面选择','任务复核'],
  heading:'想象一次握拳，',accent:'选中办公任务。',
  description:'先跟随提示练习，再用离线预测切换电脑上的任务。选好后，检查准备交给腾讯 WorkBuddy 的文字。',
  prompts:['阅读文档时，怎样让焦点保持不动？','提示消失后再开始想象，双手保持放松。','试一次误判回放，观察任务焦点怎样偏离目标。','只交接你确认过的任务文字，脑电和事件记录留在本地。'],
  Activity:WorkBuddyLesson
 },
 rest:{
  stages:['走进实验','切换状态','对比波形','寻找主峰'],
  heading:'安静坐着，',accent:'节律会变吗？',
  description:'用同一段背景信号，模拟睁眼和闭眼两种条件。观察波形起伏，再到频谱里找到它的节奏。',
  prompts:['改变睁闭眼状态时，还有哪些条件应该保持一致？','切换两次，观察波峰间距和起伏高度。','叠加两段波形，找出重复出现的峰。','对比两种条件的主峰位置和高度。'],
  Activity:RestLesson
 },
 mi:{
  stages:['走进实验','方向提示','模型回放','指令映射'],
  heading:'想象一个动作，',accent:'车会往哪走？',
  description:'跟随方向提示做一次运动想象练习，再用已有的离线预测，看看模型怎样把不同动作变成驾驶指令。',
  prompts:['从提示到车辆执行，中间经过了哪些判断？','只想象动作，保持双手放松。','选 IV-2a 的第 03 条记录，比较任务标签和模型预测。','若模型预测错了，小车会按哪个方向执行？'],
  Activity:MotorLesson
 },
 ssvep:{
  stages:['走进实验','选择字符','频谱解码','匹配挑战'],
  heading:'看向不同字符，',accent:'怎样识别？',
  description:'给不同字符分配不同频率。点选一个字符，观察对应的合成波形和频谱，再反过来根据主峰找字符。',
  prompts:['四个字符分别对应哪些频率？','比较 A 和 D 在一秒内各有多少次起伏。','观察第二个突出峰值与主峰的倍数关系。','先找到最高的峰，再核对字符和频率的对应关系。'],
  Activity:VisualLesson
 },
 erp:{
  stages:['走进实验','听音回应','事件回看','叠加平均'],
  heading:'一声特别的音，',accent:'如何留下痕迹？',
  description:'从一串提示中辨认少见的高音，回看提示和按键时刻，再用合成样例观察多次平均的效果。',
  prompts:['如果每次都按不同的时刻对齐，波形会有什么变化？','只对高音按键。默认静音，点按试听即可开启声音。','没有按键的一次提示，一定是漏按吗？','从 1 次逐渐增加到 32 次，哪段差异保留了下来？'],
  Activity:SoundLesson
 },
 lab:{
  stages:['走进实验','接通信号','时钟对齐','记录质检'],
  heading:'三路记录，',accent:'如何对齐？',
  description:'从参与者区到观察控制区，接通模拟采集链路，校正两台电脑的时钟偏差，再找出一条缺少事件标记的记录。',
  prompts:['提示、按键和脑电，分别来自哪里？','关掉一条链路，观察哪一行记录消失了。','对齐两台电脑记录的同一个同步脉冲。','提示和按键都有记录，就能确认同步标记完整吗？'],
  Activity:LabLesson
 }
}

export default function ParadigmWorkshop({current}:{current:{media:string;name:string;code:string}}){
 const [step,go]=useState(0)
 const {stages,heading,accent,description,prompts,Activity}=lessons[current.media]
 const props={step,go,stages}
 return <div className="kLesson workshop">
  <div className="kBar">
   <LessonSteps {...props}/>
   <small className="lessonMode">交互演示　·　不采集脑电</small>
  </div>
  {step===0?<Scene {...props} caption={current.code+'　/　范式体验'}
   title={<>{heading}<br/><em>{accent}</em></>} description={description}>
   <LessonFilms media={current.media} name={current.name}/>
  </Scene>:<Activity {...props}/>}
  <div className="kQuestion" aria-live="polite"><small>观察提示</small><p>{prompts[step]}</p></div>
 </div>
}
