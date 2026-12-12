import {useEffect,useState} from 'react'
import {SignalLab} from './SignalLab'
import {ProjectPage} from '../projects/ProjectPage'
import './beginnerExperience.css'

export function BeginnerExperience({project}:{project:boolean}){
 const [projectOpened,setProjectOpened]=useState(project)
 useEffect(()=>{if(project)setProjectOpened(true)},[project])
 return <div className="beginnerExperience">
  <nav className="beginnerPaths" aria-label="探索大脑实操">
   <a href="#/guide/brain/lab" aria-current={!project?'page':undefined}><span>认识脑电信号</span><small>观察波形、采样与干扰</small></a>
   <a href="#/guide/brain/project" aria-current={project?'page':undefined}><span>完成第一个项目</span><small>从真实数据到小车控制</small></a>
  </nav>
  <div hidden={project}><SignalLab/><div className="beginnerContinue"><h2>把刚学到的知识用起来</h2><p>用真实运动想象数据完成本地推理，再把预测接到交互小车。</p><a href="#/guide/brain/project">开始第一个项目 →</a></div></div>
  <div hidden={!project}>{(projectOpened||project)&&<ProjectPage active={project}/>}</div>
 </div>
}
