import * as THREE from 'three'

function material(color:number, roughness=.55, metalness=0) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness})
}

export function createSportsCar() {
  const body = new THREE.Group()
  const paint = material(0x16b9b1,.26,.35)
  const trim = material(0x121a25)
  const glass = material(0x263c50,.26,.38)
  const tire = material(0x15171b,.88)
  const alloy = material(0x97afba,.31,.48)
  const tail = new THREE.MeshStandardMaterial({color:0xff3153,emissive:0xff1234,emissiveIntensity:1.2})
  const head = new THREE.MeshStandardMaterial({color:0xe2fbff,emissive:0x88eaff,emissiveIntensity:.65})

  function box(parent:THREE.Group, width:number,height:number,length:number,
    x:number,y:number,z:number, surface:THREE.Material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width,height,length),surface)
    mesh.position.set(x,y,z)
    parent.add(mesh)
  }

  // Each section defines the floor, shoulder and crown of the sculpted body.
  const sections = [
    [-2.20,.84,.65,.74],[-1.99,1.02,.85,.94],
    [-1.38,1.05,.90,.99],[-.46,.96,.77,.86],
    [.72,.98,.75,.84],[1.48,1.01,.68,.76],[1.99,.85,.49,.59],[2.13,.68,.39,.47],
  ]
  const shell = sections.map(([z,w,shoulder,crown])=>[
    [-w*.84,.25,z],[w*.84,.25,z],[w,.38,z],[w,shoulder,z],
    [w*.77,crown,z],[-w*.77,crown,z],[-w,shoulder,z],[-w,.38,z],
  ])
  const points:number[]=[]
  function triangle(a:number[],b:number[],c:number[]) {points.push(...a,...b,...c)}
  for(let i=1;i<shell.length;i++){
    const rear=shell[i-1], front=shell[i]
    for(let j=0;j<rear.length;j++){
      const k=(j+1)%rear.length
      triangle(rear[j],rear[k],front[k])
      triangle(rear[j],front[k],front[j])
    }
  }
  const rear=shell[0], nose=shell[shell.length-1]
  for(let i=1;i<rear.length-1;i++){
    triangle(rear[0],rear[i+1],rear[i])
    triangle(nose[0],nose[i],nose[i+1])
  }
  function meshSurface(vertices:number[], surface:THREE.Material){
    const geometry=new THREE.BufferGeometry()
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3))
    geometry.computeVertexNormals()
    body.add(new THREE.Mesh(geometry,surface))
  }
  meshSurface(points,paint)
  function panel(a:number[],b:number[],c:number[],d:number[],surface:THREE.Material){
    meshSurface([...a,...b,...c,...a,...c,...d],surface)
  }
  const rearLeft=[-.71,.99,-1.46],rearRight=[.71,.99,-1.46]
  const roofLeft=[-.57,1.41,-.54],roofRight=[.57,1.41,-.54]
  const frontLeft=[-.53,1.40,.28],frontRight=[.53,1.40,.28]
  const hoodLeft=[-.72,.84,.96],hoodRight=[.72,.84,.96]
  panel(rearLeft,roofLeft,roofRight,rearRight,glass)
  panel(roofLeft,frontLeft,frontRight,roofRight,paint)
  panel(frontLeft,hoodLeft,hoodRight,frontRight,glass)
  panel(rearLeft,hoodLeft,frontLeft,roofLeft,glass)
  panel(rearRight,roofRight,frontRight,hoodRight,glass)
  box(body,1.65,.21,.10,0,.39,-2.22,trim)
  box(body,1.59,.075,.33,0,.23,-2.10,trim)
  box(body,1.75,.065,.32,0,.99,-1.99,trim)
  for(const side of [-1,1]){
    box(body,.10,.13,.15,side*.54,.91,-2.00,trim)
    box(body,.63,.069,.045,side*.48,.613,-2.201,tail)
    box(body,.38,.055,.045,side*.43,.429,2.13,head)
    box(body,.115,.05,.21,side*.83,.89,.35,paint)
    box(body,.10,.09,1.66,side*.93,.29,0,trim)
  }
  const wheels:THREE.Group[]=[]
  for(const side of [-1,1]) for(const z of [-1.40,1.39]){
    const wheel=new THREE.Group()
    wheel.position.set(side*.945,.345,z)
    const rubber=new THREE.Mesh(new THREE.CylinderGeometry(.345,.345,.25,28),tire)
    rubber.rotation.z=Math.PI/2
    wheel.add(rubber)
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(.233,.233,.028,22),trim)
    rim.rotation.z=Math.PI/2
    rim.position.x=side*.13
    wheel.add(rim)
    for(let j=0;j<5;j++){
      const spoke=new THREE.Group()
      spoke.rotation.x=j*Math.PI*2/5
      box(spoke,.021,.18,.047,side*.149,.107,0,alloy)
      wheel.add(spoke)
    }
    box(wheel,.023,.095,.095,side*.149,0,0,alloy)
    body.add(wheel)
    wheels.push(wheel)
  }
  return {body,wheels}
}
