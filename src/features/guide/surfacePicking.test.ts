import {describe,expect,it} from 'vitest'
import * as T from 'three'
import {indexFaces,useSurfacePicking} from './surfacePicking'
import {renderScale} from './renderScale'

describe('atlas picking',()=>{
 it('matches Three for both a joined surface and a moving parcel',()=>{
  const geometry=new T.SphereGeometry(1,32,18)
  const vertices=geometry.getAttribute('position').array as Float32Array
  const indices=Uint32Array.from(geometry.index!.array)
  const split=indices.length/2
  const groups=[indexFaces(vertices,indices,0,split),indexFaces(vertices,indices,split)]
  for(const start of [0,split]){
   const patch=geometry.clone()
   patch.setIndex(new T.BufferAttribute(indices.subarray(start),1))
   const mesh=new T.Mesh(patch,new T.MeshBasicMaterial({side:T.DoubleSide}))
   mesh.rotation.set(.29,.45,.71)
   mesh.position.set(.43,-.22,.2)
   mesh.scale.set(1.42,1.2,1.42)
   mesh.updateMatrixWorld()
   const standard=mesh.raycast
   useSurfacePicking(mesh,vertices,indices,start?groups.slice(1):groups,start)
   let count=0
   for(let i=0;i<70;i++){
    const ray=new T.Raycaster(new T.Vector3(-1.2+i%10*.36,-1.42+Math.floor(i/10)*.38,3),new T.Vector3(0,0,-1))
    const hits:T.Intersection[]=[]
    standard.call(mesh,ray,hits)
    const expected=hits.sort((a,b)=>a.distance-b.distance)[0]
    const actual=ray.intersectObject(mesh,false)[0]
    expect(actual?.faceIndex).toBe(expected?.faceIndex)
    if(expected){
     count++
     expect(actual.point.distanceTo(expected.point)).toBeLessThan(1e-6)
    }
   }
   expect(count).toBeGreaterThan(5)
  }
 })
})

describe('resolution budget',()=>{
 it('ignores idle gaps and reduces resolution only for sustained drops',()=>{
  const quality=renderScale(2)
  expect(quality.resize(1440,800,1.5)).toBe(1.5)
  expect(quality.sample(400)).toBeUndefined()
  for(let i=0;i<11;i++)expect(quality.sample(34)).toBeUndefined()
  expect(quality.sample(34)).toBe(1.25)
  for(let i=0;i<239;i++)expect(quality.sample(16)).toBeUndefined()
  expect(quality.sample(16)).toBe(1.5)
  expect(quality.resize(1280,720,1)).toBe(1)
  for(let i=0;i<20;i++)expect(quality.sample(44)).toBeUndefined()
 })
})
