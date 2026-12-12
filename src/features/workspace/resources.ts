import {regionUrl,tabs,type Tab} from '../../app/routes'
import datasets from '../datasets/resources.json'
import models from '../models/resources.json'
import applications from '../scenarios/resources.json'

export const records = [...datasets, ...models, ...applications]

export type Resource=typeof records[number]
export const resourceTabs=Object.keys(tabs) as Tab[]
export function forRegion(id:string,tab:Tab){
 return records.filter(item=>item.regions.includes(id)&&item.tab===tab)
}

// Explicit tab links stay put. A general entry starts on the first populated tab.
export function resourceEntry(id:string){
 return regionUrl(id,resourceTabs.find(tab=>forRegion(id,tab).length))
}

export function resourceLink(current:string,target:Resource){
 const id=target.regions.includes(current)?current:
  target.regions.find(id=>id.startsWith(current.startsWith('right-')?'right-':'left-'))??target.regions[0]
 return regionUrl(id,target.tab as Tab)
}
