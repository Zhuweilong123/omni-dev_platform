import * as THREE from 'three'
import {coneOffset,lapLength,roadCenter,roadHalfWidth,type Drive} from './driving'
import {createSportsCar} from './sportsCar'
import {createChaseRig} from './chaseRig'
import {nightSky,nightRoad} from './night'

const fogColor=0x0d365a
const roadSurface=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:1})

function trackStrip(start:number,end:number,left:number,right:number,height:number,step:number,material:THREE.Material,gap=0){
  const vertices:number[]=[],uv:number[]=[]
  function point(z:number,offset:number){return [-roadCenter(z)-offset,height,z]}
  for(let z=start;z<end;z+=step){
    const next=Math.min(z+step-gap,end)
    const a=point(z,left), b=point(z,right), c=point(next,right), d=point(next,left)
    vertices.push(...a,...b,...c,...a,...c,...d)
    const v=z/16,t=next/16
    uv.push(0,v,1,v,1,t,0,v,1,t,0,t)
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geometry.computeVertexNormals()
  return new THREE.Mesh(geometry,material)
}

export function createChaseView(canvas:HTMLCanvasElement){
  // Probe with a separate canvas so the 2D renderer can still use its own context.
  const surface=document.createElement('canvas')
  let renderer:THREE.WebGLRenderer
  try {renderer=new THREE.WebGLRenderer({canvas:surface,antialias:true,alpha:true})}
  catch {return null}
  surface.setAttribute('aria-hidden','true')
  surface.className='raceWebgl'
  canvas.after(surface)
  canvas.classList.add('raceCanvasHidden')
  renderer.setClearColor(fogColor,0)
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.04

  const scene=new THREE.Scene()
  scene.fog=new THREE.FogExp2(fogColor,.010)
  scene.add(new THREE.HemisphereLight(0xa8d7ff,0x1f4a90,1.55))
  const sun=new THREE.DirectionalLight(0xffffff,3.1)
  sun.position.set(14,10,8)
  scene.add(sun)
  const rim=new THREE.DirectionalLight(0x28caff,3.4)
  rim.position.set(-8,6,-11)
  scene.add(rim)
  const camera=new THREE.PerspectiveCamera(45,1,.2,260)
  const start=-180,end=lapLength+180
  const flat=(color:number)=>new THREE.MeshBasicMaterial({color,toneMapped:false})
  const roadTexture=new THREE.CanvasTexture(nightRoad())
  roadTexture.colorSpace=THREE.SRGBColorSpace
  roadTexture.wrapT=THREE.RepeatWrapping
  roadTexture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  const asphalt=new THREE.MeshBasicMaterial({map:roadTexture,toneMapped:false})
  scene.add(trackStrip(start,end,-roadHalfWidth,roadHalfWidth,.004,2,asphalt))
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(600,1800),flat(0x020711))
  ground.rotation.x=-Math.PI/2
  ground.position.set(0,-.08,lapLength/2)
  scene.add(ground)
  const ice=flat(0xa5faff),blue=flat(0x138eff),indigo=flat(0x535cf6)
  const steel=flat(0x102844)
  for(const side of [-1,1]){
    const stripe=(x:number,width:number,y:number,material:THREE.Material,step=2,gap=0)=>
      scene.add(trackStrip(start,end,side*x-width/2,side*x+width/2,y,step,material,gap))
    stripe(4.68,.083,.02,ice)
    stripe(5.4,.72,.012,blue,4,2.9)
    stripe(6.15,.06,.017,indigo)
    stripe(8.9,.62,.15,steel)
    stripe(8.9,.28,.22,indigo)
    stripe(8.9,.12,.58,ice)
    stripe(8.9,.22,.62,blue,8,2)
    stripe(12,.19,.03,indigo)
    stripe(18,.19,.02,blue)
  }
  scene.add(trackStrip(start,end,-.055,.055,.021,6,flat(0x88bedd),3))

  // Batch all illuminated ribs into one instanced draw. Both ends of a lap
  // have the same spacing so the camera sees the next arch before wrapping.
  const frame=new THREE.Object3D()
  const ribs=new THREE.InstancedMesh(new THREE.BoxGeometry(),flat(0xffffff),Math.ceil((end-start)/60)*2*10)
  let index=0
  function beam(x:number,y:number,z:number,width:number,height:number,depth:number,tilt:number,color:number){
    frame.position.set(x,y,z)
    frame.rotation.z=tilt
    frame.scale.set(width,height,depth)
    frame.updateMatrix()
    ribs.setMatrixAt(index,frame.matrix)
    ribs.setColorAt(index++,new THREE.Color(color))
  }
  for(let z=start+24;z<end;z+=60)for(const s of [-1,1]){
    const x=-roadCenter(z)
    beam(x+s*10,3.02,z,.7,6.15,.9,0,0x102447)
    beam(x+s*7.55,7.08,z,.75,5.72,.9,s*1.16,0x11284c)
    beam(x+s*9.97,3.15,z-.46,.115,5.75,.06,0,0x42cfff)
    beam(x+s*7.6,7.05,z-.46,.12,5.25,.06,s*1.16,0xa2ebff)
    beam(x+s*5,8.16,z-.49,.3,.22,1,0,0x99fcff)
    for(let i=0;i<5;i++){
      const depth=z+12*i
      beam(-roadCenter(depth)+s*8.9,.58,depth,.18,1.3,.19,0,0x189aff)
    }
  }
  ribs.count=index
  scene.add(ribs)

  const cone=new THREE.Group()
  const coneBase=new THREE.Mesh(new THREE.BoxGeometry(.52,.06,.52),roadSurface(0x382e2a))
  coneBase.position.y=.04
  const coneBody=new THREE.Mesh(new THREE.CylinderGeometry(.033,.205,.65,16),flat(0xff6c28))
  coneBody.position.y=.385
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.089,.118,.104,16),flat(0xfff7d5))
  band.position.y=.446
  cone.add(coneBase,coneBody,band)
  const cones=Array.from({length:4},()=>cone.clone())
  scene.add(...cones)
  const {body,wheels}=createSportsCar()
  scene.add(body)
  const shadowPixels=new Uint8Array(64*64*4)
  for(let y=0;y<64;y++) for(let x=0;x<64;x++){
    const radius=Math.hypot((x-31.5)/31.5,(y-31.5)/31.5)
    shadowPixels[(y*64+x)*4+3]=Math.round(170*Math.max(0,1-radius*radius)**2)
  }
  const shadowTexture=new THREE.DataTexture(shadowPixels,64,64)
  shadowTexture.magFilter=THREE.LinearFilter
  shadowTexture.needsUpdate=true
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.1,6.2),
    new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}))
  shadow.rotation.x=-Math.PI/2
  scene.add(shadow)

  const lightPixels=new Uint8Array(128*128*4)
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const u=Math.abs(x-63.5)/64,v=y/128
    const tail=Math.exp(-((u-.28)**2*32+(v-.8)**2*64))
    const edge=Math.exp(-((u-.48)**2*38+(v-.55)**2*14))
    lightPixels.set([255*tail,83*edge,205*edge+36*tail,255],(y*128+x)*4)
  }
  const lightMap=new THREE.DataTexture(lightPixels,128,128)
  lightMap.magFilter=THREE.LinearFilter
  lightMap.needsUpdate=true
  const spill=new THREE.Mesh(new THREE.PlaneGeometry(4.6,7.4),
    new THREE.MeshBasicMaterial({map:lightMap,depthWrite:false,transparent:true,opacity:.52,
      blending:THREE.AdditiveBlending,toneMapped:false}))
  spill.rotation.x=-Math.PI/2
  spill.renderOrder=1
  scene.add(spill)
  let sky:THREE.CanvasTexture|undefined
  let lastWidth=0,lastHeight=0
  let previousCar:Drive|undefined
  let bank=0
  const chaseRig=createChaseRig()
  return {
    resize(width:number,height:number){
      if(!width||!height||(width===lastWidth&&height===lastHeight))return
      lastWidth=width;lastHeight=height
      sky?.dispose()
      sky=new THREE.CanvasTexture(nightSky(width,height))
      sky.colorSpace=THREE.SRGBColorSpace
      scene.background=sky
      renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5))
      renderer.setSize(Math.max(1,width),Math.max(1,height),false)
      camera.aspect=Math.max(1,width)/Math.max(1,height)
    },
    paint(car:Drive,dt=0){
      const z=car.distance%lapLength
      const targetX=-car.x
      const pace=THREE.MathUtils.smoothstep(car.speed,9,36)
      const roadHeading=Math.atan2(roadCenter(z+3)-roadCenter(z-3),6)
      const cameraHeading=car.lane?THREE.MathUtils.lerp(roadHeading,car.heading,.25):car.heading
      const rig=chaseRig.update(cameraHeading,pace,dt,previousCar!==car)
      if(previousCar!==car){
        bank=0
        previousCar=car
      }
      bank=THREE.MathUtils.damp(bank,-car.steer*.042,6,dt)
      body.position.set(targetX,0,z)
      body.rotation.set(0,-car.heading,bank,'YXZ')
      wheels.forEach(wheel=>{wheel.rotation.x=car.distance/.345})
      shadow.position.set(targetX,.022,z)
      shadow.rotation.z=car.heading
      spill.position.set(targetX+Math.sin(car.heading)*.84,.027,z-Math.cos(car.heading)*.84)
      spill.rotation.z=car.heading
      const first=Math.floor(car.distance/80)
      cones.forEach((mesh,i)=>{
        const index=first+i
        const depth=z+(index*80-car.distance)
        mesh.position.set(-roadCenter(depth)-coneOffset(index),0,depth)
        mesh.visible=index>0&&index!==car.lastHit
      })
      camera.fov=(camera.aspect<1.45?52:43)+pace*5
      camera.updateProjectionMatrix()
      camera.position.set(targetX+rig.x,2.66,z+rig.z)
      camera.lookAt(targetX+rig.lookX,1.24,z+rig.lookZ)
      renderer.render(scene,camera)
    },
    dispose(){
      const geometries=new Set<THREE.BufferGeometry>()
      const materials=new Set<THREE.Material>()
      scene.traverse(object=>{
        if(!(object instanceof THREE.Mesh))return
        geometries.add(object.geometry)
        for(const material of [object.material].flat())materials.add(material)
        if(object instanceof THREE.InstancedMesh)object.dispose()
      })
      geometries.forEach(geometry=>geometry.dispose())
      materials.forEach(material=>material.dispose())
      roadTexture.dispose()
      shadowTexture.dispose()
      lightMap.dispose()
      sky?.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      surface.remove()
      canvas.classList.remove('raceCanvasHidden')
    },
  }
}
