import * as T from 'three'

// Illustrative routes only. Snap each hub to the corresponding atlas surface.
export function taskFlow(parts:{points:Float32Array}[],network:number[],side:number){
 const targets=[[.83,.42,.88],[.76,.72,-.57],[1,-.35,.06],[.57,-.11,-1.24],[.49,-.86,-.78]]
 const regions=[0,1,side<0?2:3,4,5]
 const hubs=network.map(i=>{
  const [x,y,z]=targets[i],target=new T.Vector3(x*side,y,z)
  const points=parts[regions[i]].points
  const v=new T.Vector3(),best=new T.Vector3()
  let distance=Infinity
  for(let k=0;k<points.length;k+=3){
   v.fromArray(points,k)
   const d=v.distanceToSquared(target)
   if(d<distance){distance=d;best.copy(v)}
  }
  return best
 })
 const positions:number[]=[],attributes:number[]=[]
 const point=new T.Vector3()
 hubs.forEach((start,i)=>{
  positions.push(...start.toArray())
  attributes.push(i,0,-1)
  if(i===hubs.length-1)return
  const end=hubs[i+1]
  const a=start.clone().lerp(end,.28),b=start.clone().lerp(end,.73)
  a.x*=.5;b.x*=.67
  a.y+=i===2?-.44:.28
  b.y+=i===0?-.18:i===2?-.32:.17
  a.z+=i===0?.32:-.25
  b.z+=i===1?.25:-.16
  const path=new T.CubicBezierCurve3(start,a,b,end)
  for(let strand=-3;strand<=3;strand++){
   for(let j=0;j<=240;j++){
    const u=j/240,spread=Math.sin(Math.PI*u)*strand*.019
    path.getPoint(u,point)
    point.y+=spread*Math.sin(u*5+i)
    point.z+=spread*Math.cos(u*4+i)
    positions.push(...point.toArray())
    attributes.push(i,u,strand+3)
   }
  }
 })
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setAttribute('pathInfo',new T.Float32BufferAttribute(attributes,3))
 const material=new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{reverse:{value:0},step:{value:0},phase:{value:0},scale:{value:1}},
  vertexShader:`
   attribute vec3 pathInfo;
   uniform float step,phase,scale,reverse;
   varying float hub,lit,pulse,alpha;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    hub=pathInfo.z<0.?1.:0.;
    float edge=step-1.+reverse;
    float current=abs(pathInfo.x-edge)<.5?1.:0.;
    lit=hub>.5?(abs(pathInfo.x-step)<.5?1.:0.):current;
    float strand=pathInfo.z-3.;
    float u=mix(pathInfo.y,1.-pathInfo.y,reverse);
    float d=phase*1.42-.12-u-.015*strand;
    pulse=exp(-abs(d)*(d>0.?11.:62.))*current;
    float visited=pathInfo.x<step?1.:0.;
    alpha=hub>.5?max(lit,visited*.48):(.09*visited+.12*current*(1.-phase)+.6*pulse)*(1.-.15*abs(strand));
    gl_PointSize=scale*mix(3.2+6.*pulse,24.+11.*lit,hub);
   }`,
  fragmentShader:`
   varying float hub,lit,pulse,alpha;
   void main(){
    float r=length(gl_PointCoord-.5);
    if(r>.5)discard;
    vec3 color=mix(vec3(.12,.57,.94),vec3(.18,1.,.86),lit);
    color=mix(color,vec3(.91,1.,1.),smoothstep(.38,.95,pulse));
    float glow=alpha*exp(-16.*r*r);
    if(hub>.5){
      color=mix(vec3(.32,.83,1.),vec3(0.,.78,1.),lit);
      glow=alpha*(exp(-19.*r*r)*.56+1.-smoothstep(.08,.135,r)+.34*exp(-abs(r-.32)*110.));
    }
    gl_FragColor=vec4(color,glow);
   }`
 })
 const object=new T.Points(geometry,material)
 object.renderOrder=4
 object.frustumCulled=false
 return object
}
