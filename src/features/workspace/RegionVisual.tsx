import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'
import type {Region} from '../atlas/regions'
import {regionUrl} from '../../app/routes'
import './regionVisual.css'

type Part={center:number[];positions:Float32Array;indices:Uint16Array|Uint32Array;points:Float32Array;normals:Int8Array;fold:Uint8Array}
let anatomyPromise:Promise<Part[]>|undefined
export function loadAnatomy(){
 if(!anatomyPromise)anatomyPromise=(async()=>{
  const response=await fetch(new URL('atlas-themes/anatomy.bin',document.baseURI))
  if(!response.ok||!response.body||typeof DecompressionStream==='undefined')throw Error('model unavailable')
  const buffer=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),view=new DataView(buffer)
  let offset=0;const u32=()=>{const n=view.getUint32(offset,true);offset+=4;return n},f32=()=>{const n=view.getFloat32(offset,true);offset+=4;return n}
  const take=<T extends Int16Array|Uint16Array|Uint32Array|Int8Array|Uint8Array>(ctor:{new(buffer:ArrayBuffer):T;BYTES_PER_ELEMENT:number},n:number)=>{const size=n*ctor.BYTES_PER_ELEMENT,a=new ctor(buffer.slice(offset,offset+size));offset=(offset+size+3)&~3;return a}
  const count=u32(),scale=f32(),parts:Part[]=[]
  for(let i=0;i<count;i++){
   const points=u32(),vertices=u32(),indices=u32(),large=u32(),center=[f32(),f32(),f32()]
   const dx=take(Int16Array,points),dy=take(Int16Array,points),dz=take(Int16Array,points),normals=take(Int8Array,points*3),fold=take(Uint8Array,points)
   const cloud=new Float32Array(points*3);let x=0,y=0,z=0
   for(let j=0;j<points;j++){x+=dx[j];y+=dy[j];z+=dz[j];cloud[j*3]=x*scale;cloud[j*3+1]=y*scale;cloud[j*3+2]=z*scale}
   const raw=take(Int16Array,vertices*3),index=large?take(Uint32Array,indices):take(Uint16Array,indices)
   parts.push({center,positions:Float32Array.from(raw,v=>v*scale),indices:index,points:cloud,normals,fold})
  }
  return parts
 })().catch(error=>{anatomyPromise=undefined;throw error})
 return anatomyPromise
}
const partMap:Record<string,number[]>={frontal:[0],parietal:[1],temporal:[2,3],occipital:[4],cerebellum:[5],brainstem:[6]}
export function RegionVisual({region}:{region:Region}){
 const host=useRef<HTMLDivElement>(null),reset=useRef<()=>void>(()=>{}),[status,setStatus]=useState('正在加载脑区模型…'),[retry,setRetry]=useState(0)
 useEffect(()=>{
  const el=host.current;if(!el)return
  let disposed=false,renderer:THREE.WebGLRenderer|undefined,observer:IntersectionObserver|undefined,resize:ResizeObserver|undefined,frame=0,visible=true,drag:{x:number;y:number}|null=null
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
  async function init(){
   try{
    const parts=await loadAnatomy();if(disposed||!el)return
    renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));el.appendChild(renderer.domElement)
    const key=region.id.replace(/^(left|right)-/,''),selected=partMap[key]||[],side=region.id.startsWith('left-')?-1:region.id.startsWith('right-')?1:0
    const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.1,100),group=new THREE.Group();camera.position.set(0,0,5.5);scene.add(group)
    const initialYaw=key==='occipital'?(side<0?2.4:-2.4):side<0?1:side>0?-1:0
    group.rotation.set(.1,initialYaw,0);scene.add(new THREE.HemisphereLight(0xbcecff,0x293046,2.2));const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(-3,5,8);scene.add(light)
    parts.forEach((part,i)=>{
     const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(part.positions,3));geometry.setIndex(new THREE.BufferAttribute(part.indices,1));geometry.computeVertexNormals()
     group.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({color:0x000000,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1})))
     const cloud=new THREE.BufferGeometry(),positions=part.points,colors=new Float32Array(positions.length),base=new THREE.Color('#46748c'),highlight=new THREE.Color('#ffbd73')
     for(let n=0;n<positions.length;n+=3){const active=selected.includes(i)&&(!side||positions[n]*side>=0),c=active?highlight:base;colors[n]=c.r;colors[n+1]=c.g;colors[n+2]=c.b}
     cloud.setAttribute('position',new THREE.BufferAttribute(positions,3));cloud.setAttribute('color',new THREE.BufferAttribute(colors,3))
     const material=new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{pixelRatio:{value:Math.min(devicePixelRatio,1.5)}},vertexShader:'uniform float pixelRatio; varying vec3 vColor; void main(){vColor=color;vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(pixelRatio*8.0/max(-mv.z,1.0),1.0,5.0);}',fragmentShader:'varying vec3 vColor; void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vColor,(1.-smoothstep(.05,.5,r))*.8);}'})
     group.add(new THREE.Points(cloud,material))
    })
    const fit=()=>{if(!renderer||!el)return;const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
    resize=new ResizeObserver(fit);resize.observe(el);fit()
    const draw=()=>{if(disposed||!renderer)return;if(visible){if(!reduce&&!drag)group.rotation.y+=.0015;renderer.render(scene,camera)}frame=requestAnimationFrame(draw)};draw()
    observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting});observer.observe(el)
    const down=(e:PointerEvent)=>{drag={x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId)},move=(e:PointerEvent)=>{if(!drag)return;group.rotation.y+=(e.clientX-drag.x)*.01;group.rotation.x+=(e.clientY-drag.y)*.01;drag={x:e.clientX,y:e.clientY}},up=()=>{drag=null}
    el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)
    reset.current=()=>{group.rotation.set(.1,initialYaw,0);renderer?.render(scene,camera)}
    cleanup=()=>{el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);group.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.Points){object.geometry.dispose();(object.material as THREE.Material).dispose()}})}
    setStatus('')
   }catch{if(!disposed)setStatus('模型加载失败，请重试。')}
  }
  let cleanup=()=>{};setStatus('正在加载脑区模型…');init()
  return ()=>{disposed=true;cancelAnimationFrame(frame);observer?.disconnect();resize?.disconnect();cleanup();renderer?.dispose();renderer?.domElement.remove()}
 },[region.id,retry])
 return <section className="regionVisual"><div className="regionVisualText"><small>INTERACTIVE ANATOMY / 脑区位置</small><h3>{region.name}</h3><p>拖动模型，从不同角度观察当前区域在大脑中的位置。</p><p className="regionVisualNote">暖色光点为所选区域的示意高亮，不代表实时脑活动或模型预测。分区经过简化。</p><div><button onClick={()=>reset.current()}>重置视角</button><a href={regionUrl(region.id)}>查看脑区资源 →</a></div></div><div className="regionVisualCanvas" ref={host} role="img" aria-label={`${region.name}三维位置示意，可拖动旋转`}><span className="regionVisualHint">拖动旋转</span>{status&&<div className="regionVisualStatus" role="status">{status}{status.includes('失败')&&<button onClick={()=>setRetry(n=>n+1)}>重试</button>}</div>}</div></section>
}
