import {loadAnatomy} from '../workspace/RegionVisual'
import type {brainSurface,Parcel} from './brainSurface'

export type SurfaceData=ReturnType<typeof brainSurface>
let pending:Promise<SurfaceData>|undefined

async function prepareSurface(){
 const parts=await loadAnatomy()
 const parcels=parts.map(({positions,indices,center,points})=>({positions,indices,center,count:points.length/3}))
 try{
  return await buildOffThread(parcels)
 }catch(error){
  // Embedded browsers can block module workers. Keep the atlas usable there.
  console.warn('Background atlas preparation unavailable',error)
  const {brainSurface}=await import('./brainSurface')
  return brainSurface(parcels)
 }
}

async function buildOffThread(parcels:Parcel[]){
 const worker=new Worker(new URL('./surface.worker.ts',import.meta.url),{type:'module'})
 try{
  return await new Promise<SurfaceData>((resolve,reject)=>{
   worker.onmessage=({data})=>resolve(data)
   worker.onmessageerror=worker.onerror=reject
   // Keep the source arrays available for region views and the task network.
   worker.postMessage(parcels)
  })
 }finally{
  worker.terminate()
 }
}

// The parent document owns the immutable CPU buffers. Renderers create and
// dispose their own GPU resources when switching between the iframe and guide.
export function loadSurface(){
 return pending??=prepareSurface().catch(error=>{pending=undefined;throw error})
}
