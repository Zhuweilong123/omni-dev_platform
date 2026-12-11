// Seeded sand strokes: deterministic at any timestamp, with no live-page animation.
const sandNoise=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v)};
const sandRing=(x,y,r)=>Array.from({length:65},(_,i)=>[x+r*Math.cos(i*Math.PI/32),y+r*Math.sin(i*Math.PI/32)]);
const sandBox=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]];
function sandPerson(x,y,s=1){return[
 sandRing(x,y,21*s),
 [[x-9*s,y+23*s],[x-18*s,y+40*s],[x-19*s,y+65*s],[x-7*s,y+93*s],[x+42*s,y+93*s],[x+66*s,y+142*s],[x+86*s,y+142*s]],
 [[x+10*s,y+24*s],[x+20*s,y+54*s],[x+59*s,y+61*s]],
 [[x-27*s,y+58*s],[x-27*s,y+106*s],[x+18*s,y+106*s]],
 [[x-15*s,y+107*s],[x-15*s,y+144*s],[x-35*s,y+144*s]]];}
const sandItems=[
 {name:'教学大屏',start:.3,x:750,y:270,scale:1,paths:[sandBox(-190,-75,380,150),[[-30,75],[-30,97],[30,97],[30,75]],Array.from({length:101},(_,i)=>[-155+i*3.1,12+15*Math.sin(i*.30)+5*Math.sin(i*.7)])]},
 {name:'教师演示位',start:3.3,x:178,y:340,scale:1,paths:sandPerson(0,-25)},
 {name:'教师电脑',start:6.3,x:364,y:365,scale:1,paths:[sandBox(-65,-65,130,82),[[-75,27],[80,27]], [[-65,27],[-65,115]],[[70,27],[70,115]], [[-40,-32],[-13,-32],[-2,-45],[12,-15],[28,-32],[44,-32]]]},
 {name:'学生席位与反应键',start:9.3,x:830,y:466,scale:1,paths:[...[-170,0,170].flatMap(x=>[...sandPerson(x,-10,.48),[[x+25,30],[x+108,30]],[[x+98,30],[x+98,78]],sandRing(x+55,20,5)])]},
 {name:'可选 EEG 演示设备',start:12.3,x:1090,y:290,scale:1,paths:[sandBox(-76,-45,152,90),...[-38,-12,14,40].map(x=>sandRing(x,-15,3)),[[-48,18],[-27,18],[-17,4],[-2,31],[14,13],[29,18],[47,18]]]},
];
function sandSample(paths){const points=[];for(const path of paths){for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let j=0;j<Math.max(1,d/1.3);j++){const f=j/Math.max(1,d/1.3);points.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}}}return points}
for(const [index,item] of sandItems.entries()){
 item.start=.3+index*4.5;item.points=sandSample(item.paths);
 item.strokes=item.paths.map(path=>sandSample([path]));
 const xs=item.points.map(p=>p[0]),ys=item.points.map(p=>p[1]);
 item.bounds={cx:(Math.min(...xs)+Math.max(...xs))/2,cy:(Math.min(...ys)+Math.max(...ys))/2,width:Math.max(...xs)-Math.min(...xs),height:Math.max(...ys)-Math.min(...ys)};
}
// Brief pen lifts between strokes, with eased motion along each stroke.
function sandPen(item,local){
 const gap=.035,totalDraw=2.8-gap*(item.strokes.length-1);
 let elapsed=0,offset=0;
 for(let i=0;i<item.strokes.length;i++){
  const stroke=item.strokes[i],duration=totalDraw*stroke.length/item.points.length;
  if(local<elapsed+duration){const p=Math.max(0,(local-elapsed)/duration),ease=p*p*(3-2*p),n=Math.min(stroke.length-1,Math.floor(ease*stroke.length));return{progress:(offset+n+1)/item.points.length,point:stroke[n],pour:true}}
  elapsed+=duration;offset+=stroke.length;
  if(i<item.strokes.length-1&&local<elapsed+gap){const p=(local-elapsed)/gap,a=stroke[stroke.length-1],b=item.strokes[i+1][0];return{progress:offset/item.points.length,point:[a[0]+(b[0]-a[0])*p,a[1]+(b[1]-a[1])*p],pour:false}}
  elapsed+=gap;
 }
 return{progress:1,point:item.points[item.points.length-1],pour:false};
}
function sandHand(x,y,opacity,pour,t){
 ctx.save();ctx.globalAlpha=opacity;ctx.translate(x,y);
 // Dark warm silhouette of a pinching hand, with the fingertip above the sand.
 const skin=ctx.createLinearGradient(0,0,95,-105);skin.addColorStop(0,'#806346');skin.addColorStop(.3,'#493827');skin.addColorStop(1,'#1b1510');
 ctx.beginPath();ctx.moveTo(-4,-9);
 ctx.bezierCurveTo(-11,-14,-5,-27,4,-40);ctx.bezierCurveTo(14,-56,25,-63,37,-75);
 ctx.bezierCurveTo(45,-89,54,-98,66,-100);ctx.lineTo(90,-124);ctx.lineTo(125,-94);ctx.lineTo(103,-66);
 ctx.bezierCurveTo(106,-46,94,-26,76,-21);ctx.bezierCurveTo(59,-14,42,-17,29,-12);
 ctx.bezierCurveTo(16,-5,7,-7,8,-15);ctx.bezierCurveTo(11,-24,25,-29,36,-33);
 ctx.bezierCurveTo(31,-35,26,-39,23,-43);ctx.bezierCurveTo(14,-32,9,-16,3,-9);ctx.closePath();
 ctx.fillStyle=skin;ctx.fill();ctx.strokeStyle='#aa8960';ctx.lineWidth=1.2;ctx.stroke();
 ctx.beginPath();ctx.moveTo(39,-72);ctx.quadraticCurveTo(61,-64,65,-47);ctx.moveTo(53,-83);ctx.quadraticCurveTo(76,-76,80,-57);ctx.moveTo(24,-43);ctx.quadraticCurveTo(44,-47,54,-36);ctx.strokeStyle='#816347';ctx.lineWidth=1;ctx.stroke();
 ctx.beginPath();ctx.ellipse(0,-18,3.8,6.5,.4,0,Math.PI*2);ctx.fillStyle='#b6956e';ctx.fill();
 if(pour){for(let i=0;i<22;i++){const p=(t*3+sandNoise(i*29))%1;ctx.fillStyle=i%3?'#e9c786':'#fff5d8';ctx.fillRect((sandNoise(i*13)-.5)*(2+p*5),-7+p*9,.9,1.3)}}
 ctx.restore();
}
const sandCable=sandSample([[[429,330],[480,330],[480,270],[560,270]]]);
const sandFloor=sandSample([[[80,548],[1190,548]]]);
// A fixed dust bed, feathered to exact black before reaching the frame edges.
const sandBed=document.createElement('canvas');sandBed.width=1280;sandBed.height=720;
{
 const bed=sandBed.getContext('2d');bed.fillStyle='#000';bed.fillRect(0,0,1280,720);
 bed.save();bed.translate(640,365);bed.scale(1,.48);
 const shade=bed.createRadialGradient(0,0,30,0,0,605);
 shade.addColorStop(0,'#080604');shade.addColorStop(.55,'#040302');shade.addColorStop(.82,'#010100');shade.addColorStop(1,'#000');
 bed.fillStyle=shade;bed.fillRect(-640,-760,1280,1520);bed.restore();
 for(let i=0;i<24000;i++){
  const x=sandNoise(i*5+1)*1280,y=sandNoise(i*5+2)*720;
  const radius=Math.hypot((x-640)/605,(y-365)/285),fade=Math.max(0,1-radius);
  if(!fade)continue;
  bed.globalAlpha=fade*fade*(.025+sandNoise(i*5+3)*.04);
  bed.fillStyle=i%4?'#8b7453':'#c7b597';const size=.35+sandNoise(i*5+4)*.8;bed.fillRect(x,y,size,size);
 }
 bed.globalAlpha=1;
}
function sandStroke(points,progress,seed,active=false,t=0){
 ctx.save();const opacity=ctx.globalAlpha;
 const count=Math.floor(points.length*Math.max(0,Math.min(1,progress)));
 // One batched soft halo keeps the grains sharp and the render inexpensive.
 ctx.save();ctx.globalAlpha=opacity*.48;ctx.fillStyle='#eab75a';ctx.shadowColor='#f2b94d';ctx.shadowBlur=7;
 ctx.beginPath();for(let i=0;i<count;i+=2){const [x,y]=points[i];ctx.rect(x-1.3,y-1.3,2.6,2.6)}ctx.fill();ctx.restore();
 for(let i=0;i<count;i++){
  const [x,y]=points[i];
  for(let g=0;g<8;g++){
   const n=seed+i*19+g*7,angle=sandNoise(n)*Math.PI*2,spread=g>=6?8.5:3.5;
   const r=sandNoise(n+2)*spread,size=.6+sandNoise(n+3)*1.35;
   ctx.fillStyle=g>=6?'#8b6939':g===0?'#fff8e5':g<3?'#f4d99a':'#bd9859';
   ctx.fillRect(x+Math.cos(angle)*r,y+Math.sin(angle)*r,size,size);
  }
  ctx.fillStyle='#fff3d4';ctx.fillRect(x-.45,y-.45,.9,.9);
  // Dim loose grains surround the bright core rather than forming a broad glow.
  if(i%9===0){const n=seed+i*31;ctx.fillStyle='#8e7958';ctx.fillRect(x+(sandNoise(n)-.5)*9,y+2+sandNoise(n+1)*4,1.8+sandNoise(n+2)*2,1.1);}
 }
 if(active&&count>0){
  const [x,y]=points[count-1];
  const tip=ctx.createRadialGradient(x,y,0,x,y,16);tip.addColorStop(0,'#fff8e9');tip.addColorStop(.16,'#ffe2a4');tip.addColorStop(.45,'#eab45170');tip.addColorStop(1,'#eab45100');ctx.fillStyle=tip;ctx.fillRect(x-16,y-16,32,32);
  for(let k=0;k<70;k++){const n=seed+k*13,phase=(t*1.6+sandNoise(n))%1;ctx.fillStyle=k%3?'#e5bc74':'#fff2ce';ctx.globalAlpha=opacity*(1-phase)*.75;ctx.fillRect(x+(sandNoise(n+4)-.5)*(5+phase*30),y-30*phase,1.2,1.7)}
 }
 ctx.restore();
}
function drawSandClassroom(t){
 ctx.globalAlpha=1;ctx.drawImage(sandBed,0,0);
 text('K12 / SAND CLASSROOM',60,48,16,'#c1ae8d');text('一粒沙，搭起一间课堂',60,105,38,'#e5d8bd');
 text('设备布置 · 教学示意',1220,48,16,'#ad9e85','right');
 const clamp=p=>Math.max(0,Math.min(1,p)),smooth=p=>p*p*(3-2*p);
 const current=sandItems.findIndex(item=>t>=item.start&&t<item.start+4.5);
 const localCurrent=current<0?0:t-sandItems[current].start;
 // During drawing, show only the active component in an empty lower studio.
 const reveal=current<0?1:clamp((localCurrent-4)/.15);
 const expand=smooth(clamp((t-22.8)/.6));
 const target=(x,y)=>[640+(x-640)*(.72+.28*expand),(155+(y-180)*.55)*(1-expand)+y*expand];
 if(t>=23.4){ctx.globalAlpha=.35;sandStroke(sandFloor,clamp((t-23.4)/.4),300);ctx.globalAlpha=1}
 sandItems.forEach((item,index)=>{
  const local=t-item.start;if(local<=0)return;
  const pen=sandPen(item,local),drawing=pen.progress,move=clamp((local-3.3)/.7),e=smooth(move);
  const {cx:centerX,cy:centerY,width,height}=item.bounds;
  const draftScale=Math.min(780/width,350/height);
  const [tx,ty]=target(item.x,item.y),finalScale=.66+.34*expand;
  const x=(640-centerX*draftScale)*(1-e)+tx*e,y=(390-centerY*draftScale)*(1-e)+ty*e,scale=draftScale*(1-e)+finalScale*e;
  ctx.save();ctx.globalAlpha=index===current?1:reveal;ctx.translate(x,y);ctx.scale(scale,scale);
  sandStroke(item.points,drawing,1000+index*8000,local<2.8&&pen.pour,t);ctx.restore();
  if(index===current&&local<3.2){const exit=clamp((local-2.8)/.4);sandHand(x+pen.point[0]*scale+exit*50,y+pen.point[1]*scale-exit*40,clamp(local/.16)*(1-exit),pen.pour,t)}
  if(move===1){const labels=[[750,397],[178,520],[364,520],[830,588],[1090,367]],p=target(...labels[index]);ctx.save();ctx.globalAlpha=reveal;text(item.name,p[0],p[1],15+3*expand,'#e7cd99','center');if(index===4){const note=target(1090,399);text('教师演示 · 可选',note[0],note[1],14+2*expand,'#baa681','center')}ctx.restore()}
 });
 if(t>=23.4)sandStroke(sandCable,(t-23.4)/.6,4800,t<24,t);
 const stage=t<.3?'从空白开始':current>=0?(localCurrent<2.8?'手绘沙画 · ':localCurrent<3.3?'绘制完成 · ':localCurrent<4?'缩小归位 · ':'已放置 · ')+sandItems[current].name:t<23.4?'展开完整课堂':t<24?'绘出设备之间的连接':'课堂布置完成';
 text(stage,60,640,26,'#e5d8bd');text('模拟或预录脑电 · 观察、回应与讨论',60,675,18,'#ad9e85');
 sandItems.forEach((item,i)=>{circle(1000+i*45,639,3,t>=item.start+4?'#cdbb98':'#534b3d',true)});
}
window.drawSandClassroom=drawSandClassroom;
