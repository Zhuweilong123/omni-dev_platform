import {expect,it} from 'vitest'
import {Group,Points} from 'three'
import {commands,feedbackMotion,laneFeedback} from './laneFeedback'

it('waits for the cue and returns each command to neutral',()=>{
 for(const {code} of commands){
  for(const t of [0,.2,2.4]){
   const m=feedbackMotion(code,t)
   for(const value of [m.x,m.turn,m.boost,m.brake,m.lift,m.tilt])expect(value).toBeCloseTo(0)
  }
 }
})
it('separates steering, jumping, acceleration and braking',()=>{
 const peak=commands.map(c=>feedbackMotion(c.code,1))
 expect(peak[0].x).toBeLessThan(-.9)
 expect(peak[1].x).toBeGreaterThan(.9)
 expect(peak[2].lift).toBeGreaterThan(1)
 expect(peak[3].speed).toBeGreaterThan(4)
 expect(peak[4].speed).toBe(0)
 expect(peak[4].brake).toBe(1)
 peak.forEach((p,i)=>{
  if(i>=2)expect(p.x).toBe(0)
  if(i!==2)expect(p.lift).toBe(0)
  if(i<3)expect(p.speed).toBe(.65)
 })
})
it('replays the same cue and settles before the full vehicle view',()=>{
 const group=new Group(),vehicle=new Points()
 const motion=laneFeedback(group,vehicle)
 const update=(now:number,id:number,active=true)=>motion.update(active,now,false,1,'JUMP',id)
 update(0,1);update(900,1)
 expect(vehicle.position.y).toBeGreaterThan(1)
 update(1000,2);update(1200,2)
 expect(vehicle.position.y).toBeCloseTo(0)
 update(1900,2)
 expect(vehicle.position.y).toBeGreaterThan(1)
 update(1900,2,false);update(3000,2,false)
 expect(vehicle.position.y).toBeCloseTo(0)
 expect(vehicle.rotation.z).toBeCloseTo(0)
 expect(group.scale.x).toBeCloseTo(1)
 motion.dispose()
})
