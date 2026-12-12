import {indexFaces} from './surfacePicking'
import * as T from 'three'
import {mergeVertices} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {MeshSurfaceSampler} from 'three/examples/jsm/math/MeshSurfaceSampler.js'

type SurfacePart={positions:Float32Array;indices:Uint16Array|Uint32Array}

// Join shared parcel edges before relaxing so adjacent regions fit together.
export function smoothedShell(parts:SurfacePart[]){
 const positions:number[]=[],indices:number[]=[]
 for(const p of parts){
  const offset=positions.length/3
  for(const i of p.indices)indices.push(i+offset)
  for(const v of p.positions)positions.push(v)
 }
 const raw=new T.BufferGeometry()
 raw.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 raw.setIndex(indices)
 const joined=mergeVertices(raw,.0001)
 const xyz=Array.from(joined.getAttribute('position').array)
 const faces=joined.index!.array
 const subdivided:number[]=[],edges=new Map<number,number>()
 const count=xyz.length/3
 function midpoint(a:number,b:number){
  const key=Math.min(a,b)*count+Math.max(a,b)
  const cached=edges.get(key)
  if(cached!==undefined)return cached
  const i=xyz.length/3
  for(let k=0;k<3;k++)xyz.push((xyz[3*a+k]+xyz[3*b+k])*.5)
  edges.set(key,i)
  return i
 }
 for(let i=0;i<faces.length;i+=3){
  const a=faces[i],b=faces[i+1],c=faces[i+2]
  const ab=midpoint(a,b),bc=midpoint(b,c),ca=midpoint(c,a)
  subdivided.push(a,ab,ca,b,bc,ab,c,ca,bc,ab,bc,ca)
 }
 joined.dispose();raw.dispose()
 const verts=new Float32Array(xyz),sum=new Float32Array(verts.length)
 const degree=new Uint16Array(verts.length/3)
 for(const i of subdivided)degree[i]+=2
 function relax(strength:number){
  sum.fill(0)
  for(let i=0;i<subdivided.length;i+=3){
   const a=subdivided[i]*3,b=subdivided[i+1]*3,c=subdivided[i+2]*3
   for(let k=0;k<3;k++){
    sum[a+k]+=verts[b+k]+verts[c+k]
    sum[b+k]+=verts[a+k]+verts[c+k]
    sum[c+k]+=verts[a+k]+verts[b+k]
   }
  }
  for(let i=0;i<verts.length;i++)verts[i]+=strength*(sum[i]/(degree[Math.floor(i/3)]||1)-verts[i])
 }
 for(let pass=0;pass<12;pass++)relax(.48)
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.BufferAttribute(verts,3))
 shell.setIndex(subdivided)
 shell.computeVertexNormals()
 relax(0)
 const normals=shell.getAttribute('normal').array
 const curvature=new Float32Array(degree.length)
 for(let i=0;i<degree.length;i++){
  for(let k=3*i;k<3*i+3;k++)curvature[i]+=(verts[k]-sum[k]/(degree[i]||1))*normals[k]
 }
 shell.setAttribute('bend',new T.BufferAttribute(curvature,1))
 const weights=Float32Array.from(curvature,c=>.025+Math.min(1,Math.abs(c)*650)**2)
 shell.setAttribute('crease',new T.BufferAttribute(weights,1))
 return shell
}

export type Parcel=SurfacePart & {center:number[];count:number}

export function brainSurface(parts:Parcel[]){
 const shell=smoothedShell(parts)
 const indices=shell.index!.array as Uint32Array
 const positions=shell.getAttribute('position').array as Float32Array
 const normals=shell.getAttribute('normal').array as Float32Array
 const bend=shell.getAttribute('bend').array as Float32Array
 // Subdivision preserves face order and makes four triangles per source face.
 const regionOfFace=new Uint8Array(indices.length/3)
 const regionOfVertex=new Uint8Array(shell.getAttribute('position').count)
 let start=0,total=0,assigned=0
 const parcels=parts.map((part,i)=>{
  const end=start+part.indices.length*4
  const region=[0,1,2,2,3,4,5][i]
  regionOfFace.fill(region,start/3,end/3)
  for(let k=start;k<end;k++)regionOfVertex[indices[k]]=region
  const patch=new T.BufferGeometry()
  for(const name of ['position','normal','crease'])patch.setAttribute(name,shell.getAttribute(name))
  patch.setIndex(new T.BufferAttribute(indices.subarray(start,end),1))
  total+=part.count
  const count=Math.round(total/5)-assigned
  assigned+=count
  const samples=sampleShell(patch,count)
  patch.dispose()
  const cells=indexFaces(positions,indices,start,end)
  const parcel={start,end,center:part.center,cells,samples,count:part.count}
  start=end
  return parcel
 })
 const accents=sampleShell(shell,66000)
 shell.dispose()
 return {positions,normals,bend,indices,regionOfFace,regionOfVertex,accents,parcels}
}

function sampleShell(shell:T.BufferGeometry,count:number){
 const material=new T.MeshBasicMaterial()
 const mesh=new T.Mesh(shell,material)
 const sampler=new MeshSurfaceSampler(mesh)
 sampler.setWeightAttribute('crease')
 sampler.build()
 const p=new T.Vector3(),n=new T.Vector3()
 const points=new Float32Array(3*count),directions=new Float32Array(points.length)
 for(let i=0;i<points.length;i+=3){
  sampler.sample(p,n)
  p.addScaledVector(n,.004).toArray(points,i)
  n.toArray(directions,i)
 }
 material.dispose()
 return {points,directions}
}
