import * as T from 'three'

// Approximate a scalp envelope with supporting planes of the loaded cortex.
// The illustrative contacts do not specify a clinical electrode montage.
function envelope(samples:Float32Array){
 const planes:T.Vector3[]=[]
 for(let i=0;i<196;i++){
  const y=1-2*(i+.5)/196,r=Math.sqrt(1-y*y),a=i*2.399963
  const n=new T.Vector3(Math.sin(a)*r,y,Math.cos(a)*r)
  let limit=0
  for(let j=0;j<samples.length;j+=27){
   limit=Math.max(limit,n.x*samples[j]+n.y*(samples[j+1]-.1)+n.z*samples[j+2])
  }
  planes.push(n.divideScalar(limit+.105))
 }
 return (angle:number,arc:number)=>{
  const d=new T.Vector3(Math.sin(angle)*Math.sin(arc),Math.cos(arc),Math.cos(angle)*Math.sin(arc))
  let max=0
  for(const n of planes)max=Math.max(max,n.dot(d))
  d.multiplyScalar(1/max)
  d.y+=.1
  return d
 }
}

export function decodingCloud(samples:Float32Array,scale:T.IUniform<number>){
 const shell=envelope(samples)
 const xyz:number[]=[],info:number[]=[]
 const tau=Math.PI*2
 function dot(p:T.Vector3,kind:number,u:number,v=0,w=0){
  xyz.push(p.x,p.y,p.z);info.push(kind,u,v,w)
 }
 // Five rows of beadwork linked by meridians, with a raised contact at each hub.
 const rows=[0,.43,.85,1.26,1.64]
 for(let k=0;k<16;k++){
  const a=tau*k/16
  for(let j=1;j<94;j++)dot(shell(a,1.64*j/94),0,j/94,k/16)
 }
 rows.forEach((arc,row)=>{
  const count=[1,8,16,16,16][row]
  const beads=Math.round(390*Math.sin(arc))
  for(let j=0;j<beads;j++)dot(shell(tau*j/beads,arc),0,arc/1.64,j/beads)
  for(let k=0;k<count;k++){
   const angle=tau*k/count
   const hub=shell(angle,arc)
   const n=hub.clone().normalize()
   const e=new T.Vector3(Math.cos(angle),0,-Math.sin(angle))
   const f=n.clone().cross(e)
   dot(hub,1,arc/1.64,k/count)
   for(let j=0;j<32;j++){
    const p=hub.clone().addScaledVector(e,.079*Math.cos(tau*j/32)).addScaledVector(f,.079*Math.sin(tau*j/32))
    dot(p,2,arc/1.64,k/count)
   }
  }
 })
 // Traces run around the hemisphere. A travelling window attenuates noise.
 for(let row=0;row<4;row++){
  for(let j=0;j<960;j++){
   const u=j/960
   const p=shell(-tau*u,.82+.245*row).multiplyScalar(1.065)
   dot(p,3,u,row)
  }
 }
 // A schematic decoder, anchored to the near hemisphere and rotated with it.
 const layers=[7,5,3,2].map((count,i)=>Array.from({length:count},(_,j)=>
  new T.Vector3(-1.64+.18*Math.abs(i-1.5),.16+(j-(count-1)/2)*[.235,.30,.44,.58][i],-1.11+.74*i)))
 layers.forEach((layer,i)=>layer.forEach((p,j)=>{
  dot(p,4,i/3,j,i===3&&j===1?1:0)
  if(!i)return
  layers[i-1].forEach((from,k)=>{
   for(let b=0;b<94;b++){
    const u=b/94
    const point=from.clone().lerp(p,u)
    point.x-=.08*Math.sin(Math.PI*u)
    dot(point,5,(i-1+u)/3,(k+j)%3,i===3&&j===1?1:0)
   }
  })
 }))
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geometry.setAttribute('info',new T.Float32BufferAttribute(info,4))
 const uniforms={scale,time:{value:0},stage:{value:0},intro:{value:0}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec4 info;
   uniform float scale,time,stage,intro;
   varying vec3 tint;
   varying float power,hub;
   void main(){
    vec3 p=position;
    float kind=info.x,u=info.y,v=info.z;
    vec3 blue=vec3(.14,.68,1.),mint=vec3(.2,1.,.86),gold=vec3(1.,.56,.22);
    float size=4.;
    tint=blue;
    hub=0.;
    power=0.;
    if(kind<2.5 && stage<3.5){
     float arrive=smoothstep(0.,.34,intro-.64*u);
     if(stage>1.5)arrive=1.;
     p*=1.+.23*(1.-arrive);
     p.y+=.28*(1.-arrive);
     float flow=exp(-22.*abs(fract(u*.85-time*.45+v*.33)-.5));
     tint=mix(blue,mint,flow);
     power=(.66+.34*flow)*arrive;
     size=4.4+flow*3.;
     if(kind>.5){
      hub=kind<1.5?1.:0.;
      tint=mix(mint,gold,.5+.5*sin(v*12.+u*7.+time*2.8));
      size=mix(3.5,26.+flow*12.,hub);
      power=arrive;
     }
     if(stage>1.5)power*=mix(1.,stage<2.5?.18:.08,intro);
    }else if(kind==3. && stage==2.){
     float t=u*140.+v*3.-time*3.;
     float head=fract(time*.16);
     float window=fract(u*2.-head);
     float raw=smoothstep(.48,.53,window);
     p.y+=.046*sin(t)+.023*sin(t*2.6)+raw*.032*sin(4.2*t);
     tint=mix(mint,gold,raw);
     float peak=exp(-100.*abs(window-.5));
     power=intro*(.72+.28*peak);
     size=4.9+peak*8.;
    }else if((kind==4.||kind==5.) && stage==3.){
     float pulse=exp(-16.*abs(u-fract(time*.46+.07*v)*1.4+.16));
     bool node=kind==4.;
     hub=node?1.:0.;
     tint=mix(mix(blue,mint,u),gold,info.w);
     power=smoothstep(0.,.3,intro-.68*u)*(node?1.:.34+.85*pulse+.26*info.w);
     size=node?26.+pulse*18.+info.w*14.:4.1+5.*pulse;
    }
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=max(1.,size*scale);
    if(power<.002)gl_Position=vec4(2.,2.,2.,1.);
   }`,
  fragmentShader:`
   varying vec3 tint;
   varying float power,hub;
   void main(){
    float r=length(gl_PointCoord-.5);
    if(r>.5)discard;
    float core=1.-smoothstep(.05,.135,r);
    float glow=exp(-17.*r*r)+hub*core;
    gl_FragColor=vec4(mix(tint,vec3(1.),hub*core*.84),power*glow);
   }`
 })
 const cloud=new T.Points(geometry,material)
 cloud.frustumCulled=false
 cloud.renderOrder=5
 return {cloud,uniforms,dispose(){geometry.dispose();material.dispose()}}
}
