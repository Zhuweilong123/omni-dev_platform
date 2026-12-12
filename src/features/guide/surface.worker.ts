import {brainSurface,type Parcel} from './brainSurface'

self.onmessage=({data}:MessageEvent<Parcel[]>)=>{
 const result=brainSurface(data)
 // Transfer the completed arrays once. No Three objects cross the thread boundary.
 const buffers=new Set<ArrayBuffer>()
 function collect(value:unknown){
  if(ArrayBuffer.isView(value))buffers.add(value.buffer as ArrayBuffer)
  else if(value&&typeof value==='object')Object.values(value).forEach(collect)
 }
 collect(result)
 self.postMessage(result,{transfer:[...buffers]})
}
