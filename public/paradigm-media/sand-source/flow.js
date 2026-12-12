export function createFlow(source,key){
  const layer = document.createElement('canvas')
  layer.width = layer.height = 512
  const paint = layer.getContext('2d')
  paint.drawImage(source,0,0)
  const pixels = paint.getImageData(0,0,512,512)
  const arrival = new Float32Array(512*512), grains = []
  let seed = 934
  function rand(){
    seed = Math.imul(1664525,seed) + 1013904223 >>> 0
    return seed / 4294967296
  }
  const clamp = x => Math.min(1,Math.max(0,x))
  function smooth(x){
    x = clamp(x)
    return x*x*(3-2*x)
  }
  // Distance from the silhouette lets grains settle on edges before the interior.
  const edge = new Uint16Array(arrival.length)
  for(let i=0;i<edge.length;i++){
    if(pixels.data[i*4]<22 || i%512===0 || i<512) continue
    edge[i]=1+Math.min(edge[i-1],edge[i-512])
  }
  for(let i=edge.length-513;i>=0;i--){
    edge[i]=Math.min(edge[i],edge[i+1]+1,edge[i+512]+1)
  }
  const person=['lab/0','lab/3','classroom/1','classroom/3'].includes(key)

  for(let i=0;i<arrival.length;i++){
    const x=i%512, y=i>>9, d=Math.abs(x-260), light=pixels.data[4*i]/255
    let t
    if(key==='lab/5'){
      // Signals travel left to right, then event ticks settle below.
      t=.34+1.74*x/512+.42*y/512+(y>340?.23:0)
    }else if(key==='lab/7'){
      const angle=Math.atan2(y-256,x-(x<256?130:380))
      t=.4+1.48*((angle+Math.PI*2.5)%(Math.PI*2))/(Math.PI*2)+(x>256?.52:0)
    }else if(key!=='classroom/0'){
      const sweep=person ? y/512 : .68*(1-y/512)+.32*d/260
      const contour=Math.min(1,edge[i]/14)
      t=.32+1.49*sweep+.55*contour+.28*(1-light)+.09*Math.sin(.042*x+.019*y)
    }else if(y>346) t=.42+(404-y)*.004+d*.002
    else if(y>320) t=.66+d*.002
    else if(d>176) t=1.02+(320-y)*.0024
    else if(y<144) t=1.46+(176-d)*.002
    else if(light>.64 && y>174 && y<272) t=1.82+(x-80)*.003
    else t=1.55+.72*(1-Math.min(d/180,1))+.16*Math.sin(.045*x+.075*y)+.16*(1-light)
    t+=rand()*.19+.05*Math.sin(x*.13+y*.18)
    arrival[i]=t=Math.min(2.84,t)
    if(light>.12 && rand()<.14*light){
      const angle=Math.atan2(y-240,x-260)+(rand()-.5)*1.65
      const radius=40+rand()**2*220
      grains.push({x,y,t,dx:radius*Math.cos(angle),dy:radius*Math.sin(angle),
        bend:(rand()-.5)*110,life:.46+rand()*.55,size:.5+rand()**3*1.6})
    }
  }
  return function form(ctx,t){
    for(let i=0;i<arrival.length;i++) pixels.data[4*i+3]=255*smooth((t-arrival[i])/.24)
    paint.putImageData(pixels,0,0)
    ctx.drawImage(layer,0,0)
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=.13+.48*Math.exp(-(((t-3.19)/.19)**2))
    ctx.filter='blur(8px)'
    ctx.drawImage(layer,0,0)
    ctx.filter='none'
    ctx.fillStyle='#ffcf89'
    for(const g of grains){
      const u=(g.t-t)/g.life
      if(u<-.16 || u>1) continue
      const r=Math.max(0,u), arc=Math.sin(Math.PI*r)*g.bend
      const x=g.x+g.dx*r*r+arc*.65, y=g.y+g.dy*r*r-arc
      ctx.globalAlpha=smooth((1-u)*1.8)*smooth((u+.16)*7)*smooth(t/.4)
      ctx.fillRect(x,y,g.size,g.size*.85)
    }
    ctx.restore()
  }
}
