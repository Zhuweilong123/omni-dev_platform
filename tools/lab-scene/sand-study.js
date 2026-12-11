// A material/motion study: loose sand, edge compression, finger clearing, then placement.
const studyClamp=v=>Math.max(0,Math.min(1,v));
const studyEase=v=>{const p=studyClamp(v);return p*p*(3-2*p)};
const studyGrains=Array.from({length:24000},(_,i)=>{
 const u=sandNoise(i*17+2),v=sandNoise(i*17+3),j=sandNoise(i*17+4);
 return{u,v,j,x:280+720*u,y:210+290*v,size:.7+sandNoise(i*17+5)*1.4,color:['#cfb98f','#a78b60','#ebd8b1','#806846'][i%4]};
});
function studyHand(x,y,gesture,alpha=1){
 ctx.save();ctx.translate(x,y);ctx.globalAlpha=alpha;
 if(gesture!=='pour'){ctx.rotate(Math.PI/2);ctx.translate(0,100)}
 // Finger pads point down toward the sand; the wrist exits toward the upper right.
 const fill=ctx.createLinearGradient(-45,0,80,-150);fill.addColorStop(0,'#8b6e4e');fill.addColorStop(.6,'#513e2b');fill.addColorStop(1,'#251c14');
 ctx.fillStyle=fill;ctx.strokeStyle='#ba9466';ctx.lineWidth=1.2;
 ctx.beginPath();
 if(gesture==='pour'){
  ctx.moveTo(-40,-15);ctx.bezierCurveTo(-52,-10,-52,-26,-48,-43);ctx.lineTo(-40,-100);
  ctx.bezierCurveTo(-37,-116,-22,-112,-24,-97);ctx.lineTo(-27,-52);
  ctx.lineTo(-15,-117);ctx.bezierCurveTo(-12,-133,4,-129,1,-112);ctx.lineTo(-4,-50);
  ctx.lineTo(12,-109);ctx.bezierCurveTo(17,-125,31,-120,26,-104);ctx.lineTo(17,-45);
  ctx.lineTo(34,-86);ctx.bezierCurveTo(41,-100,53,-92,47,-78);ctx.lineTo(31,-24);
  ctx.bezierCurveTo(39,-22,46,-32,54,-36);ctx.bezierCurveTo(68,-41,73,-27,59,-18);
  ctx.bezierCurveTo(43,-3,36,21,12,31);ctx.lineTo(31,75);ctx.lineTo(-20,83);ctx.lineTo(-34,37);ctx.bezierCurveTo(-48,24,-46,2,-40,-15);
 }else{
  ctx.moveTo(-8,0);ctx.bezierCurveTo(-18,-4,-16,-15,-13,-30);ctx.lineTo(-6,-92);
  ctx.bezierCurveTo(-4,-108,12,-106,12,-90);ctx.lineTo(12,-42);
  ctx.bezierCurveTo(21,-66,36,-63,35,-44);ctx.bezierCurveTo(44,-60,58,-53,53,-34);
  ctx.bezierCurveTo(65,-48,77,-33,68,-18);ctx.bezierCurveTo(72,-8,78,0,89,-3);
  ctx.bezierCurveTo(106,-7,108,8,91,17);ctx.bezierCurveTo(72,27,65,42,47,43);
  ctx.lineTo(64,88);ctx.lineTo(13,97);ctx.lineTo(-1,51);ctx.bezierCurveTo(-14,34,-7,16,-8,0);
 }
 ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle='#95754f';ctx.lineWidth=1;
 ctx.beginPath();if(gesture==='pour'){ctx.moveTo(-21,-23);ctx.quadraticCurveTo(9,-5,28,-18);ctx.moveTo(-22,0);ctx.quadraticCurveTo(-8,25,17,14)}else{ctx.moveTo(13,-40);ctx.quadraticCurveTo(31,-22,48,-18);ctx.moveTo(15,9);ctx.quadraticCurveTo(38,32,63,16)}ctx.stroke();
 if(gesture!=='pour'){ctx.beginPath();ctx.ellipse(0,-15,5,10,0,0,Math.PI*2);ctx.fillStyle='#b49672';ctx.fill()}
 ctx.restore();
}
function studySweep(p){
 const row=Math.min(3,Math.floor(studyClamp(p)*4)),f=Math.min(1,p*4-row);
 return{x:row%2?925-570*f:355+570*f,y:270+row*60,row,f};
}
function drawSandStudy(t){
 ctx.globalAlpha=1;ctx.fillStyle='#000';ctx.fillRect(0,0,1280,720);
 text('K12 / SAND MOTION STUDY',60,48,16,'#cdb58a');text('教学大屏 · 沙画动作样片',60,105,36,'#eee0c1');
 const compact=studyEase((t-3)/3),wipe=studyClamp((t-6)/4),stand=studyClamp((t-10)/2),shrink=studyEase((t-12)/1);
 const scale=1-.43*shrink,ox=640*(1-scale),oy=65*shrink;
 ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
 for(let i=0;i<studyGrains.length;i++){
  const g=studyGrains[i],row=Math.min(2,Math.floor(g.v*3));
  const deposit=(row+(row%2?1-g.u:g.u))/3;
  if(t<3&&deposit>t/3)continue;
  let x=g.x+(300+680*g.u-g.x)*compact,y=g.y+(220+280*g.v-g.y)*compact;
  const inside=x>332&&x<948&&y>247&&y<473;
  if(inside&&t>=6){
   const band=Math.min(3,Math.floor((y-247)/56.5)),f=(x-332)/616;
   const when=(band+(band%2?1-f:f))/4,move=t>=10?1:studyEase((wipe-when)*16);
   // Sand is displaced to an edge, leaving dark negative space behind the finger.
   const edge=band%2?305+g.j*20:955+g.j*20;
   x+=(edge-x)*move;y+=(247+226*sandNoise(i*23+8)-y)*move;
  }
  if(t<3){const age=t/3-deposit;x+=(1-studyClamp(age*20))*(g.j-.5)*28;y-=(1-studyClamp(age*20))*36}
  ctx.fillStyle=g.color;ctx.fillRect(x,y,g.size,g.size);
 }
 // A small portion of sand is pulled down from the base to form the stand.
 if(t>=10){for(let i=0;i<2600;i++){const u=sandNoise(i*11+1),v=sandNoise(i*11+2);const y=490+v*65;if(v>stand)continue;const foot=v>.76;ctx.fillStyle=i%3?'#b99d70':'#e3cea5';ctx.fillRect(640+(u-.5)*(foot?175:36),y,.8+sandNoise(i+3),1.1)}}
 if(t<3){
  const p=studyClamp(t/3),row=Math.min(2,Math.floor(p*3)),f=p*3-row,x=row%2?1000-720*f:280+720*f,y=245+row*95;
  studyHand(x,y-40,'pour',studyClamp(t/.3));
  for(let k=0;k<120;k++){const f=(t*2+sandNoise(k*31))%1;ctx.fillStyle=k%3?'#bda171':'#e7d0a4';ctx.globalAlpha=.7;ctx.fillRect(x+(sandNoise(k*7)-.5)*(18+f*80),y-10+f*65,1,1.4)}ctx.globalAlpha=1;
 }else if(t<6){
  const p=(t-3)/3,edge=Math.min(3,Math.floor(p*4)),f=p*4-edge;
  const pos=[[300+680*f,220],[980,220+280*f],[980-680*f,500],[300,500-280*f]][edge];studyHand(pos[0],pos[1],'push');
 }else if(t<10){const pos=studySweep(wipe);studyHand(pos.x,pos.y,'push');
 }else if(t<12){studyHand(640,490+stand*65,'push',1-studyEase((t-11.65)/.35))}
 ctx.restore();
 if(t>=13)text('教学大屏',640,420,22,'#dcc69f','center');
 const label=t<3?'01  撒沙铺出块面':t<6?'02  指腹推齐边缘':t<10?'03  推开沙粒，留出屏幕':t<12?'04  拖出底座与支架':t<13?'画完，缩小归位':'完成组件 · 保留沙粒与留白';
 text(label,60,635,28,'#eee0c1');text('动作风格试作 · 程序绘制',60,677,17,'#ad9c7f');
}
window.drawSandStudy=drawSandStudy;
