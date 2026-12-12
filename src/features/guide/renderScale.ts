// Only change resolution after sustained pressure. Ignore intentional idle
// gaps and single long frames (navigation, shader compilation, tab changes).
export function renderScale(maxRatio:number){
 let nominal=1,ratio=1,slow=0,fast=0
 function resize(width:number,height:number,dpr:number){
  nominal=Math.min(maxRatio,dpr,Math.max(1,Math.sqrt(3_200_000/(width*height))))
  slow=fast=0
  return ratio=nominal
 }
 function sample(ms:number){
  if(ms<1||ms>180){slow=fast=0;return}
  slow=ms>24?slow+1:Math.max(0,slow-1)
  fast=ms<19?fast+1:0
  const next=slow>=12?Math.max(Math.min(1,nominal),ratio-.25):fast>=240?Math.min(nominal,ratio+.25):ratio
  if(next===ratio)return
  slow=fast=0
  return ratio=next
 }
 return {resize,sample}
}
