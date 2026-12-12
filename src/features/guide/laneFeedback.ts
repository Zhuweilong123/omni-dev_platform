import * as T from 'three'

export const commands=[
 {code:'LEFT',label:'左移',symbol:'←',confidence:94.2},
 {code:'RIGHT',label:'右移',symbol:'→',confidence:93.5},
 {code:'JUMP',label:'跳跃',symbol:'↑',confidence:96.8},
 {code:'BOOST',label:'加速',symbol:'»',confidence:91.7},
 {code:'BRAKE',label:'刹车',symbol:'Ⅱ',confidence:95.1}
] as const
export type FeedbackCommand=typeof commands[number]['code']

export function feedbackMotion(code:FeedbackCommand,seconds:number){
 const t=Math.max(0,seconds-.2)
 const rise=T.MathUtils.smootherstep(t,0,.63)
 const reset=T.MathUtils.smootherstep(t,1.23,2.05)
 const envelope=rise*(1-reset)
 const direction=code==='LEFT'?-1:code==='RIGHT'?1:0
 const turn=direction*4*(rise*(1-rise)-reset*(1-reset))
 const flight=T.MathUtils.clamp((t-.22)/.93,0,1)
 const load=Math.sin(Math.PI*T.MathUtils.clamp(t/.22,0,1))
 const rebound=Math.sin(Math.PI*T.MathUtils.clamp((t-1.15)/.35,0,1))
 const jump=code==='JUMP'
 const lift=jump?5.65*flight*(1-flight)-.1*load-.085*rebound:0
 const boost=code==='BOOST'?envelope:0
 const brake=code==='BRAKE'?T.MathUtils.smootherstep(t,0,.42)*(1-reset):0
 const tilt=jump?.28*Math.sin(2*Math.PI*flight)+.04*load:.09*boost-.14*brake*(1-rise)
 return {x:direction*.94*envelope,turn,lift,tilt,boost,brake,speed:(.65+3.7*boost)*(1-brake)}
}

// A single particle vehicle is shared by the feedback and project chapters.
export function laneFeedback(group:T.Group,vehicle:T.Points){
 const geometry=new T.BufferGeometry()
 const positions:number[]=[]
 const samples=140
 for(let i=0;i<11;i++){
  for(let j=0;j<samples;j++)positions.push(i,j/samples,0)
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 const uniforms={brake:{value:0},boost:{value:0},time:{value:0},opacity:{value:0},size:{value:1}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   uniform float time,opacity,size,boost,brake;
   varying float alpha;
   void main(){
    float i=position.x,u=position.y;
    float seed=fract(i*.618+.16);
    float phase=fract(seed+time*(.46+.28*seed));
    float x=mix(-3.4,3.7,phase)+u*(.55+seed*1.05+2.1*boost)*(1.-brake);
    float z=(i-5.)*.31;
    vec3 p=vec3(x,-.85-.025*cos(i),z);
    float envelope=1.-smoothstep(1.15,3.+boost,abs(x));
    alpha=opacity*envelope*pow(sin(u*3.14159),.8)*(.33+.44*seed+.61*boost);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_PointSize=(2.9+.95*boost)*size;
   }`,
  fragmentShader:`
   varying float alpha;
   void main(){
    vec2 p=gl_PointCoord-.5;
    gl_FragColor=vec4(vec3(.13,.66,1.),alpha*exp(-18.*dot(p,p)));
   }`
 })
 const streaks=new T.Points(geometry,material)
 streaks.frustumCulled=false
 group.add(streaks)
 const lights=new T.BufferGeometry()
 const dots:number[]=[]
 for(const side of [-1,1])for(let i=0;i<18;i++)dots.push(1.69,.035,side*(.32+.021*i))
 lights.setAttribute('position',new T.Float32BufferAttribute(dots,3))
 const red=new T.PointsMaterial({color:0xff3219,transparent:true,depthWrite:false,blending:T.AdditiveBlending,size:.09})
 const lamps=new T.Points(lights,red)
 vehicle.add(lamps)
 let start=0,wasActive=false,fromX=0,fromScale=1,fromY=0,fromAngle=0,distance=0
 let last=0,started=0,serial=-1
 function update(active:boolean,now:number,reduce:boolean,size:number,code:FeedbackCommand,sequence:number){
  const changed=active!==wasActive
  if(changed){
   start=now
   fromScale=group.scale.x
   wasActive=active
  }
  if(changed||sequence!==serial){
   started=now
   serial=sequence
   fromX=group.position.x
   fromY=vehicle.position.y
   fromAngle=vehicle.rotation.z
  }
  const age=reduce?3:(now-start)/1000
  const t=reduce?1:(now-started)/1000
  const motion=feedbackMotion(code,t)
  const settle=T.MathUtils.smootherstep(t,0,.2)
  vehicle.position.y=T.MathUtils.lerp(fromY,active?motion.lift:0,settle)
  vehicle.rotation.z=T.MathUtils.lerp(fromAngle,active?-motion.tilt:0,settle)
  const mixScale=T.MathUtils.smootherstep(age,active?0:.21,1.04)
  group.scale.setScalar(T.MathUtils.lerp(fromScale,active?.34:1,mixScale))
  const ready=T.MathUtils.smootherstep(age,0,.82)
  group.position.x=T.MathUtils.lerp(fromX,active?motion.x*ready:0,T.MathUtils.smootherstep(t,0,active?.2:.58))
  group.position.y=(1-group.scale.x)*.36
  const strength=T.MathUtils.clamp((1-group.scale.x)/.66,0,1)
  streaks.visible=strength>.01
  if(active&&!reduce)distance+=motion.speed*Math.min(.08,(now-last)/1000)
  last=now
  uniforms.time.value=distance
  uniforms.boost.value=active?motion.boost:0
  uniforms.brake.value=active?motion.brake:0
  uniforms.opacity.value=strength*(1-uniforms.brake.value)
  uniforms.size.value=size
  red.opacity=uniforms.brake.value
  lamps.visible=red.opacity>.01
  return {strength,moving:age<1.04,turn:active?motion.turn:0}
 }
 return {update,dispose(){geometry.dispose();material.dispose();lights.dispose();red.dispose()}}
}
