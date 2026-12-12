import {roadCenter,roadHalfWidth,coneOffset,type Drive} from './driving'

/** Perspective projection shared by asphalt, markings, roadside objects and cones. */
export function paintRace(ctx:CanvasRenderingContext2D, car:Drive, w:number, h:number,sky:HTMLCanvasElement) {
  const horizon=h*.39,ground=h*.51,focal=w*.068
  ctx.drawImage(sky,0,0,w,h)
  function poly(color:string, points:number[][]) {
    ctx.fillStyle=color;ctx.beginPath()
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
    ctx.closePath();ctx.fill()
  }
  ctx.fillStyle='#030a17';ctx.fillRect(0,horizon,w,h-horizon)
  function project(z:number,offset:number) {
    const scale=9/(z+9)
    return [w/2+(roadCenter(car.distance+z)+offset-car.x)*focal*scale,horizon+ground*scale]
  }
  // Place the stripes in world space so their cadence conveys actual vehicle speed.
  const step=2, first=Math.floor(car.distance/step)*step
  for(let i=100;i>=-1;i--){
    const near=first+i*step-car.distance, far=near+step
    if(far<=-1.4)continue
    const z=Math.max(-1.4,near)
    const stripe=Math.floor((first+i*step)/6)%2===0
    const band=(lo:number,hi:number,color:string)=>poly(color,[project(far,lo),project(far,hi),project(z,hi),project(z,lo)])
    band(-roadHalfWidth,roadHalfWidth,stripe?'#0b162a':'#0d1a2e')
    for(const side of [-1,1]){
      band(side*roadHalfWidth,side*(roadHalfWidth+.36),stripe?'#61e9ff':'#016bb3')
    }
    if(stripe)band(-.055,.055,'#83b4cb')
  }
  const firstPost=Math.floor(car.distance/16)
  for(let i=firstPost+12;i>=firstPost;i--){
    const z=i*16-car.distance
    if(z<0)continue
    const size=focal*9/(z+9)
    for(const side of [-1,1]){
      const [x,y]=project(z,side*8.8)
      ctx.fillStyle='#40cdff';ctx.fillRect(x-size*.06,y-size*1.2,size*.12,size*1.2)
      if(i%4===1){
        ctx.strokeStyle='#83e8ff';ctx.lineWidth=Math.max(1,size*.07)
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-size*4.1)
        ctx.lineTo(x-side*size*2.6,y-size*5.1);ctx.stroke()
      }
    }
    if(i>0&&i%5===0&&car.lastHit!==i/5){
      const [x,y]=project(z,coneOffset(i/5))
      poly('#ff9458',[[x-size*.27,y],[x,y-size*.88],[x+size*.27,y]])
      ctx.fillStyle='#fff1d5';ctx.fillRect(x-size*.13,y-size*.44,size*.26,size*.12)
    }
  }
  ctx.save()
  ctx.translate(w*.5,h*.88)
  const scale=Math.min(w*.0026,h*.0048)
  ctx.scale(scale,scale)
  const glow=ctx.createRadialGradient(0,-4,12,0,-4,52)
  glow.addColorStop(0,'#020715');glow.addColorStop(.47,'#035382');glow.addColorStop(1,'#188aff00')
  ctx.fillStyle=glow;ctx.beginPath();ctx.ellipse(0,-4,52,16,0,0,Math.PI*2);ctx.fill()
  // +Z is the nose, away from the chase camera. Rotate in the ground plane;
  // rotating the canvas only rolls the car and leaves its nose pointing ahead.
  type Vertex = [number,number,number]
  const sin=Math.sin(car.heading), cos=Math.cos(car.heading)
  const faces:{color:string,points:Vertex[]}[]=[]
  const face=(color:string,points:Vertex[])=>faces.push({color,points})
  function box(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,color:string){
    face(color,[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]])
    face(color,[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]])
    face(color,[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]])
    face(color,[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]])
    face(color,[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]])
  }
  for(const x of [-32,25]) for(const z of [-24,18]) box(x,x+7,0,13,z,z+12,'#171d26')
  box(-29,29,6,19,-31,36,'#628fb3')
  face('#a0caff',[[-29,19,-31],[29,19,-31],[29,19,36],[-29,19,36]])
  // Cabin, rear window and long front hood make the direction unambiguous.
  face('#071120',[[-25,19,-17],[25,19,-17],[20,35,-8],[-20,35,-8]])
  face('#89b6c5',[[-20,35,10],[20,35,10],[25,19,22],[-25,19,22]])
  face('#abcdf0',[[-20,35,-8],[20,35,-8],[20,35,10],[-20,35,10]])
  for(const side of [-1,1]) face('#344e5d',[[side*25,19,-17],[side*25,19,22],[side*20,35,10],[side*20,35,-8]])
  face('#071322',[[-31,22,-28],[31,22,-28],[31,25,-28],[-31,25,-28]])
  for(const x of [-25,14]){
    face('#ff3434',[[x,11,-31.7],[x+11,11,-31.7],[x+11,16,-31.7],[x,16,-31.7]])
    face('#fff3c4',[[x,11,36.1],[x+11,11,36.1],[x+11,16,36.1],[x,16,36.1]])
  }
  face('#26303b',[[-25,7,-31.2],[25,7,-31.2],[25,10,-31.2],[-25,10,-31.2]])
  const depth=([x,y,z]:Vertex)=>-x*sin+z*cos-y*.55
  faces.sort((a,b)=>b.points.reduce((s,p)=>s+depth(p),0)/b.points.length-a.points.reduce((s,p)=>s+depth(p),0)/a.points.length)
  for(const {color,points} of faces) poly(color,points.map(([x,y,z])=>[
    x*cos+z*sin,-y-(-x*sin+z*cos)*.55-14
  ]))
  ctx.restore()
}
