import {roadCenter,roadHalfWidth,coneOffset,type Drive} from './driving'

/** Perspective projection shared by asphalt, markings, roadside objects and cones. */
export function paintRace(ctx:CanvasRenderingContext2D, car:Drive, w:number, h:number) {
  const horizon=h*.29, ground=h*.61, focal=w*.068
  const sky=ctx.createLinearGradient(0,0,0,horizon)
  sky.addColorStop(0,'#3e6388');sky.addColorStop(.76,'#e2b7ac');sky.addColorStop(1,'#ffdca5')
  ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  function poly(color:string, points:number[][]) {
    ctx.fillStyle=color;ctx.beginPath()
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y))
    ctx.closePath();ctx.fill()
  }
  ctx.fillStyle='#ffe1a2';ctx.beginPath();ctx.arc(w*.72,h*.17,h*.053,0,2*Math.PI);ctx.fill()
  for(const [layer,color] of ['#8b8696','#556e79','#405d65'].entries()){
    const points=[[0,horizon+3]]
    for(let i=0;i<=90;i++){
      const x=i/90, angle=x*13+layer*4+car.x*.02
      points.push([w*x,horizon-h*(.065+.034*Math.sin(angle)+.024*Math.sin(angle*2.7)+.013*Math.cos(angle*5.1))*(1-layer*.24)])
    }
    points.push([w,horizon+3]);poly(color,points)
  }
  ctx.fillStyle='#637766';ctx.fillRect(0,horizon,w,h-horizon)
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
    band(-roadHalfWidth,roadHalfWidth,stripe?'#39414c':'#3a424d')
    for(const side of [-1,1]){
      band(side*roadHalfWidth,side*(roadHalfWidth+.36),stripe?'#e3daca':'#ae5c55')
    }
    if(stripe)band(-.055,.055,'#d8d7ca')
  }
  const firstPost=Math.floor(car.distance/16)
  for(let i=firstPost+12;i>=firstPost;i--){
    const z=i*16-car.distance
    if(z<0)continue
    const size=focal*9/(z+9)
    for(const side of [-1,1]){
      const [x,y]=project(z,side*(6.7+(i%3)*.9))
      ctx.fillStyle='#524c40';ctx.fillRect(x-size*.09,y-size*.5,size*.18,size*.5)
      poly('#304a49',[[x-size*.7,y-size*.32],[x,y-size*2.7],[x+size*.7,y-size*.32]])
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
  ctx.fillStyle='#191e2a88';ctx.beginPath();ctx.ellipse(0,4,46,9,0,0,7);ctx.fill()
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
  box(-29,29,6,19,-31,36,'#bb4935')
  face('#e8774c',[[-29,19,-31],[29,19,-31],[29,19,36],[-29,19,36]])
  // Cabin, rear window and long front hood make the direction unambiguous.
  face('#273e51',[[-25,19,-17],[25,19,-17],[20,35,-8],[-20,35,-8]])
  face('#89b6c5',[[-20,35,10],[20,35,10],[25,19,22],[-25,19,22]])
  face('#de6945',[[-20,35,-8],[20,35,-8],[20,35,10],[-20,35,10]])
  for(const side of [-1,1]) face('#344e5d',[[side*25,19,-17],[side*25,19,22],[side*20,35,10],[side*20,35,-8]])
  for(const x of [-25,14]){
    face('#ff3434',[[x,11,-31.1],[x+11,11,-31.1],[x+11,16,-31.1],[x,16,-31.1]])
    face('#fff3c4',[[x,11,36.1],[x+11,11,36.1],[x+11,16,36.1],[x,16,36.1]])
  }
  face('#26303b',[[-25,7,-31.2],[25,7,-31.2],[25,10,-31.2],[-25,10,-31.2]])
  const depth=([x,y,z]:Vertex)=>-x*sin+z*cos+y*.55
  faces.sort((a,b)=>b.points.reduce((s,p)=>s+depth(p),0)/b.points.length-a.points.reduce((s,p)=>s+depth(p),0)/a.points.length)
  for(const {color,points} of faces) poly(color,points.map(([x,y,z])=>[
    x*cos+z*sin,-y-(-x*sin+z*cos)*.55-14
  ]))
  ctx.restore()
}
