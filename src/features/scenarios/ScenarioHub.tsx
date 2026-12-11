import {regionUrl} from '../../app/routes'
import {scenarios} from './catalog'

const trace='M0 12 L20 12 L28 4 L36 20 L44 8 L52 14 L70 12 L120 12 L128 3 L137 21 L146 7 L154 13 L172 12 L220 12 L228 4 L236 20 L244 8 L252 14 L270 12 L320 12 L328 3 L337 21 L346 7 L354 13 L372 12 L400 12'

/** Mission-select row: one card per experiment, with a live-looking signal trace. */
export function ScenarioHub({isCurrent}:{isCurrent:(id:string)=>boolean}){
  return <nav className="scenarioHub" aria-label="切换应用场景">
    {scenarios.map(item=>{
      const current=isCurrent(item.id)
      return <a key={item.id} className="scenarioCard" data-scenario={item.id}
        href={regionUrl(item.region,'applications')} aria-current={current?'page':undefined}>
        <span className="scenarioCardTop">
          <span className="scenarioIcon">{item.icon}</span>
          <span className="scenarioCode">{item.code}</span>
        </span>
        <strong>{item.name}</strong>
        <span className="scenarioTagline">{item.tagline}</span>
        <span className="scenarioTrace" aria-hidden="true">
          <svg viewBox="0 0 400 24" preserveAspectRatio="none">
            <path className="base" d={trace}/>
            <path className="pulse" pathLength={1} d={trace}/>
          </svg>
        </span>
        <span className="scenarioMeta">
          <span className="scenarioChip">{item.model}</span>
          <span className="scenarioGo">{current?'当前':'进入'}<i aria-hidden="true">→</i></span>
        </span>
      </a>
    })}
  </nav>
}
