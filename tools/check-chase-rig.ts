import assert from 'node:assert/strict'
import {createChaseRig} from '../src/features/scenarios/race/chaseRig.ts'
const rig=createChaseRig()
assert.equal(rig.update(0,0,0).z,-8.1)
for(const heading of [-.7,.7]){
  const p=rig.update(heading,1,0,true)
  assert.ok(Math.abs(p.x*Math.sin(-heading)+p.z*Math.cos(heading)+8.9)<1e-9)
  assert.ok(Math.abs(p.lookX*Math.cos(heading)+p.lookZ*Math.sin(heading))<1e-9)
}
const run=(fps:number)=>{
  const r=createChaseRig();let p=r.update(0,0,0)
  for(let i=0;i<fps;i++)p=r.update(.6,1,1/fps)
  return p
}
assert.ok(Math.abs(run(30).x-run(144).x)<1e-10)
const wrap=createChaseRig();wrap.update(Math.PI-.01,0,0)
const p=wrap.update(-Math.PI+.01,0,.016)
assert.ok(p.z>8,'Angle wrap must take short arc')
assert.deepEqual(wrap.update(1,1,0),p,'Paused frames must not move rig')
assert.deepEqual(rig.update(0,0,0,true),{x:0,z:-8.1,lookX:-0,lookZ:5})
console.log('Passed: heading alignment, frame independence, shortest rotation, pause, reset')
