export type CoverPart={points:Float32Array;normals:Int8Array;fold:Uint8Array}
const tau=2*Math.PI
const {sin,cos,exp,pow}=Math
export const inks:Record<string,string>={rest:'#47e3ed',mi:'#ae8aff',ssvep:'#54adff',erp:'#ff91b6',lab:'#49dfb0',k12:'#ffb85c',workbuddy:'#54e1ee'}

// Draw each cover once. The highlights and pointer response use the cached picture.
export function draw(canvas:HTMLCanvasElement|OffscreenCanvas,media:string,parts?:CoverPart[]){
 const context=canvas.getContext('2d')
 if(!context)throw Error('2D canvas unavailable')
 const c=context
 const ink=inks[media]??'#94dbff'
 let seed=349
 const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
 const noise=()=>(rand()+rand()+rand()-1.5)
 c.setTransform(2,0,0,2,450,210)
 c.clearRect(-225,-105,450,210)
 c.globalCompositeOperation='lighter'
 function dot(x:number,y:number,a:number,size=.55,paint=ink){
  c.globalAlpha=Math.min(1,Math.max(0,a))
  c.fillStyle=paint
  c.fillRect(x-size/2,y-size/2,size,size)
 }
 function glow(x:number,y:number,r:number,alpha:number,paint=ink){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,paint);g.addColorStop(.24,paint+'70');g.addColorStop(1,paint+'00')
  c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function star(x:number,y:number,r=1){
  glow(x,y,12*r,.55);glow(x,y,4*r,.9)
  c.fillStyle='#edfbff';c.globalAlpha=.98
  c.beginPath();c.arc(x,y,r,0,tau);c.fill()
 }
 function line(points:number[][],alpha:number,w=.4,paint=ink){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.globalAlpha=alpha;c.lineWidth=w;c.strokeStyle=paint;c.stroke()
 }
 function orbit(x:number,y:number,rx:number,ry:number,tilt:number,a:number,from=0,to=tau){
  c.beginPath();c.ellipse(x,y,rx,ry,tilt,from,to)
  c.globalAlpha=a;c.lineWidth=.45;c.strokeStyle=ink;c.stroke()
 }
 glow(0,0,104,.115)
 for(let i=0;i<1250;i++)dot(noise()*140,noise()*71,rand()**5*.65,rand()*.93+.22)
 if(media==='rest'||media==='erp'||!inks[media]){
  const rest=media!=='erp'
  // Folded ribbons of alpha activity and time-locked peaks.
  const wave=(x:number,v:number)=>{
   if(rest)return (sin(x*.041+v*3.7)*30+sin(x*.019-v*2.8)*16+sin(x*.072+v*5)*5)*(.9+.1*cos(x*.05))+v*14
   const t=x-44*v+12
   const peak=(center:number,s:number)=>exp(-(((t-center)/s)**2))
   return v*28+16*peak(-50,14)-64*peak(-14,12)+35*peak(15,16)-24*peak(56,26)+4*sin(.08*t+v)
  }
  for(let j=0;j<=55;j++){
   const v=j/55-.5,points=[]
   for(let i=0;i<=320;i++){
    const x=(i-160)*1.34,y=wave(x,v),fade=pow(cos(x/430*Math.PI),1.5)
    points.push([x,y])
    dot(x,y+noise()*.32,fade*(.24+.67*rand()),.45+rand()*.63)
    if(rand()<.35)dot(x+noise()*4,y+noise()*15,fade*rand()*.7,.6+rand()*.65)
   }
   line(points,j%11===0?.26:.09,j%11===0?.55:.32)
  }
  for(const x of rest?[-103,-43,48,107]:[-61,-14,3,48]){
   const y=wave(x,.08)
   star(x,y,1);glow(x,y,27,.16)
  }
 }else if(media==='mi'&&parts){
  // Project the same anatomy used by the atlas, keeping a shallow luminous surface layer.
  const depth=new Float32Array(450*210).fill(-Infinity)
  const cloud:number[]=[]
  for(const {points,normals,fold} of parts){
   for(let i=0;i<points.length;i+=3){
    const x=points[i],y=points[i+1],z=points[i+2]
    const u=(-.93*z+.37*x)*50,v=(-y+.13*x)*50+5,d=.93*x+.37*z+.13*y
    const key=Math.round(u+225)+450*Math.round(v+105)
    depth[key]=Math.max(depth[key],d)
    const facing=(.93*normals[i]+.37*normals[i+2]+.13*normals[i+1])/127
    const grazing=pow(1-Math.min(1,Math.abs(facing)),2)
    const light=(.21+1.2*grazing+.45*Math.max(0,normals[i+1]/127))*(.25+fold[i/3]/255)
    cloud.push(u,v,d,key,light)
   }
  }
  for(let i=0;i<cloud.length;i+=5){
   const x=cloud[i],y=cloud[i+1],d=cloud[i+2],k=cloud[i+3]
   const a=exp((d-depth[k])*15)*(.06+.88*rand()**3)*cloud[i+4]
   if(a>.015)dot(x,y,a,.42+rand()*.82)
  }
  for(const [x,y,r] of [[-14,-42,2.2],[12,-26,1.4],[-37,-19,1.6],[28,-51,1.1]]){
   star(x,y,r);glow(x,y,22,.23)
   for(let i=0;i<130;i++)dot(x+noise()*22,y+noise()*15,rand()*.85,.84)
  }
  orbit(0,-7,133,36,-.29,.3,.32,3.58)
  orbit(0,-7,137,40,-.29,.22,3.6,5.39)
  star(-111,3,.95);star(110,-20,.85)
 }else if(media==='ssvep'){
  for(let i=0;i<960;i++){
   const a=rand()*tau,r0=21+rand()*5,length=23+rand()*29
   const a0=rand()**2
   const points=[]
   for(let j=0;j<=32;j++){
    const r=r0+j/32*length,theta=a+.057*sin(j/12+a*4)+.012*sin(j*.38)
    const x=r*cos(theta),y=r*sin(theta)
    points.push([x,y])
    dot(x,y,rand()*.9*a0,.72)
   }
   line(points,.17*a0,.38)
  }
  for(let i=0;i<4;i++)orbit(0,0,22+i*14,22+i*14,0,.34)
  for(let i=0;i<170;i++){
   const a=tau*i/170,r=70
   line([[r*cos(a),r*sin(a)],[(r+(i%5?1:4))*cos(a),(r+(i%5?1:4))*sin(a)]],.72)
  }
  for(const sign of [-1,1]){
   for(let i=0;i<3600;i++){
    const t=rand(),x=260*t-130,y=sign*sin(Math.PI*t)*54
    dot(x,y+noise()*4,.38*rand(),.75)
   }
   star(sign*130,0,1)
  }
  star(0,0,1.7);glow(0,0,18,.27)
  star(53,-30,1.2)
 }else if(media==='lab'){
  // A tilted scalp array with meridians, electrode rings and recorded channels.
  function cap(a:number,b:number){
   const x=cos(a)*sin(b),y=-cos(b),z=sin(a)*sin(b)
   return [89*x+13*y,64*y-29*z+16,z]
  }
  for(let j=0;j<15;j++){
   for(let i=0;i<=410;i++){
    const [x,y,z]=cap(tau*i/410,j*.105+.05)
    dot(x,y,.29+z*.22,.64)
   }
  }
  for(let i=0;i<28;i++){
   const a=i*tau/28,points=[]
   for(let j=0;j<=145;j++){
    const [x,y,z]=cap(a,j/92)
    points.push([x,y])
    dot(x+noise()*2,y+noise()*2,.28*rand()*(1+z),.85)
   }
   line(points,.38+.23*sin(a))
  }
  for(const [b,n] of [[0,1],[.42,6],[.85,10],[1.26,14],[1.56,16]]){
   for(let i=0;i<n;i++){
    const a=tau*i/n,[x,y,z]=cap(a,b)
    if(z<-.38&&b>.45)continue
    orbit(x,y,3.6,2.9,0,.82);star(x,y,1.15)
   }
  }
  for(let j=0;j<7;j++){
   const points=[]
   for(let i=0;i<=180;i++){
    const t=i/180
    points.push([66+t*135,31+sin(t*6.6)*21-t*(50+j*6)+j*4+sin(t*43)*t**3*7])
   }
   line(points,.44-j*.048)
  }
  orbit(0,18,113,41,0,.36,0,Math.PI)
  orbit(0,18,91,29,0,.52,.12,Math.PI-.05)
  for(let i=0;i<530;i++){
   const a=rand()*tau
   dot(cos(a)*92+noise()*2,sin(a)*31+19+noise()*2,rand()*.73,.95)
  }
 }else if(media==='workbuddy'){
  for(let i=0;i<3;i++){
   const w=i*1.7
   line([[-96-w,-64-w],[106+w,-64-w],[106+w,46+w],[-96-w,46+w],[-96-w,-64-w]],.9-i*.32,.8)
  }
  line([[-12,50],[-17,68],[27,68],[22,50]],.68,1)
  line([[-53,69],[63,69]],.84,1)
  for(let i=0;i<24;i++){
   const wave=Array.from({length:320},(_,j)=>{
    const x=j*.88-197
    const y=sin(j*.115+i*.095)*exp(-((x+90)**2)/3300)*(12+22*sin(i*.28))+sin(j*.024+i*.2)*6
    if(rand()<.23)dot(x,y+noise()*6,.8)
    return [x,y-8]
   })
   line(wave,.18,.55)
  }
  for(const x of [-45,5,55]){star(x,-8,1.8);orbit(x,-8,12,12,0,.7)}
  glow(55,-8,46,.45)
  line([[57,0],[68,44],[76,31],[91,49],[100,42],[84,24],[100,21],[57,0]],1,1.7,'#e8fcff')
  for(const x of [-96,106])for(const y of [-64,46])star(x,y,1)
 }else if(media==='k12'){
  for(const sign of [-1,1]){
   for(let i=0;i<26;i++){
    const v=i/25,points=[]
    for(let j=0;j<=200;j++){
     const t=j/200,x=sign*(t*(91+18*v)+15*sin(t*Math.PI))
     const y=52+v*6-70*t+v*t*48-21*sin(t*Math.PI)
     points.push([x,y]);dot(x,y+noise()*.7,rand()*.69,.72)
     if(rand()<.12)dot(x,y-rand()**3*72,rand()*.77,.88)
    }
    line(points,.21)
   }
  }
  const nodes=[[-65,-26],[-35,-44],[-17,-20],[13,-54],[39,-26],[70,-42],[13,-4],[-3,11]]
  for(const [i,j] of [[0,1],[1,2],[2,3],[3,4],[4,5],[4,6],[2,6],[2,7],[6,7],[1,3]])line([nodes[i],nodes[j]],.56)
  for(const [x,y] of nodes)star(x,y,1+rand()*.8)
  glow(0,43,42,.32)
 }
 c.globalAlpha=1
 // A small bloom pass picks up only the bright ridges.
 c.save();c.resetTransform();c.filter='blur(5px)';c.globalAlpha=.53;c.drawImage(canvas,0,0);c.restore()
}
