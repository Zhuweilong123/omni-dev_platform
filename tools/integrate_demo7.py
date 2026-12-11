"""Rebuild the embedded atlas from the original demo, preserving its visuals."""
from pathlib import Path
import json
import shutil

root = Path(__file__).resolve().parents[1]
source = root.parent / 'brain-regions_demo7.html'
destination = root / 'public' / 'atlas-demo7'
destination.mkdir(parents=True, exist_ok=True)
html = source.read_text(encoding='utf-8')
html = html.replace('./demo6-assets/three.min.js', './three.min.js')
html = html.replace('脑区图谱 · DEMO 07 / 弱光沟回', '全脑图谱 · 开发资源导航')
start = html.index(" $('ls').innerHTML=r[tab].map")
end = html.index('\n', start)
html = html[:start] + """ const ids=[['left-frontal','right-frontal'],['left-parietal','right-parietal'],['left-temporal'],['right-temporal'],['left-occipital','right-occipital'],['cerebellum'],['brainstem']][R.indexOf(r)];
 const tabs={ds:'datasets',md:'models',ap:'applications'},labels={ds:'数据集',md:'模型',ap:'应用场景'};
 $('ls').replaceChildren(...ids.map(id=>{
   const li=document.createElement('li'),a=document.createElement('a');
   const name=ids.length>1?(id.startsWith('left-')?'左':'右')+r.n:r.n;
   a.textContent='进入'+name+' · '+labels[tab]+' →';
   a.href='../../#/regions/'+id+'/'+tabs[tab];a.target='_top';
   a.onclick=e=>{if(e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();diveInto(r,a.hash)};
   li.append(a);return li;
 }));""" + html[end:]
html = html.replace('</style>', 'body.diving #chips,body.diving #bar,body.diving #top{opacity:0!important;transition:opacity .3s}#ls a{display:block;padding:12px 0;color:var(--rc);text-decoration:none}#ls a:hover{text-decoration:underline}#ls a:focus-visible{outline:2px solid var(--rc)}\n</style>')
# Returning from a resource page skips the introductory flight.
def patch(old, new):
    global html
    assert html.count(old) == 1, 'demo7 hook changed: ' + old[:60]
    html = html.replace(old, new)

# Camera dive: entering a region flies the camera into it (diveK 0..1), tints the screen with
# the region colour and then hands over to the resource page. Coming back reverses the move.
patch(" const dt=Math.min(clock.getDelta(),.05);U.uT.value+=dt;",
      " const dt=Math.min(clock.getDelta(),.05);U.uT.value+=dt;\n"
      " if(dive){diveK=Math.min(1,diveK+dt/.85);if(diveK>=1)finishDive()}else diveK=Math.max(0,diveK-dt*1.1);")
patch("const fovTarget=55+(flying?flightSpeed*13:0);",
      "const fovTarget=55+(flying?flightSpeed*13:0)+diveK*24;")
patch("flash.style.opacity=reduce||sel?0:Math.exp(-Math.pow((pp-.505)/.014,2))*.52;",
      "flash.style.opacity=reduce?0:Math.max(diveK*diveK*.96,sel?0:Math.exp(-Math.pow((pp-.505)/.014,2))*.52);"
      "updWarp();")
patch("camT.copy(c).add(new T.Vector3(0,.3,3.4));",
      "camT.copy(c).add(new T.Vector3(0,.3-.2*diveK,3.4-2.7*diveK));")
patch("lookT.copy(c).add(new T.Vector3(innerWidth>700?1.1:0,0,0))",
      "lookT.copy(c).add(new T.Vector3(innerWidth>700?1.1*(1-diveK):0,0,0))")
VIEW_HOOK = r"""
let diveK=0,dive=null;
const warpU={uK:{value:0},uPix:{value:rd.getPixelRatio()},uCol:{value:new T.Color('#fff')}};
const warp=(()=>{const N=1500,pos=new Float32Array(N*3);
 for(let i=0;i<N;i++){const a=Math.random()*6.283,r=1.2+Math.pow(Math.random(),.6)*9;pos.set([Math.cos(a)*r,Math.sin(a)*r*.7,-Math.random()*40],i*3)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));
 const m=new T.ShaderMaterial({uniforms:warpU,transparent:true,depthWrite:false,depthTest:false,
  vertexShader:'uniform float uK,uPix;varying float vA;void main(){vec3 p=position;p.z=mod(p.z+uK*70.,40.)-40.;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vA=smoothstep(0.,6.,-mv.z)*(1.-smoothstep(26.,40.,-mv.z))*sin(min(1.,uK*1.1)*3.14159);gl_PointSize=min(46.,uPix*(70.+uK*110.)/max(-mv.z,.4));}',
  fragmentShader:'uniform vec3 uCol;varying float vA;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(uCol,pow(1.-d*2.,1.2)*vA);}'});
 const o=new T.Points(g,m);o.frustumCulled=false;o.visible=false;sc.add(o);return o})();
function updWarp(){warp.visible=!reduce&&diveK>.01;if(!warp.visible)return;warp.position.copy(cam.position);warp.quaternion.copy(cam.quaternion);warpU.uK.value=diveK}
function tintFlash(c){warpU.uCol.value.set(c).lerp(new T.Color('#fff'),.35);flash.style.background='radial-gradient(ellipse at center,#fff 0%,color-mix(in srgb,'+c+' 38%,#fff) 34%,'+c+' 100%)'}
function finishDive(){if(!dive)return;const d=dive;dive=null;
 try{sessionStorage.setItem('atlasDive',JSON.stringify({color:d.color,at:Date.now()}))}catch{}
 top.location.hash=d.hash}
function diveInto(r,hash){if(dive)return;dive={hash,color:r.c};if(reduce){finishDive();return}tintFlash(r.c);document.body.classList.add('diving');$('pn').classList.remove('on');setTimeout(finishDive,2600)}
const params=new URLSearchParams(location.search);
if(params.has('view'))$('viewBrain').click();
const fromId=params.get('from'),fromGroup=[['left-frontal','right-frontal'],['left-parietal','right-parietal'],['left-temporal'],['right-temporal'],['left-occipital','right-occipital'],['cerebellum'],['brainstem']].findIndex(g=>g.includes(fromId));
if(fromGroup>=0&&!reduce){
 // Start inside the region we just left, then pull back out to the whole brain.
 const r=R[fromGroup],k=r.ctr;sel=r;
 qT.setFromAxisAngle(AY,Math.hypot(k[0],k[2]+.2)<.5?0:Math.atan2(-k[0],k[2]));brain.quaternion.copy(qT);brain.updateMatrixWorld(true);
 const c=new T.Vector3(...k);brain.localToWorld(c);cam.position.copy(c).add(new T.Vector3(0,.1,.7));look.copy(c);cam.lookAt(look);
 diveK=1;tintFlash(r.c);setTimeout(()=>{sel=null},60);
}
loop();
</script>"""
html = html.replace('loop();\n</script>', VIEW_HOOK.lstrip('\n'), 1)
# Keep the ~14 MB mesh payload out of the HTML: the page shell renders at once and the
# data is fetched (and can be cached and compressed) as its own file.
data_open = '<script id="anatomical-data" type="application/json">'
data_start = html.index(data_open)
data_end = html.index('</script>', data_start)
payload = html[data_start + len(data_open):data_end]
json.loads(payload)  # fail the build if the embedded data is not valid JSON
destination.joinpath('anatomical-data.json').write_text(payload, encoding='utf-8')
html = html[:data_start] + html[data_end + len('</script>'):]
loader = ('<div id="atlas-loading" role="status" style="position:fixed;inset:0;display:grid;place-items:center;'
          'color:#705d86;font:14px system-ui,sans-serif;pointer-events:none">正在加载脑模型…</div>\n')
html = html.replace('<script src="./three.min.js"></script>',
                    '<link rel="preload" href="./anatomical-data.json" as="fetch" crossorigin>\n' + loader + '<script src="./three.min.js"></script>', 1)
read_old = "const anatomy=JSON.parse(document.getElementById('anatomical-data').textContent);"
clear_old = "anatomy.length=0;document.getElementById('anatomical-data').textContent='';"
assert html.count(read_old) == 1 and html.count(clear_old) == 1, 'demo7 data hooks changed'
html = html.replace(read_old, "const anatomy=await (await fetch('./anatomical-data.json')).json();")
html = html.replace(clear_old, "anatomy.length=0;document.getElementById('atlas-loading')?.remove();")
# A module script is deferred, runs after three.min.js and allows the top-level await above.
main_open = html.rindex('<script>')
html = html[:main_open] + '<script type="module">' + html[main_open + len('<script>'):]
destination.joinpath('index.html').write_text(html, encoding='utf-8')
shutil.copyfile(root.parent / 'demo6-assets' / 'three.min.js', destination / 'three.min.js')
print('Integrated Demo 7 and local Three.js into public/atlas-demo7')
