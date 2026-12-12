import {regionUrl} from '../../app/routes'
import {scenarios} from './catalog'

export function ScenarioHub({region,isCurrent}:{region:string;isCurrent:(id:string)=>boolean}){
 return <nav className="scenarioHub" aria-label="切换应用场景">
  {scenarios.map(item=>{
   const target=region.startsWith('right-')?item.region.replace('left-','right-'):item.region
   return <a key={item.id} href={regionUrl(target,'applications')} aria-current={isCurrent(item.id)?'page':undefined} title={item.tagline}>
    {item.icon}<span>{item.name}<small>{item.model}</small></span>
   </a>
  })}
 </nav>
}
