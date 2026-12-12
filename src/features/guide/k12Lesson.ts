export const shapes=['圆形','三角形','方形'] as const
export type Shape=typeof shapes[number]
export type Trial={shape:Shape;start:number;response:number|null}
export const windowMs=2000
export const restMs=650

export function makeRound():Shape[]{
 const sequence:Shape[]=['圆形','方形','圆形','三角形','圆形','方形']
 for(let i=sequence.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[sequence[i],sequence[j]]=[sequence[j],sequence[i]]
 }
 return sequence
}

export function outcome({shape,response}:Trial){
 if(shape==='圆形')return response===null?'漏按':'按下'
 return response===null?'等待':'误按'
}

export const demo:Trial[]=[
 {shape:'圆形',start:0,response:435},
 {shape:'三角形',start:2650,response:null},
 {shape:'方形',start:5300,response:580},
 {shape:'圆形',start:7950,response:502},
 {shape:'圆形',start:10600,response:null},
 {shape:'方形',start:13250,response:null}
]

export const lessons=[
 {name:'小学低年级',goal:'看图形，听规则，试着说出先后顺序。',prompts:[
  '请找一找，老师在哪里展示波形？学生用什么回答？',
  '如果屏幕上出现三角形，你的手应该做什么？',
  '先看到图形，还是先按下按钮？指给同桌看。',
  '用手指沿着线条走一遍，哪一段像突然鼓起的小山？'
 ]},
 {name:'小学高年级',goal:'给提示和动作做标记，辨认波形里的干扰。',prompts:[
  '如果只记下按键，不记图形，还能知道按得对不对吗？',
  '看到方形时不按键，也算完成了一次任务吗？',
  '找一次没有按键的记录。你怎么判断是正确等待，还是漏按？',
  '把两条线放在一起看。哪一处与前后的起伏最不一样？'
 ]},
 {name:'初中',goal:'读懂毫秒刻度，用两次事件的时间差描述一次反应。',prompts:[
  '想测出一次反应用了多久，至少要记录哪两个时刻？',
  '如果按键时只记下图形种类，能算出反应用时吗？',
  '选一次有按键的记录，用按键时刻减去提示时刻，结果是多少？',
  '如果只截取出现尖峰的这段信号，会怎样影响你对整段波形的描述？'
 ]},
 {name:'高中',goal:'区分行为记录和脑电样例，讨论测量误差与实验变量。',prompts:[
  '若想比较两种提示方式，哪些条件应该保持一致？',
  '为什么每轮都打乱图形顺序？固定顺序可能带来什么影响？',
  '屏幕刷新与输入设备延迟，可能怎样影响这里显示的时间差？',
  '只凭波形能确定干扰来自眨眼吗？还想同步记录什么事件来验证？'
 ]}
]
