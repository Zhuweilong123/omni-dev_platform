import * as T from 'three'

export const obsidianPalette={base:'#0C1015',surface:'#29333E',rim:'#718596',active:'#00BFFF'}

const surfaceVertex=`
 attribute float bend,parcel;
 uniform float selected,hemisphere,hovered,previous,trail[6];
 varying vec2 history;
 varying float preview;
 varying float activation;
 varying vec3 local;
 varying vec3 vNormal,eye;
 varying float curve;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  vNormal=normalMatrix*normal;
  eye=-p.xyz;
  curve=bend;
  local=position;
  float visibleSide=hemisphere==0.||parcel>=4.?1.:smoothstep(-.015,.015,hemisphere*position.x);
  history=vec2(abs(parcel-previous)<.5?visibleSide:0.,trail[clamp(int(parcel+.5),0,5)]);
  activation=abs(parcel-selected)<.5?visibleSide:0.;
  preview=abs(parcel-hovered)<.5?visibleSide:0.;
  gl_Position=projectionMatrix*p;
 }`
export const obsidianBody=`
 uniform vec3 baseTone,bodyTone,rimTone;
 vec3 obsidian(vec3 n,float shade,float fill,float rim,float ridge,float key,float depth){
   float through=pow(max(0.,dot(n,normalize(vec3(.18,.82,-.55)))),2.);
   float relief=shade*.87+fill*.34+through*.12;
   vec3 body=mix(baseTone,bodyTone,clamp(relief,0.,1.));
   body=mix(body,rimTone,clamp(rim*(.28+.72*ridge)+.24*pow(key,12.),0.,1.));
   return body*(.55+.45*depth);
 }`
const neuralPulse=`
 uniform float neuralTime,neuralStrength;
 vec2 impulses(vec3 pos){
  float t=neuralTime;
  float path=pos.z*.65+pos.x*.4+.25*sin(pos.y*5.+pos.x*2.)+.09*cos(pos.z*8.-pos.y*6.);
  float a=abs(fract(path*.53-t*.42)-.5);
  float b=abs(fract((pos.y+.37*sin(pos.z*4.+t))*1.12+t*.31)-.5);
  return vec2(exp(-a*27.),exp(-b*41.))*neuralStrength;
 }
`
const surfaceFragment=`
 ${obsidianBody}
 ${neuralPulse}
 uniform float dim;
 varying vec3 vNormal,eye;
 varying float curve;
 uniform float morph;
 uniform vec3 focusTone;
 uniform vec3 origin;
 uniform float progress;
 varying vec2 history;
 varying float preview;
 varying float activation;
 varying vec3 local;
 void main(){
  vec3 n=normalize(vNormal),v=normalize(eye);
  float rim=pow(1.-abs(dot(n,v)),2.4);
  float key=max(0.,dot(n,normalize(vec3(-.48,.78,.45))));
  float fill=max(0.,dot(n,normalize(vec3(.76,.43,-.54))));
  float ridge=smoothstep(-.0015,.002,curve);
  float shade=(.38+.62*ridge)*(.26+.74*key);
  float depth=1.-smoothstep(4.6,6.3,eye.z);
  float fresnel=pow(1.-abs(dot(n,v)),4.);
  vec3 body=obsidian(n,shade,fill,rim,ridge,key,depth);
  float radius=length(local-origin);
  float reach=smoothstep(0.,.34,progress*3.6-radius);
  // Keep the creases dark. Let the travelling highlight catch the raised folds.
  float glow=exp(-radius*radius*3.4);
  float core=exp(-radius*radius*26.);
  float crest=.16+.46*ridge+.38*key;
  float wave=1.-smoothstep(.0,.2,abs(radius-progress*3.6+.16));
  float energy=(.2+.59*crest+.18*glow)*(.7+.3*depth);
  vec3 lit=mix(body,focusTone,clamp(energy,0.,1.));
  lit=mix(lit,vec3(.92,1.,1.),(.62*core+.36*wave+.48*fresnel)*(.45+.55*crest));
  vec3 color=mix(body*(1.-.25*progress),lit,max(activation*reach,preview*.38));
  float residual=max(history.y,history.x*(1.-activation)*.68*(1.-smoothstep(0.,.86,progress)));
  color=mix(color,focusTone,residual*crest);
  if(neuralStrength>0.){
   vec2 wave=impulses(local);
   color+=crest*(vec3(.015,.41,.76)*wave.x+vec3(.02,.25,.21)*wave.y);
  }
  color*=1.-dim;
  gl_FragColor=vec4(color*(1.-smoothstep(0.,.25,morph)),1.);
 }`
const dotVertex=`
 ${neuralPulse}
 varying vec3 spark;
 attribute vec3 vehicle;
 uniform float morph;
 varying vec3 vehicleTint;
 uniform float scale,aspect,touch,mini,turn;
 uniform vec2 pointer;
 varying float power;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  float edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
  float grain=fract(sin(float(gl_VertexID)*.037)*43758.54);
  float t=smoothstep(0.,1.,morph*1.22-.22*grain);
  vec3 pos=mix(position,vehicle,t)+normal*(.28*sin(t*3.14159));
  p=modelViewMatrix*vec4(pos,1.);
  float echo=step(.88,grain)*abs(turn);
  p.x-=turn*echo*(grain-.88)*4.5;
  float wheel=max(step(.745,abs(vehicle.z)),step(1.68,abs(vehicle.x)));
  vehicleTint=mix(vec3(.18,.58,1.),vec3(.63,.95,1.),wheel)*(vehicle.z>0.?.91:.29);
  power=(.14+.75*grain*grain)*(.52+.75*edge);
  gl_Position=projectionMatrix*p;
  gl_PointSize=scale*(1.3+grain*1.55+edge*.8);
  vec2 d=(gl_Position.xy/gl_Position.w-pointer)*vec2(aspect,1.);
  float nearPointer=touch*exp(-dot(d,d)*20.);
  power*=.72+edge*.5+nearPointer*2.;
  gl_PointSize+=scale*(nearPointer*3.+.18);
  power=mix(power,.78,t);
  gl_PointSize+=scale*t*.62;
  if(mini>0.){
   vehicleTint=mix(vehicleTint,vec3(.42,.82,1.)*(.45+.55*wheel),mini*.48);
   power*=1.-.80*echo;
   gl_PointSize*=1.-.36*mini;
  }
  spark=vec3(0.);
  if(neuralStrength>0.){
   vec2 wave=impulses(position);
   float beat=pow(.5+.5*sin(6.*neuralTime+grain*68.),3.);
   float fire=(wave.x+.8*wave.y)*beat*smoothstep(.65,.99,grain);
   spark=mix(vec3(.05,.85,1.),vec3(1.,.52,.12),step(.94,grain))*fire;
   power+=fire*1.9;
   gl_PointSize+=scale*fire*18.;
  }
 }`
const dotFragment=`
 varying vec3 spark;
 uniform float morph;
 varying vec3 vehicleTint;
 varying float power;
 uniform vec3 rimTone;
 void main(){
  float r=length(gl_PointCoord-.5);
  vec3 tint=mix(rimTone,vec3(.86,.96,1.),.38);
  tint=mix(tint,vehicleTint,morph);
  gl_FragColor=vec4(tint+spark*2.,power*exp(-15.*r*r));
 }`

export function createBrainMaterial(){
   const neuralTime={value:0},neuralStrength={value:0},dim={value:0}
   const morph={value:0},mini={value:0},turn={value:0}
   const previous={value:-1},trail={value:new Float32Array(6)}
   const hemisphere={value:0},hovered={value:-1}
   const scale={value:1},aspect={value:1}
   const pointer={value:new T.Vector2(5,5)},touch={value:0}
   const origin={value:new T.Vector3()},progress={value:0},region={value:-1}
   // These shaders write display-space RGB directly.
   const tone=(color:string)=>({value:new T.Color().setStyle(color,T.LinearSRGBColorSpace)})
   const baseTone=tone(obsidianPalette.base),bodyTone=tone(obsidianPalette.surface)
   const rimTone=tone(obsidianPalette.rim),focusTone=tone(obsidianPalette.active)
   const skin=new T.ShaderMaterial({vertexShader:surfaceVertex,fragmentShader:surfaceFragment,side:T.DoubleSide,uniforms:{neuralTime,neuralStrength,dim,previous,trail,morph,hemisphere,hovered,selected:region,origin,progress,baseTone,bodyTone,rimTone,focusTone},polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2})
   const specks=new T.ShaderMaterial({vertexShader:dotVertex,fragmentShader:dotFragment,uniforms:{mini,turn,neuralTime,neuralStrength,morph,scale,aspect,pointer,touch,rimTone},transparent:true,depthWrite:false,blending:T.AdditiveBlending})
   return {mini,turn,neuralTime,neuralStrength,dim,previous,trail,scale,aspect,pointer,touch,origin,progress,region,skin,specks,hemisphere,hovered,morph}
}
