import * as THREE from 'three'
import {coneOffset,lapLength,roadCenter,roadHalfWidth,type Drive} from './driving'
import {createSportsCar} from './sportsCar'
import {createChaseRig} from './chaseRig'

const fogColor=0xa3b7be
const roadSurface=(color:number)=>new THREE.MeshStandardMaterial({color,roughness:1})

function trackStrip(start:number,end:number,left:number,right:number,height:number,step:number,material:THREE.Material,gap=0){
  const vertices:number[]=[]
  function point(z:number,offset:number){return [-roadCenter(z)-offset,height,z]}
  for(let z=start;z<end;z+=step){
    const next=Math.min(z+step-gap,end)
    const a=point(z,left), b=point(z,right), c=point(next,right), d=point(next,left)
    vertices.push(...a,...b,...c,...a,...c,...d)
  }
  const geometry=new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
  const uv:number[]=[]
  for(let i=0;i<vertices.length;i+=3)uv.push(vertices[i]/2,vertices[i+2]/2)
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
  renderer.toneMappingExposure=1.16

  const scene=new THREE.Scene()
  scene.fog=new THREE.FogExp2(fogColor,.013)
  scene.add(new THREE.HemisphereLight(0xdaefff,0x6a6258,2.0))
  const sun=new THREE.DirectionalLight(0xffe1b7,2.8)
  sun.position.set(14,10,8)
  scene.add(sun)
  const rim=new THREE.DirectionalLight(0x90c8fe,1.65)
  rim.position.set(-8,6,-11)
  scene.add(rim)
  const camera=new THREE.PerspectiveCamera(45,1,.2,300)
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(500,1800),roadSurface(0x466655))
  ground.rotation.x=-Math.PI/2
  ground.position.set(0,-.035,lapLength/2)
  scene.add(ground)

  const start=-192,end=lapLength+192
  const asphalt=roadSurface(0x363f49)
  const grit=new Uint8Array(128*128*4)
  let seed=17
  for(let i=0;i<grit.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const shade=218+(seed>>>28)
    grit.set([shade,shade,shade,255],i)
  }
  const roadTexture=new THREE.DataTexture(grit,128,128)
  roadTexture.wrapS=roadTexture.wrapT=THREE.RepeatWrapping
  roadTexture.generateMipmaps=true
  roadTexture.minFilter=THREE.LinearMipmapLinearFilter
  roadTexture.magFilter=THREE.LinearFilter
  roadTexture.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  roadTexture.needsUpdate=true
  asphalt.map=roadTexture
  const shoulder=roadSurface(0x796f5f)
  const edge=roadSurface(0xd0d4c7)
  const center=roadSurface(0xe5c884)
  scene.add(trackStrip(start,end,-roadHalfWidth,roadHalfWidth,.004,2,asphalt))
  for(const side of [-1,1]){
    const edgeX=side*roadHalfWidth
    scene.add(trackStrip(start,end,edgeX+(side<0?-.6:0),edgeX+(side>0?.6:0),.003,2,shoulder))
    const line=edgeX-side*.18
    scene.add(trackStrip(start,end,line-.047,line+.047,.016,2,edge))
  }
  scene.add(trackStrip(start,end,-.055,.055,.018,8,center,4.5))

  // Repeat scenery at the lap seam so the camera can wrap without a visible jump.
  const count=Math.ceil((end-start)/8)*2
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.09,.17,1,6),roadSurface(0x514337),count)
  const crowns=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,7),roadSurface(0xffffff),count*2)
  const rocks=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),roadSurface(0x6c7b72),count)
  const marker=new THREE.Object3D()
  const color=new THREE.Color()
  let index=0
  for(let z=start;z<end;z+=8) for(const side of [-1,1]){
    const seed=((z%lapLength+lapLength)%lapLength)*.625+side
    const random=.5+.5*Math.sin(seed*12.9898)
    const depth=z+random*5
    const x=-roadCenter(depth)+side*(7.7+random*14)
    const height=2.4+random*5
    marker.position.set(x,.55,depth)
    marker.rotation.y=seed
    marker.scale.setScalar(1)
    marker.updateMatrix()
    trunks.setMatrixAt(index,marker.matrix)
    for(let layer=0;layer<2;layer++){
      const width=height*(.25-layer*.05)
      marker.position.set(x,height*(.43+layer*.27),depth)
      marker.scale.set(width,height*.62,width)
      marker.updateMatrix()
      crowns.setMatrixAt(index*2+layer,marker.matrix)
      color.setHSL(.405+random*.035,.29+random*.1,.19+random*.065+layer*.035,THREE.SRGBColorSpace)
      crowns.setColorAt(index*2+layer,color)
    }
    marker.position.set(-roadCenter(depth)+side*(6.7+random*3),.06,depth+3)
    marker.scale.set(.4+random,.13+random*.25,.48+random*.38)
    marker.updateMatrix()
    rocks.setMatrixAt(index++,marker.matrix)
  }
  scene.add(trunks,crowns,rocks)

  const postCount=Math.ceil((end-start)/16)*2
  const posts=new THREE.InstancedMesh(new THREE.BoxGeometry(.12,.64,.13),roadSurface(0xc4cbc2),postCount)
  const reflectors=new THREE.InstancedMesh(new THREE.BoxGeometry(.128,.10,.14),
    new THREE.MeshStandardMaterial({color:0xeddbac,emissive:0x725835,emissiveIntensity:.5}),postCount)
  index=0
  marker.rotation.set(0,0,0)
  marker.scale.setScalar(1)
  for(let z=start;z<end;z+=16) for(const side of [-1,1]){
    marker.position.set(-roadCenter(z)+side*5.67,.32,z)
    marker.updateMatrix()
    posts.setMatrixAt(index,marker.matrix)
    marker.position.y=.55
    marker.updateMatrix()
    reflectors.setMatrixAt(index++,marker.matrix)
  }
  scene.add(posts,reflectors)

  const cone=new THREE.Group()
  const coneBase=new THREE.Mesh(new THREE.BoxGeometry(.52,.06,.52),roadSurface(0x382e2a))
  coneBase.position.y=.04
  const coneBody=new THREE.Mesh(new THREE.CylinderGeometry(.033,.205,.65,16),roadSurface(0xff6724))
  coneBody.position.y=.385
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.089,.118,.104,16),roadSurface(0xfff2d5))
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

  let previousCar:Drive|undefined
  let bank=0
  const chaseRig=createChaseRig()
  return {
    resize(width:number,height:number){
      renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75))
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
      const first=Math.floor(car.distance/80)
      cones.forEach((mesh,i)=>{
        const index=first+i
        const depth=z+(index*80-car.distance)
        mesh.position.set(-roadCenter(depth)-coneOffset(index),0,depth)
        mesh.visible=index>0&&index!==car.lastHit
      })
      camera.fov=(camera.aspect<1.45?52:43)+pace*5
      camera.updateProjectionMatrix()
      camera.position.set(targetX+rig.x,3.05,z+rig.z)
      camera.lookAt(targetX+rig.lookX,.35,z+rig.lookZ)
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
      renderer.dispose()
      renderer.forceContextLoss()
      surface.remove()
      canvas.classList.remove('raceCanvasHidden')
    },
  }
}
