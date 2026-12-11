import type {ReactNode} from 'react'

export type ScenarioInfo={
  id:'race'|'maze'|'speller'
  code:string
  name:string
  region:string
  model:string
  tagline:string
  paradigm:string
  icon:ReactNode
}

const stroke={fill:'none',stroke:'currentColor',strokeWidth:1.6,strokeLinecap:'round',strokeLinejoin:'round'} as const

export const scenarios:ScenarioInfo[]=[
  {
    id:'race',code:'01',name:'赛道小车',region:'left-frontal',model:'MI · 左右手',
    tagline:'想象左手或右手，驾驶小车过弯、避开路锥。',paradigm:'运动想象',
    icon:<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" {...stroke}><path d="M5 20l2.2-6.4A3 3 0 0 1 10 11.5h12a3 3 0 0 1 2.8 2.1L27 20"/><path d="M4 20h24v4a1 1 0 0 1-1 1h-3v-2.5H8V25H5a1 1 0 0 1-1-1z"/><circle cx="9.5" cy="20" r=".6"/><circle cx="22.5" cy="20" r=".6"/></svg>,
  },
  {
    id:'maze',code:'02',name:'四向迷宫',region:'left-parietal',model:'SSVEP · 四方向',
    tagline:'用四个方向的选择，在迷宫里找到出口。',paradigm:'稳态视觉诱发',
    icon:<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" {...stroke}><path d="M5 5h22v22H5z"/><path d="M5 11h11M16 11v8M10 27v-8h12M22 19v-8M22 11h5"/></svg>,
  },
  {
    id:'speller',code:'03',name:'虚拟键盘',region:'left-occipital',model:'SSVEP · 十二目标',
    tagline:'注视目标选字，逐个拼出完整单词。',paradigm:'视觉选择',
    icon:<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" {...stroke}><rect x="4" y="9" width="24" height="14" rx="2.5"/><path d="M8 13.5h1.5M12.5 13.5H14M17.5 13.5H19M22.5 13.5H24M8 18h1.5M12.5 18H24"/></svg>,
  },
]

export const scenarioById=Object.fromEntries(scenarios.map(s=>[s.id,s])) as Record<ScenarioInfo['id'],ScenarioInfo>
