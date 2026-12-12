import {describe,expect,it} from 'vitest'
import type {Tab} from '../../app/routes'
import {regions} from '../atlas/regions'
import {forRegion,records,resourceEntry,resourceLink} from './resources'

describe('脑区资源导航',()=>{
 it.each([
  ['left-occipital','datasets'],
  ['right-frontal','models'],
  ['left-parietal','applications'],
  ['brainstem','datasets']
 ])('为 %s 选择首个有资源的栏目，暂无资源时展示数据集说明',(id,tab)=>{
  expect(resourceEntry(id)).toBe('#/regions/'+id+'/'+tab)
 })

 it('每条关联链接都指向包含目标资源的栏目',()=>{
  for(const item of records)for(const current of item.regions)for(const id of item.links){
   const target=records.find(r=>r.id===id)!
   expect(target).toBeDefined()
   const [, ,region,tab]=resourceLink(current,target).split('/')
   expect(regions.some(r=>r.id===region)).toBe(true)
   expect(forRegion(region,tab as Tab)).toContain(target)
  }
 })

 it('切换关联脑区时保留右半球',()=>{
  const maze=records.find(r=>r.id==='maze')!
  expect(resourceLink('right-occipital',maze)).toBe('#/regions/right-parietal/applications')
 })
})
