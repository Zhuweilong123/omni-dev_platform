import {Box3,Matrix4,Ray,Vector3,type Mesh} from 'three'

// Only use the centroid to group faces. A cell's box encloses the entire
// triangles so crossings at parcel boundaries still hit the exact surface.
export function indexFaces(positions:Float32Array,indices:Uint32Array,start=0,end=indices.length){
 const cells=new Map<number,number[]>()
 for(let i=start;i<end;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
  let key=0
  for(let axis=0;axis<3;axis++){
   const mean=(positions[a+axis]+positions[b+axis]+positions[c+axis])/3
   key=key*1024+Math.floor(mean*8)
  }
  let list=cells.get(key)
  if(!list)cells.set(key,list=[])
  list.push(i)
 }
 const offsets=new Uint32Array(cells.size+1),faces=new Uint32Array((end-start)/3)
 const bounds=new Float32Array(cells.size*6)
 let cell=0,cursor=0
 const point=new Vector3(),box=new Box3()
 for(const list of cells.values()){
  box.makeEmpty()
  for(const i of list){
   faces[cursor++]=i
   for(let j=i;j<i+3;j++)box.expandByPoint(point.fromArray(positions,indices[j]*3))
  }
  box.min.toArray(bounds,cell*6)
  box.max.toArray(bounds,cell*6+3)
  offsets[++cell]=cursor
 }
 return {offsets,faces,bounds}
}

type CellIndex=ReturnType<typeof indexFaces>

// Both atlas views use double-sided meshes and need only the closest hit.
// Each home parcel can move and scale independently, so query in mesh space.
export function useSurfacePicking(mesh:Mesh,positions:Float32Array,indices:Uint32Array,groups:CellIndex[],start=0){
 const inverse=new Matrix4(),local=new Ray(),box=new Box3()
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),hit=new Vector3(),best=new Vector3()
 mesh.raycast=(caster,hits)=>{
  local.copy(caster.ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert())
  let closest=Infinity,faceIndex=-1
  for(const {bounds,offsets,faces} of groups){
   for(let i=0;i<offsets.length-1;i++){
    box.min.fromArray(bounds,i*6)
    box.max.fromArray(bounds,i*6+3)
    if(!local.intersectsBox(box))continue
    for(let j=offsets[i];j<offsets[i+1];j++){
     const k=faces[j]
     a.fromArray(positions,indices[k]*3)
     b.fromArray(positions,indices[k+1]*3)
     c.fromArray(positions,indices[k+2]*3)
     if(!local.intersectTriangle(a,b,c,false,hit))continue
     hit.applyMatrix4(mesh.matrixWorld)
     const distance=caster.ray.origin.distanceTo(hit)
     if(distance>=closest||distance<caster.near||distance>caster.far)continue
     best.copy(hit)
     closest=distance
     faceIndex=(k-start)/3
    }
   }
  }
  if(faceIndex>=0)hits.push({distance:closest,point:best.clone(),faceIndex,object:mesh})
 }
}
