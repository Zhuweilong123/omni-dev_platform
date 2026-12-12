// The Obsidian camera, signal and branches share one seekable timeline.
export function createEntrance(T,scene,path,frameAt,U){
 const V=(...v)=>new T.Vector3(...v),smooth=T.MathUtils.smoothstep
 // Keep the tunnel and final camera move at their original speeds.
 // Spend 5.22 seconds in the fan, including a half-second coast at full reach.
 function advance(progress,seconds){
  const before=.49,after=.825,duration=5.22
  const stretch=duration-(after-before)*12
  const time=progress*12+stretch*T.MathUtils.clamp((progress-before)/(after-before),0,1)+seconds
  const elapsed=time-before*12
  if(elapsed<0)return time/12
  if(elapsed<duration)return before+elapsed*(after-before)/duration
  return Math.min(1,(time-stretch)/12)
 }
 const tau=2*Math.PI
 let seed=713
 function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
 const uniforms={...U,head:{value:0},alpha:{value:0}}
 const trail=new T.Group(),cell=new T.Group()
 cell.position.copy(path.getPointAt(1))
 scene.add(trail,cell)

 // Several fine filaments share a bend but drift apart at the crests.
 const wires=[],meta=[],dust=[],data=[]
 const frames=Array.from({length:321},(_,i)=>frameAt(i/320))
 for(let bundle=0;bundle<9;bundle++){
  for(let strand=0;strand<7;strand++){
   const phase=random()*tau,shade=random(),strength=strand===0?1:.12+.26*random()
   let prev
   frames.forEach(({p,n,b},i)=>{
    const u=i/320,theta=tau*bundle/9+u*3.3+.24*Math.sin(u*15+bundle)
    const a=theta+.064*Math.sin(u*22+phase)+.025*strand
    const r=2.5+.45*Math.cos(17*u+bundle)+.11*Math.sin(32*u+phase)+.075*strand
    const v=p.clone().addScaledVector(n,r*Math.cos(a)).addScaledVector(b,r*Math.sin(a))
    if(prev){
     wires.push(prev.x,prev.y,prev.z,v.x,v.y,v.z)
     meta.push((i-1)/320,shade,strength,u,shade,strength)
    }
    if(random()<.21){
     dust.push(v.x+random()*.12,v.y+random()*.12,v.z)
     data.push(u,shade,random())
    }
    prev=v
   })
  }
 }
 function flow(points,positions,extras){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('flow',new T.Float32BufferAttribute(extras,3))
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`attribute vec3 flow;varying vec3 tint;varying float power;
    uniform float uP,uT,uPix,head;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     float d=-p.z;
     float t=flow.x-head;
     float pulse=pow(.5+.5*cos(t*44.+flow.y*1.3+uT*.85),14.);
     float crest=exp(-t*t*950.);
     power=smoothstep(.3,2.6,d)*exp(-max(0.,d)*.05)*(1.-smoothstep(.316,.426,uP));
     power*=mix(.38,1.,smoothstep(.015,.09,uP))*flow.z*(.27+.86*pulse+1.7*crest);
     tint=mix(vec3(.08,.25,.79),vec3(.18,.84,1.),flow.y);
     tint+=vec3(.54,.65,.7)*crest;
     gl_Position=projectionMatrix*p;
     gl_PointSize=min(14.,uPix*(1.+flow.z*9.)/max(.5,d*.35));
    }`,
   fragmentShader:`varying vec3 tint;varying float power;
    void main(){
     float a=power;
     ${points?'vec2 d=gl_PointCoord-.5;a*=exp(-17.*dot(d,d))*1.5;':''}
     gl_FragColor=vec4(tint,a);
    }`})
  trail.add(points?new T.Points(g,m):new T.LineSegments(g,m))
 }
 flow(false,wires,meta);flow(true,dust,data)

 // The soma and its arbors use the same lighting and one continuous radial pulse.
 const positions=[],indices=[],sparkles=[],seeds=[]
 function append(g,density){
  const base=positions.length/3,pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
   positions.push(x,y,z)
   if(random()<density){sparkles.push(x,y,z);seeds.push(random())}
  }
  for(const index of g.index.array)indices.push(index+base)
  g.dispose()
 }
 const arms=[.29,1.62,2.64,3.85,5.14]
 const soma=new T.SphereGeometry(1,176,96)
 const xyz=soma.attributes.position
 for(let i=0;i<xyz.count;i++){
  const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i),a=Math.atan2(y,x)
  let r=.282+.016*Math.sin(3*a+.5)*(1-z*z)
  for(const angle of arms){
   const align=x*Math.cos(angle)+y*Math.sin(angle)
   r+=.355/(1.+83.*(1.-align))
  }
  xyz.setXYZ(i,x*r,y*r,z*r*.93)
 }
 append(soma,.11)
 function branch(start,angle,length,width,level,turn,tilt){
  const main=level===2,points=[]
  for(let i=0;i<=8;i++){
   const u=i/8,bend=main?smooth(u,.13,.38):1
   const side=bend*turn*length*(.11*Math.sin(tau*u)*Math.sin(Math.PI*u)+.17*u*u)
   const forward=length*u
   points.push(start.clone().add(V(forward*Math.cos(angle)-side*Math.sin(angle),
    forward*Math.sin(angle)+side*Math.cos(angle),bend*(tilt*u+.08*length*Math.sin(5*u)*u))))
  }
  const curve=new T.CatmullRomCurve3(points),steps=main?84:36,sides=main?18:8
  const tube=new T.TubeGeometry(curve,steps,width,sides,false)
  const pos=tube.attributes.position,vertex=V()
  const taper=t=>(1-t)**.72*(.96-.24*t)*(.94+.06*Math.cos(t*16))
  for(let i=0;i<=steps;i++){
   const t=i/steps,c=curve.getPointAt(t)
   for(let j=0;j<=sides;j++){
    const k=i*(sides+1)+j
    vertex.fromBufferAttribute(pos,k).sub(c).multiplyScalar(taper(t)).add(c)
    pos.setXYZ(k,vertex.x,vertex.y,vertex.z)
   }
  }
  append(tube,main?.48:.26)
  if(level===0)return
  for(const [j,t] of (main?[.26,.5,.73]:[.42,.71]).entries()){
   const v=curve.getTangentAt(t),sign=j%2?turn:-turn
   branch(curve.getPointAt(t),Math.atan2(v.y,v.x)+sign*(.53+random()*.52),
    length*(.31+.19*random()),width*taper(t)*.56,level-1,-sign,(random()-.5)*length*.48)
  }
 }
 arms.forEach((angle,i)=>{
  const start=V(.265*Math.cos(angle),.265*Math.sin(angle),0)
  branch(start,angle,[2.66,2.14,2.96,2.48,2.88][i],.088,2,i%2?-1:1,[.8,-.51,.32,-.83,.17][i])
 })
 const shell=new T.BufferGeometry()
 shell.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 shell.setIndex(indices);shell.computeVertexNormals()
 const vertex=`
  uniform float uP,uPix;
  varying float rim,dist,pulse,shade;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   vec3 n=normalize(normalMatrix*normal);
   rim=pow(1.-min(1.,abs(dot(n,normalize(-p.xyz)))),2.);
   shade=max(0.,dot(n,normalize(vec3(-.4,.7,.5))));
   dist=length(position);
   float wave=(uP-.366)*30.-dist;
   pulse=exp(-wave*wave*6.);
   gl_Position=projectionMatrix*p;
  }`
 const membrane=new T.ShaderMaterial({uniforms,vertexShader:vertex,transparent:true,depthWrite:true,
  fragmentShader:`uniform float alpha,uP;varying float rim,dist,pulse,shade;
   void main(){
    float excitation=smoothstep(-.35,.25,(uP-.366)*30.-dist);
    vec3 base=vec3(.008,.014,.028)+vec3(.065,.105,.16)*shade;
    vec3 edge=mix(vec3(.13,.4,.74),vec3(.24,.92,1.),excitation);
    vec3 color=base+edge*(rim*.92+.024+.085*shade)+vec3(.44,.87,1.)*pulse*(.32+rim);
    color+=vec3(.03,.13,.36)*exp(-dist*dist*12.);
    gl_FragColor=vec4(color,alpha);
   }`})
 const body=new T.Mesh(shell,membrane)
 cell.add(body)
 const grains=new T.BufferGeometry()
 grains.setAttribute('position',new T.Float32BufferAttribute(sparkles,3))
 grains.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
 const shimmer=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float seed;uniform float uP,uT,uPix;varying float energy;
   void main(){
    float d=(uP-.366)*30.-length(position);
    vec4 p=modelViewMatrix*vec4(position*1.008,1.);
    energy=(.22+.5*seed+exp(-d*d*5.))*(.75+.25*sin(seed*61.+uT*3.));
    gl_Position=projectionMatrix*p;
    gl_PointSize=uPix*min(9.,(1.2+seed*2.5)*4.5/max(.5,-p.z));
   }`,
  fragmentShader:`uniform float alpha;varying float energy;void main(){
   vec2 q=gl_PointCoord-.5;
   gl_FragColor=vec4(.46,.92,1.,energy*exp(-16.*dot(q,q))*alpha);
  }`})
 const flecks=new T.Points(grains,shimmer)
 flecks.renderOrder=2;cell.add(flecks)
 function update(p,cam,look,beacon){
  const cruise=smooth(p,0,.415),dock=smooth(p,.325,.52)
  const u=.908*cruise+.092*dock
  const head=Math.min(1,u+.124-.065*smooth(p,.24,.4))
  uniforms.head.value=head
  trail.visible=p<.426
  uniforms.alpha.value=smooth(p,.285,.38)*(1-smooth(p,.44,.482))
  cell.visible=uniforms.alpha.value>.001
  cell.rotation.z=.32*(1-smooth(p,.28,.5))
  cam.copy(path.getPointAt(u))
  const exit=smooth(p,.433,.564)
  cam.x*=1-smooth(p,.36,.49)
  cam.y*=1-smooth(p,.36,.49)
  cam.z-=exit*2.8
  look.copy(path.getPointAt(Math.min(1,u+.12))).lerp(V(0,0,0),smooth(p,.36,.48))
  beacon.position.copy(path.getPointAt(head))
  beacon.position.z-=12*smooth(p,.43,.592)
  beacon.position.x*=1-smooth(p,.35,.415)
  const size=beacon.position.distanceTo(cam)
  const ignition=1-.63*smooth(p,.487,.503)+.52*smooth(p,.503,.522)
  beacon.scale.setScalar(Math.max(.02,size*(.24+.11*smooth(p,.3,.41)+.38*Math.exp(-(((p-.49)/.028)**2)))*ignition))
  beacon.material.uniforms.uGlow.value=(1.18+.22*Math.sin(U.uT.value*3.4))*(1-smooth(p,.519,.655))
  beacon.visible=p<.655
 }
 return {update,advance}
}
