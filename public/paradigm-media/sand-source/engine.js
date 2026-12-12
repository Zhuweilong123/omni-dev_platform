import {createFlow} from './flow.js';
import {scenes,duration} from './scenes.js';
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d');
const clamp=p=>Math.max(0,Math.min(1,p)),ease=p=>{p=clamp(p);return p*p*(3-2*p)};
const sources={};
await Promise.all(Object.entries({lab:'lab-elements.png',classroom:'classroom-elements.png'}).map(async([key,url])=>{const im=new Image();im.src=url;await im.decode();sources[key]=im}));
const crops=new Map();
for(const scene of Object.values(scenes))for(const item of scene.items){
 const key=`${item.sheet}/${item.cell}`;if(crops.has(key))continue;
 const im=sources[item.sheet],rows=item.sheet==='lab'?3:2,sw=im.width/3,sh=im.height/rows;
 const tile=document.createElement('canvas');tile.width=tile.height=512;
 tile.getContext('2d').drawImage(im,item.cell%3*sw,Math.floor(item.cell/3)*sh,sw,sh,0,0,512,512);crops.set(key,tile);
}
const flows=new Map([...crops].map(([key,tile])=>[key,createFlow(tile,key)]));
function label(s,x,y,size=18,color='#cab795',align='left'){
 c.font=`${size>=30?500:400} ${size}px "Microsoft YaHei",sans-serif`;c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y);
}
function connection(points,t,offset=0){
 c.strokeStyle='#9e7c48';c.lineWidth=1.2;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();
 const lengths=points.slice(1).map((p,i)=>Math.hypot(p[0]-points[i][0],p[1]-points[i][1])),total=lengths.reduce((a,b)=>a+b,0);
 let d=((t*.2+offset)%1)*total;for(let i=0;i<lengths.length;i++){if(d<=lengths[i]){const f=d/lengths[i],a=points[i],b=points[i+1];c.fillStyle='#e5c180';c.beginPath();c.arc(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,2.4,0,Math.PI*2);c.fill();break}d-=lengths[i]}
}
function finale(id,t){
 const q=t-26.4,phase=Math.min(2,Math.floor(q/3.2));
 c.save();c.globalAlpha=ease(q/.5);
 if(id==='lab-setup'){
  c.strokeStyle='#544a38';c.lineWidth=1;c.beginPath();c.moveTo(870,165);c.lineTo(870,575);c.stroke();
  label('参与者区',340,174,18);label('观察控制区',1050,174,18,'#cab795','center');
  connection([[230,275],[290,275],[290,480],[400,480]],q);connection([[560,480],[595,480],[595,590],[1220,590],[1220,400],[1170,400]],q,.4);
 }else if(id==='k12-setup'){
  connection([[512,375],[550,375],[550,280],[600,280]],q);
 }else{
  const k12=id==='k12-application';
  connection(k12?[[605,245],[690,245],[690,470]]:[[530,270],[610,270],[610,470],[620,470]],q);
  connection(k12?[[840,470],[870,470],[870,340],[892,340]]:[[800,480],[830,480],[830,340],[845,340]],q,.3);
  // A gentle time cursor demonstrates event alignment; no flashing visual stimulus.
  const x0=k12?900:850,x1=k12?1170:1145,x=x0+(q%3.2)/3.2*(x1-x0);
  c.strokeStyle='#eed6a4';c.lineWidth=1;c.beginPath();c.moveTo(x,220);c.lineTo(x,430);c.stroke();
  label(phase===0?'提示':phase===1?'响应事件':'检查示例片段',x0,455,18,'#e8d3ad');
  if(k12&&phase===0){c.strokeStyle='#edd3a0';c.lineWidth=1.5;c.beginPath();c.ellipse(404,243,72,70,0,0,Math.PI*2);c.stroke()}
 }
 c.restore();return phase;
}
function draw(id,t){
 const scene=scenes[id];if(!scene)throw Error(`Unknown scene ${id}`);
 c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(0,0,1280,720);
 label(scene.tag,54,46,15);label(scene.title,54,100,34,'#eee0c4');label('沙画动画示意',1226,46,15,'#a6977e','right');
 const active=scene.items.findIndex((_,i)=>t>=.4+i*5&&t<.4+(i+1)*5),local=active<0?0:t-(.4+active*5);
 const showOthers=active<0?1:ease((local-4.5)/.2),expand=ease((t-25.4)/1);
 scene.items.forEach((item,i)=>{
  const dt=t-(.4+i*5);if(dt<0)return;const move=ease((dt-3.65)/.85);
  const topX=640+(item.x-640)*.73,topY=155+(item.y-160)*.50;
  const targetX=topX+(item.x-topX)*expand,targetY=topY+(item.y-topY)*expand,targetW=item.w*(.68+.32*expand);
  const key=item.sheet+'/'+item.cell;
  const size=key==='classroom/0'?650:555;
  const width=size+(targetW-size)*move,x=640+(targetX-640)*move,y=363+(targetY-363)*move;
  if(i!==active && !showOthers)return;
  c.save();
  c.globalAlpha=i===active?1:showOthers;
  c.globalCompositeOperation='screen';
  c.translate(x-width/2,y-width/2);
  c.scale(width/512,width/512);
  if(dt<3.65)flows.get(key)(c,dt);
  else c.drawImage(crops.get(key),0,0);
  c.restore();
  if(move===1){c.save();c.globalAlpha=showOthers;label(item.name,targetX,item.above?targetY-targetW*.42:targetY+targetW*.49,14+2*expand,'#c8b594','center');c.restore()}
 });
 const phase=t>=26.4?finale(id,t):0;
 const caption=active<0?(t<.4?'准备绘制':t<26.4?'完整场景':scene.captions[phase]):scene.items[active].name;
 label(caption,54,647,24,'#e9dbc0');label(scene.note,54,684,16,'#b4a58c');
}
window.sandScenes=Object.keys(scenes);window.sandDuration=duration;window.drawSandScene=draw;
window.recordSandScene=async(id)=>{
 const type='video/mp4;codecs=avc1.42001f';if(!MediaRecorder.isTypeSupported(type))throw Error('H.264 recording unavailable');
 const stream=canvas.captureStream(24),chunks=[],recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:5800000});
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};const done=new Promise(r=>recorder.onstop=r);draw(id,0);recorder.start();const start=performance.now();
 try{await new Promise((resolve,reject)=>{function frame(now){try{const t=Math.max(0,(now-start)/1000);draw(id,Math.min(duration-.01,t));if(t>=duration)resolve();else requestAnimationFrame(frame)}catch(e){reject(e)}}requestAnimationFrame(frame)})}finally{recorder.stop();await done;stream.getTracks().forEach(track=>track.stop())}
 return await new Promise(r=>{const reader=new FileReader();reader.onload=()=>r(reader.result);reader.readAsDataURL(new Blob(chunks,{type}))});
};
draw('lab-setup',29);window.sandReady=true;
