import type * as Three from 'three'
import type {SurfaceData} from '../guide/surfaceCache'
export {renderScale} from '../guide/renderScale'
import {useSurfacePicking} from '../guide/surfacePicking'
import {obsidianBody,obsidianPalette as palette} from '../guide/brainMaterial'

type Timeline=Record<'uP'|'uT'|'uPix',Three.IUniform<number>>

const skinVertex=`
 attribute float bend;
 varying vec3 eye,nrm,local;
 varying float curve;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  local=position; eye=-p.xyz; nrm=normalMatrix*normal; curve=bend;
  gl_Position=projectionMatrix*p;
 }`
const skinFragment=`
 ${obsidianBody}
 varying vec3 eye,nrm,local;
 varying float curve;
 uniform vec3 uC,origin;
 uniform float uP,uHov,spread,dim;
 uniform float arrival;
 void main(){
  vec3 n=normalize(nrm);
  float rim=pow(max(0.,1.-abs(dot(n,normalize(eye)))),2.4);
  float key=max(0.,dot(n,normalize(vec3(-.48,.78,.45))));
  float fill=max(0.,dot(n,normalize(vec3(.76,.43,-.54))));
  float ridge=smoothstep(-.0015,.002,curve);
  float shade=(.38+.62*ridge)*(.26+.74*key);
  float depth=1.-smoothstep(6.8,9.4,eye.z);
  vec3 body=obsidian(n,shade,fill,rim,ridge,key,depth);
  float radius=distance(origin,local);
  float wave=spread*4.-radius;
  float light=smoothstep(0.,.42,wave);
  float crest=exp(-90.*(wave-.24)*(wave-.24));
  float edge=rim*(.10+.29*ridge)+.12*pow(key,12.);
  vec3 color=body+uC*(edge*(1.+.5*uHov)+.052*shade+.38*light*(.25+.75*ridge)+crest*.55);
  float lightUp=smoothstep(arrival,arrival+.086,uP);
  vec3 ice=vec3(.16,.53,.8);
  float reveal=smoothstep(.656,.79,uP);
  vec3 outline=body*reveal+ice*edge*(1.9-.9*reveal);
  color=mix(outline,color,lightUp)+uC*edge*3.*lightUp*(1.-lightUp);
  gl_FragColor=vec4(color*(1.-.42*dim),smoothstep(.63,.76,uP));
 }`

// Each particle follows the curved stream, then stays attached to the smoothed surface.
const dotVertex=`
 attribute vec3 aStart;
 attribute float aR;
 uniform float uP,uT,uPix,uMotion,uHov,dim,spread;
 uniform vec2 stream;
 uniform vec3 origin,uC;
 varying vec3 tint;
 varying float intensity;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  float k=1.,tail=0.,launch=1.,core=0.,gather=1.;
  float colorMix=1.;
  if(uP<.825){
   // Each parcel is one arm. Smaller parcels have fewer but brighter grains.
   float id=stream.x;
   tail=pow(aStart.x,1.45);
   float seed=sin(id*4.65);
   launch=smoothstep(.489+.032*tail,.619+.009*seed+.018*tail,uP);
   float start=.653+.012*seed+.049*tail;
   gather=smoothstep(start,.761+.015*seed+.048*tail,uP);
   k=smoothstep(.28,1.,gather);
   float curl=launch*(1.-.87*tail);
   float heading=id*.897598+.08*seed-.1;
   float turn=(1.18+.23*seed)*(curl-1.)+.24*smoothstep(.58,.72,uP)+gather*.86;
   float angle=heading+turn+.065*sin(8.*curl+id);
   vec2 axis=vec2(cos(angle),sin(angle));
   vec2 tangent=vec2(-axis.y,axis.x);
   // The fan is sized in camera space so its tips stay in frame in portrait and landscape.
   vec4 originView=modelViewMatrix*vec4(0.,0.,0.,1.);
   float depth=-originView.z*(1.+.28*launch*sin(id*2.37+turn));
   vec2 extents=depth/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
   float span=min(extents.x,extents.y);
   // A dense core with a few diffuse outliers softens the ends without clipping the tips.
   float theta=aStart.y*6.283185;
   vec2 spread=vec2(cos(theta),sin(theta))*aStart.z*aStart.z;
   float lane=floor(aR*5.)-2.;
   float width=(.055+.155*tail)*(.64+.36*launch);
   core=1.-smoothstep(.01,.43,aStart.z);
   float braid=.019*lane*sin(curl*7.+lane*.31+id+uP*16.)*smoothstep(.0,.19,tail);
   float radius=(.836+.038*cos(id*2.12))*curl;
   vec2 offset=axis*spread.x*width+tangent*(braid+spread.y*width*(.48+abs(lane)*.32));
   vec2 xy=axis*extents*radius+span*offset*launch;
   vec3 flight=vec3(xy,-depth);
   p.xyz=mix(flight,p.xyz,gather);
   colorMix=smoothstep(.642+.028*tail,.745+.03*tail,uP);
  }
  gl_Position=projectionMatrix*p;
  float edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
  float t=uT*uMotion;
  float phase=position.z*3.8+position.y*2.1+position.x*1.6-t*1.35;
  float pulse=pow(.5+.5*cos(phase),10.);
  float twinkle=.91+.09*sin(t*1.2+aR*61.);
  float lit=smoothstep(0.,.4,spread*4.-distance(position,origin));
  float grain=aR*aR;
  float size=1.32+grain*1.55+edge*.50+pulse*.62+uHov*.48;
  gl_PointSize=min(30.,uPix*mix(6.,size,k)*6.8/max(-p.z,.5));
  vec3 ice=mix(vec3(.09,.42,1.),vec3(.4,.91,1.),grain+.22*core);
  tint=mix(ice,uC,colorMix);
  float spark=(1.55+grain*2.2+core*.74)*uPix*sqrt(stream.y);
  gl_PointSize=mix(spark,gl_PointSize,k);
  tint=mix(tint,vec3(.93,.98,1.),.12*pulse+.08*lit);
  intensity=mix(.42,(.24+.84*grain)*(.68+.62*edge),k)*twinkle;
  intensity*=smoothstep(.50,.61,uP)*(1.+.8*pulse+.46*uHov+.22*lit)*(1.-dim*.68);
  float crest=exp(-tail*tail*280.);
  float energy=(.1+.6*grain+.2*core+.2*crest)*(.91-.51*tail)*stream.y;
  energy*=.56+.44*smoothstep(.34,.91,launch);
  intensity=mix(energy*smoothstep(.02,.56,launch)*twinkle,intensity,k);
  intensity*=1.+2.5*colorMix*(1.-colorMix);
 }`
const dotFragment=`
 varying vec3 tint;
 varying float intensity;
 void main(){
  vec2 d=gl_PointCoord-.5;
  gl_FragColor=vec4(tint,intensity*exp(-15.*dot(d,d)));
 }`

// The iframe owns the WebGL context, so build its GPU buffers with its own Three constructors.
export function makeObsidian(T:typeof Three,data:SurfaceData,colors:string[],timeline:Timeline,mobile:boolean,reduce:boolean){
 const {positions,normals,bend,indices,parcels}=data
 // Three in the iframe checks array types against its own global constructors.
 const xyz=new T.Float32BufferAttribute(positions,3)
 const normal=new T.Float32BufferAttribute(normals,3)
 const curve=new T.Float32BufferAttribute(bend,1)
 const rgb=(value:string)=>new T.Color().setStyle(value,T.LinearSRGBColorSpace)
 let assigned=0,total=0
 const regions=parcels.map((part,i)=>{
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',xyz).setAttribute('normal',normal).setAttribute('bend',curve)
  geometry.setIndex(new T.Uint32BufferAttribute(indices.subarray(part.start,part.end),1))
  total+=part.count
  const count=Math.round(total/(mobile?10:5))-assigned
  assigned+=count
  const cloud=new T.BufferGeometry()
  cloud.setAttribute('position',new T.Float32BufferAttribute(part.samples.points.subarray(0,count*3),3))
  cloud.setAttribute('normal',new T.Float32BufferAttribute(part.samples.directions.subarray(0,count*3),3))
  const starts=new T.Float32BufferAttribute(count*3,3),random=new T.Float32BufferAttribute(count,1)
  for(let j=0;j<count;j++){
   starts.setXYZ(j,Math.random(),Math.random(),Math.random())
   random.setX(j,Math.random())
  }
  cloud.setAttribute('aStart',starts).setAttribute('aR',random)
  const uniforms={...timeline,uC:{value:new T.Color(colors[i])},uHov:{value:0},uMotion:{value:reduce?0:1},
   arrival:{value:.755+[0,1,3,2,4,5,6][i]*.016},
   stream:{value:new T.Vector2([3,2,4,1,0,6,5][i],Math.sqrt((mobile?3700:7400)/count))},
   dim:{value:0},spread:{value:0},origin:{value:new T.Vector3().fromArray(part.center)},
   baseTone:{value:rgb(palette.base)},bodyTone:{value:rgb(palette.surface)},rimTone:{value:rgb(palette.rim)}}
  const skin=new T.ShaderMaterial({vertexShader:skinVertex,fragmentShader:skinFragment,uniforms,side:T.DoubleSide,
   transparent:true,depthWrite:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2})
  const dots=new T.ShaderMaterial({vertexShader:dotVertex,fragmentShader:dotFragment,uniforms,
   transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const mesh=new T.Mesh(geometry,skin),points=new T.Points(cloud,dots)
  useSurfacePicking(mesh,positions,indices,[part.cells],part.start)
  mesh.frustumCulled=false
  mesh.userData.region=i
  mesh.renderOrder=-1
  points.renderOrder=1
  points.frustumCulled=false
  return {mesh,points,uniforms,center:part.center}
 })
 function select(i:number,hit?:Three.Vector3){
  const {mesh,uniforms}=regions[i]
  if(hit)uniforms.origin.value.copy(mesh.worldToLocal(hit.clone()))
  else uniforms.origin.value.fromArray(regions[i].center)
  uniforms.spread.value=0
 }
 function update(i:number,active:boolean,dim:boolean,dt:number){
  const u=regions[i].uniforms
  u.spread.value=active?Math.min(1,u.spread.value+(reduce?1:dt*1.35)):0
  u.dim.value+=((dim?1:0)-u.dim.value)*(reduce?1:Math.min(1,dt*7))
 }
 return {regions,select,update}
}
