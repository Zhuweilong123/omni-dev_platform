import * as THREE from 'three'
const duration = 1750
const clamp = (value:number) => Math.max(0, Math.min(1, value))

export function scatterToDetails(frame:HTMLElement, landing:HTMLElement, panel:HTMLElement, scroll:()=>void) {
 const canvas = document.createElement('canvas')
 let renderer:THREE.WebGLRenderer
 try { renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true}) }
 catch { scroll(); return }
 const wave = landing.querySelector('polyline')
 const svg = wave?.ownerSVGElement
 if (!wave || !svg || !wave.points.length) { renderer.dispose(); scroll(); return }

 const ratio = Math.min(devicePixelRatio, 2)
 canvas.width = Math.round(innerWidth * ratio)
 canvas.height = Math.round(innerHeight * ratio)
 canvas.style.cssText = 'position:fixed;inset:0;width:100vw;height:100dvh;pointer-events:none;z-index:90'
 canvas.setAttribute('aria-hidden', 'true')
 const bounds = frame.getBoundingClientRect()
 const ink = getComputedStyle(wave).stroke
 const view = svg.viewBox.baseVal
 const particles = Array.from(frame.querySelectorAll('button')).flatMap((button, cardIndex) => {
  const rect = button.getBoundingClientRect()
  const left = Math.max(0, bounds.left, rect.left), right = Math.min(innerWidth, bounds.right, rect.right)
  const top = Math.max(0, bounds.top, rect.top), bottom = Math.min(innerHeight, bounds.bottom, rect.bottom)
  if (right <= left || bottom <= top) return []
  const color = getComputedStyle(button).getPropertyValue('--trace').trim()
  const samples:{x:number,y:number}[]=[]
  const textCanvas=document.createElement('canvas')
  textCanvas.width=Math.max(1,Math.ceil(right-left))
  textCanvas.height=Math.max(1,Math.ceil(bottom-top))
  const textContext=textCanvas.getContext('2d')
  if(textContext){
   textContext.fillStyle='white'
   textContext.textBaseline='top'
   for(const label of Array.from(button.querySelectorAll<HTMLElement>('.paradigmName,.paradigmQuestion'))){
    const box=label.getBoundingClientRect(),style=getComputedStyle(label)
    textContext.font=style.font
    textContext.fillText(label.textContent||'',box.left-left,box.top-top,box.width)
   }
   const pixels=textContext.getImageData(0,0,textCanvas.width,textCanvas.height).data
   for(let y=0;y<textCanvas.height;y+=3)
    for(let x=0;x<textCanvas.width;x+=3)
     if(pixels[(y*textCanvas.width+x)*4+3]>100)samples.push({x:left+x,y:top+y})
  }
  const count = Math.min(180, Math.ceil((right-left)*(bottom-top)/250))
  return Array.from({length:count}, (_,i) => {
   const edge = i%4 === 0
   const u = edge && i%8 === 0 ? Math.round(Math.random()) : Math.random()
   const v = edge && i%8 !== 0 ? Math.round(Math.random()) : Math.random()
   const sample=samples.length && i%3!==0?samples[Math.floor(Math.random()*samples.length)]:null
   const x = sample?sample.x:left + u*(right-left), y = sample?sample.y:top + v*(bottom-top)
   const phase = Math.random()*Math.PI*2
   // Preserve some horizontal ordering so the fragments can be followed into the trace.
   const dest = clamp(.72*(x-bounds.left)/bounds.width + .28*Math.random())
   const point = wave.points.getItem(Math.round(dest*(wave.points.length-1)))
   return {x,y,lastX:x,lastY:y,dx:(u-.5)*100+20*Math.cos(phase),dy:(v-.5)*74-32,
    phase, lane:cardIndex%3, swirl:5+Math.random()*10, lag:Math.random()*.12, radius:1+Math.random()*1.35,
    tx:(point.x-view.x)/view.width, ty:(point.y-view.y)/view.height,color,edge}
  })
 })
 document.body.append(canvas)
 renderer.setPixelRatio(ratio)
 renderer.setSize(innerWidth,innerHeight,false)
 const scene=new THREE.Scene()
 const camera=new THREE.PerspectiveCamera(45,innerWidth/innerHeight,1,3000)
 const cameraDistance=innerHeight/(2*Math.tan(Math.PI/8))
 camera.position.z=cameraDistance
 const positions=new Float32Array(particles.length*3)
 const colors=new Float32Array(particles.length*3)
 const sizes=new Float32Array(particles.length)
 const geometry=new THREE.BufferGeometry()
 geometry.setAttribute('position',new THREE.BufferAttribute(positions,3))
 geometry.setAttribute('color',new THREE.BufferAttribute(colors,3))
 geometry.setAttribute('size',new THREE.BufferAttribute(sizes,1))
 const material=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{fade:{value:1},pixelRatio:{value:ratio},focus:{value:cameraDistance}},
  vertexShader:`attribute vec3 color; attribute float size; uniform float pixelRatio,focus;
  varying vec3 tint; varying float softness;
  void main(){
   vec4 view=modelViewMatrix*vec4(position,1.);
   softness=clamp(abs(-view.z-focus)/180.,0.,1.);
   tint=color;
   gl_PointSize=clamp(size*pixelRatio*focus/max(1.,-view.z)*(1.+softness*.7),1.,20.);
   gl_Position=projectionMatrix*view;
  }`,
  fragmentShader:`uniform float fade; varying vec3 tint; varying float softness;
  void main(){
   float r=length(gl_PointCoord-.5)*2.;
   if(r>1.)discard;
   float core=exp(-r*r*mix(22.,9.,softness));
   float halo=exp(-r*r*5.)*.20;
   gl_FragColor=vec4(tint,(core+halo)*fade*(1.-softness*.45)*(1.-smoothstep(.75,1.,r)));
  }`
 })
 const points=new THREE.Points(geometry,material)
 points.frustumCulled=false
 scene.add(points)
 const particleColors=particles.map(p=>new THREE.Color(p.color))
 const targetColor=new THREE.Color(ink)
 const drawColor=new THREE.Color()
 frame.dataset.scattering = ''
 const reveal = panel.animate([{opacity:0,offset:0},{opacity:0,offset:.28},{opacity:1,offset:.72},{opacity:1}],{duration})
 const length=wave.getTotalLength()
 const sweep=wave.animate([
  {strokeDasharray:String(length),strokeDashoffset:length,offset:0},
  {strokeDasharray:String(length),strokeDashoffset:length,offset:.50},
  {strokeDasharray:String(length),strokeDashoffset:0,offset:.94},
  {strokeDasharray:String(length),strokeDashoffset:0}
 ],{duration})
 const glow = wave.animate([
  {filter:'drop-shadow(0 0 0px transparent)',offset:0},
  {filter:'drop-shadow(0 0 0px transparent)',offset:.62},
  {filter:'drop-shadow(0 0 7px '+ink+')',strokeWidth:3,offset:.84},
  {filter:'drop-shadow(0 0 0px transparent)',strokeWidth:1.7}
 ],{duration})
 const start = performance.now()
 let id = 0, scrollStarted = false
 function cleanup() {
  cancelAnimationFrame(id)
  canvas.remove()
  geometry.dispose(); material.dispose(); renderer.dispose()
  delete frame.dataset.scattering
  reveal.cancel()
  glow.cancel(); sweep.cancel()
 }
 function paint(now:number) {
  const t = clamp((now-start)/duration)
  if (t>.15 && !scrollStarted) { scrollStarted=true; scroll() }
  const target = svg!.getBoundingClientRect()
  for (const [index,p] of particles.entries()) {
   const progress = clamp((t-.12-p.lag)/.70)
   const k = progress*progress*(3-2*progress)
   const burst = (1-Math.pow(1-clamp(t/.22),3))*(1-k)
   const bend = Math.sin(Math.PI*k)*p.swirl
   const gather = Math.sin(Math.PI*k)**2
   const angle = p.phase + k*Math.PI*2
   let x = p.x+(target.left+target.width*p.tx-p.x)*k+p.dx*burst+Math.cos(angle)*bend
   let y = p.y+(target.top+target.height*p.ty-p.y)*k+p.dy*burst+Math.sin(angle)*bend
   const laneX = target.left+target.width*(.23+p.lane*.27)
   const laneY = target.top-70+p.lane*28
   x += (laneX-x)*gather*.72
   y += (laneY-y)*gather*.42
   const alpha = clamp(t/.055)*(1-clamp((t-.83)/.17))
   const depth=Math.sin(Math.PI*k)*(Math.sin(p.phase)*110+(p.lane-1)*75)
   positions[index*3]=x-innerWidth/2
   positions[index*3+1]=innerHeight/2-y
   positions[index*3+2]=depth
   drawColor.copy(particleColors[index]).lerp(targetColor,k)
   drawColor.multiplyScalar(p.edge?1.25:.65)
   drawColor.toArray(colors,index*3)
   sizes[index]=p.radius*(p.edge?5:2.8)*(1-.28*k)
   material.uniforms.fade.value=alpha
   p.lastX=x; p.lastY=y
  }
  geometry.attributes.position.needsUpdate=true
  geometry.attributes.color.needsUpdate=true
  geometry.attributes.size.needsUpdate=true
  renderer.render(scene,camera)
  if (t<1) id=requestAnimationFrame(paint)
  else cleanup()
 }
 id=requestAnimationFrame(paint)
 return cleanup
}
