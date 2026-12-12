// The skyline is rendered once per viewport change, not once per frame.
export function nightSky(width:number,height:number){
  const sky=document.createElement('canvas')
  const scale=Math.min(2,2000/Math.max(1,width),1300/Math.max(1,height))
  const w=sky.width=Math.max(1,Math.round(width*scale))
  const h=sky.height=Math.max(1,Math.round(height*scale))
  const c=sky.getContext('2d')!
  let seed=267
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const horizon=h*.39
  const gradient=c.createLinearGradient(0,0,0,horizon)
  gradient.addColorStop(0,'#00030a')
  gradient.addColorStop(.48,'#082047')
  gradient.addColorStop(.86,'#216e99')
  gradient.addColorStop(1,'#0a2f4f')
  c.fillStyle=gradient
  c.fillRect(0,0,w,h)
  for(let i=0;i<w*.6;i++){
    c.fillStyle=random()<.92?'#92cdff7a':'#d2f9ff'
    const d=.45+random()*1.6
    c.fillRect(random()*w,random()*horizon,d,d)
  }
  const mx=w*.68,my=h*.193,r=Math.min(h*.135,w*.105)
  const halo=c.createRadialGradient(mx,my,r*.74,mx,my,r*1.95)
  halo.addColorStop(0,'#75cdff9e');halo.addColorStop(.21,'#5eafff55');halo.addColorStop(1,'#337dff00')
  c.fillStyle=halo;c.fillRect(0,0,w,horizon)
  const moon=c.createRadialGradient(mx+r*.36,my+r*.36,r*.42,mx,my,r*1.01)
  moon.addColorStop(0,'#0b2246');moon.addColorStop(.73,'#154479')
  moon.addColorStop(.96,'#69bdff');moon.addColorStop(1,'#cbf8ff')
  c.fillStyle=moon;c.beginPath();c.arc(mx,my,r,0,Math.PI*2);c.fill()
  for(let i=0;i<10;i++){
    c.strokeStyle=i===3?'#bcefff9c':'#93d8ff24'
    c.beginPath();c.ellipse(mx,my,r*(1.66+i*.028),r*.115,-.28,-.56,Math.PI+.56);c.stroke()
  }
  // Scale each skyline layer independently so distant windows stay readable.
  for(let layer=0;layer<3;layer++){
    let x=0
    while(x<w){
      const bw=Math.max(5,(.012+.04*random())*h*(1+layer*.42))
      const bh=(.06+random()**2*.19)*h*(.82+Math.abs(x/w-.5))*(1-layer*.13)
      const top=horizon-bh
      c.fillStyle=['#124369','#0a2543','#031124'][layer]
      c.fillRect(x,top,bw,bh+1)
      if(bh>h*.13){
        c.fillRect(x+bw*.15,top-bw*.34,bw*.62,bw*.4)
        c.fillRect(x+bw*.3,top-bw*.93,1,bw)
        c.fillStyle='#7eeaff';c.fillRect(x+bw*.3,top-bw*.93,2,2)
      }
      const light=random()>.74?'#9684ff':'#66dbff'
      if(random()>.68){
        c.fillStyle=light+'ab';c.fillRect(x,top,1.5,bh*.83);c.fillRect(x,top,bw,1)
      }
      for(let row=top+4;row<horizon;row+=4+layer){
        if(random()>.65)continue
        c.fillStyle=light+(random()>.73?'ad':'44')
        for(let k=2;k<bw-2;k+=5)if(random()>.45)c.fillRect(x+k,row,2.5,1.3)
      }
      x+=bw+random()*3
    }
  }
  return sky
}

// Road markings and reflected light share the asphalt UVs, even in tight bends.
export function nightRoad(){
  const canvas=document.createElement('canvas')
  const w=canvas.width=512,h=canvas.height=512
  const c=canvas.getContext('2d')!
  const light=c.createLinearGradient(0,0,w,0)
  for(const [at,color] of [[0,'#32beee'],[.04,'#0e4b75'],[.19,'#0b172c'],[.34,'#060c17'],[.5,'#142840'],
    [.66,'#060c17'],[.81,'#0b172c'],[.96,'#0e4b75'],[1,'#32beee']] as const)light.addColorStop(at,color)
  c.fillStyle=light;c.fillRect(0,0,w,h)
  for(let i=0;i<9000;i++){
    c.fillStyle=i%2?'#c7e9ff0d':'#00041238'
    c.fillRect(Math.random()*w,Math.random()*h,Math.random()*12,1)
  }
  return canvas
}
