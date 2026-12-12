import {draw,type CoverPart} from './paradigmCover'

self.onmessage=({data}:MessageEvent<{media:string;parts?:CoverPart[]}>)=>{
 const {media,parts}=data
 try{
  const canvas=new OffscreenCanvas(900,420)
  draw(canvas,media,parts)
  const image=canvas.transferToImageBitmap()
  self.postMessage({media,image},{transfer:[image]})
 }catch{
  self.postMessage({media})
 }
}
