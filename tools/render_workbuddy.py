"""WorkBuddy guide. Run on Windows with Pillow and imageio-ffmpeg installed."""
import json
from math import cos, sin, pi, exp, hypot
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import imageio_ffmpeg
from render_paradigm_guides import font, FPS, OUT

ROOT = Path(__file__).resolve().parents[1]
REPLAYS = json.loads((ROOT/'src/features/models/mi-replay.json').read_text('utf8'))
WHITE, CYAN, VIOLET, DIM = '#edf7ff', '#74e6ff', '#c0afff', '#a0b7cb'
STEEL, GRID, DARK, AMBER = '#598597', '#1c3b4d', '#06131e', '#ffbe83'
S = 1.5
SIZE = (1440,810)


def ease(x):
    x = min(1,max(0,x))
    return x*x*(3-2*x)


def mix(a,b,p):
    return tuple(round(a+(b-a)*p) for a,b in zip(bytes.fromhex(a[1:]),bytes.fromhex(b[1:])))


def curve(a,b,c,d):
    def point(t):
        return tuple((1-t)**3*w+3*t*(1-t)**2*x+3*t*t*(1-t)*y+t**3*z for w,x,y,z in zip(a,b,c,d))
    return [point(i/40) for i in range(41)]


class Canvas:
    def __init__(self):
        self.im=Image.new('RGB',SIZE)
        self.d=ImageDraw.Draw(self.im)

    def line(self,pts,color=CYAN,w=2):
        self.d.line([(S*x,S*y) for x,y in pts],color,max(1,round(S*w)),joint='curve')

    def rect(self,x,y,w,h,edge=GRID,fill=None,r=8,lw=1):
        self.d.rounded_rectangle((S*x,S*y,S*(x+w),S*(y+h)),S*r,fill,edge,round(lw*S))

    def circle(self,x,y,r,edge=CYAN,fill=None,w=1):
        self.d.ellipse((S*(x-r),S*(y-r),S*(x+r),S*(y+r)),fill,edge,round(w*S))

    def txt(self,x,y,text,size=24,color=WHITE,anchor='mm',bold=False):
        self.d.text((S*x,S*y),text,font=font(round(size*S),bold),anchor=anchor,fill=color)

    def pulse(self,x,y,t,r=5,color=CYAN):
        p=t%1
        self.circle(x,y,r+14*p,mix(color,'#020b16',p))
        self.circle(x,y,r,color,color)
        self.circle(x,y,r*.42,WHITE,WHITE)

    def flow(self,pts,t,color=CYAN):
        self.line(pts,STEEL,1.5)
        k=int(t%1*len(pts))
        self.line(pts[max(0,k-6):k+1],color,2)
        self.circle(*pts[k],3,WHITE,WHITE)

    def wave(self,x,y,width,height,t,j=0,color=CYAN):
        self.line([(x,y),(x+width,y)],GRID,1)
        def sample(i):
            u=(i+t*50)*.21+j*8
            return y+height*((.55+.24*cos(u*.15))*sin(u)+.21*cos(u*2.54)+.16*sin(.29*u))
        self.line([(x+i,sample(i)) for i in range(width+1)],color,1.6)

    def arrow(self,x,y,scale=1,color=CYAN):
        self.line([(x+scale*dx,y+scale*dy) for dx,dy in [(-32,0),(30,0),(9,-22),(30,0),(9,22)]],color,4)

    def finish(self):
        haze=self.im.reduce(6).filter(ImageFilter.GaussianBlur(2.3))
        haze=haze.point(lambda v: round(.53*v))
        return ImageChops.add(self.im,haze.resize(SIZE,Image.Resampling.BILINEAR))


def desk(c,t,poster):
    # Seated profile, cap and lead to the acquisition unit.
    head=[(221,253),(222,224),(240,224),(246,219),(247,209),(251,206),(247,201),
          (252,198),(250,191),(261,188),(260,184),(248,168),(246,146)]
    c.line(head,'#c2dce7',2)
    c.line([(227,163),(237,161),(242,163)],STEEL)
    c.line([(231,169),(239,170)],WHITE)
    c.line([(231,213),(218,223),(208,220)],STEEL,1)
    c.line([(169,243),(173,220),(156,200),(148,174)],DIM)
    c.line(curve((191,186),(171,163),(178,215),(193,203)),DIM)
    c.line([(187,185),(189,191),(184,195)],STEEL,1)
    cap=curve((148,197),(98,74),(253,73),(252,156))
    brim=curve((252,156),(171,136),(195,169),(148,197))
    c.d.polygon([(x*S,y*S) for x,y in cap+brim],DARK)
    c.line(cap+brim,CYAN)
    for i in range(1,6):
        p=i/6
        a,b=cap[round(p*40)],brim[40-round(p*40)]
        c.line(curve(a,(a[0]-4,a[1]),(b[0]-17,b[1]-10),b),STEEL,1)
        row=[(x*(1-p)+u*p,y*(1-p)+v*p) for (x,y),(u,v) in zip(cap,reversed(brim))]
        c.line(row,GRID,1)
        for k in (8,15,22,29,35):
            c.circle(*row[k],2,CYAN,CYAN)
    for j,(x,y) in enumerate([(153,146),(186,124),(222,130)]):
        c.pulse(x,y,t*.65+j/3,3)
    c.line(curve((84,382),(91,298),(80,270),(171,237)),DIM,2)
    c.line([(155,244),(194,269),(224,245),(246,262),(261,320)],DIM)
    c.line([(195,270),(211,283),(227,251)],STEEL,1)
    c.line(curve((147,347),(118,270),(207,225),(235,306)),DIM)
    c.line([(154,308),(203,370),(246,382),(380,382),(389,368),(267,348),(233,302)],DIM)
    c.line([(259,351),(241,366)],STEEL,1)
    c.line([(388,367),(420,359),(457,365),(480,379),(470,381),(450,375),(407,382),(380,382)],DIM)
    c.line([(434,370),(451,371),(467,381)],STEEL,1)
    # Monitor, gaze and keyboard.
    c.rect(517,102,354,215,STEEL,'#020a10',9,2)
    c.rect(526,111,336,194,GRID,None,5)
    c.line([(656,318),(648,354),(739,354),(731,318)],STEEL)
    c.line([(623,355),(767,355)],DIM,3)
    c.line([(35,385),(898,385)],STEEL)
    c.line([(481,382),(497,370),(597,370),(625,382),(481,382)],STEEL)
    for i in range(9):
        x=491+13*i
        c.line([(x,379),(x+7,379)],DIM,2)
    for i in range(26):
        x=273+i*9
        c.line([(x,170+i*1.14),(x+3,170+i*1.14)],'#385968',1)
    c.line([(665,205),(723,205)],WHITE,3)
    c.line([(694,176),(694,234)],WHITE,3)
    c.txt(694,268,'注视中心',22,DIM)
    c.rect(42,318,83,60,STEEL,DARK,6,2)
    for j in range(4):
        c.circle(59+j*16,337,3,CYAN if t>1 or poster else STEEL,CYAN if t>1 or poster else STEEL)
    c.wave(53,360,59,9,t)
    c.flow(curve((146,183),(65,203),(83,241),(83,317)),t*.65)
    c.line([(142,127),(104,95),(45,95)],STEEL,1)
    c.txt(44,76,'脑电帽',22,CYAN,'lm')
    c.txt(85,407,'放大器',20,CYAN)
    c.txt(694,78,'提示屏',22,CYAN)
    c.txt(353,310,'双臂有支撑',23,WHITE)
    c.line([(353,330),(353,356)],STEEL)
    if poster or t>2:
        c.pulse(353,356,t*.7,3)
    if not poster:
        x=265+255*ease((t-2.5)/1.5)
        c.circle(x,170+(x-265)*.122,3,WHITE,WHITE)
    return '坐稳，双手放松，视线对准提示屏。'


def channels(c,t,poster):
    x,y,r=239,246,139
    c.line([(214,109),(239,87),(264,109)],DIM)
    for sign in (-1,1):
        c.line(curve((x+sign*137,217),(x+sign*175,195),(x+sign*175,294),(x+sign*137,274)),DIM)
    c.circle(x,y,r,DIM,DARK,2)
    for k in (-1,1):
        c.line(curve((x,109),(x+120*k,161),(x+120*k,331),(x,382)),GRID)
        c.line(curve((103,y),(170,y+105*k),(308,y+105*k),(375,y)),GRID)
    for rad,n in [(114,16),(70,10)]:
        for j in range(n):
            a=(j+.5)*2*pi/n
            c.circle(x+cos(a)*rad,y+sin(a)*rad,3,STEEL,STEEL)
    c.line([(102,y),(376,y)],STEEL,1)
    for j,(name,col) in enumerate(zip(['C3','Cz','C4'],[CYAN,VIOLET,CYAN])):
        xx=x+83*(j-1)
        c.pulse(xx,y,t*.6+j*.25,6,col)
        c.txt(xx,y-29,name,24,WHITE,bold=True)
        yy=160+84*j
        c.txt(527,yy,name,23,col)
        c.wave(568,yy,315,26,t,j,col)
        c.flow(curve((391,246),(449,246),(455,yy),(492,yy)),t*.7+j/4,col)
    c.txt(694,92,'32 通道     /     500 Hz',24,WHITE)
    c.txt(694,388,'示意波形 · 仅展示 3 路',21,DIM)
    return '核对中央区电极位置，检查各通道波形。'

PHASES=[(0,'注视',DIM),(2,'提示',VIOLET),(3,'想象',CYAN),(6,'休息',DIM)]


def timeline(c,t,poster,review=False):
    i=next(j for j,end in enumerate([2,3,6,8]) if t<end) if not review else 2
    for j,(start,name,col) in enumerate(PHASES):
        x=100+96*start
        x2=100+96*([2,3,6,8][j])
        if i==j:
            c.rect(x,189,x2-x,180,None,'#0b222e',2)
        c.line([(x,189),(x,369)],STEEL,1)
        c.txt(x,388,str(start)+'s',20,DIM)
        c.txt((x+x2)/2,345,name,24,col if i==j else DIM,bold=i==j)
    c.line([(868,189),(868,369)],STEEL,1)
    c.txt(868,388,'8s',20,DIM)
    for j,name in enumerate(['C3','Cz','C4']):
        y=211+46*j
        c.txt(66,y,name,19,DIM)
        c.wave(100,y,768,18,0,j,STEEL if not review else CYAN)
    if review:
        for p,num in [(384,1500),(672,3000)]:
            c.line([(p,163),(p,367)],CYAN)
            c.txt(p,139,str(num),27,WHITE,bold=True)
        c.txt(528,92,'样本索引  /  500 Hz',22,CYAN)
        c.line([(384,175),(672,175)],CYAN)
        c.pulse(384+288*ease(t/2),175,t*.8,4)
        if t>1.65:
            c.rect(404,235,248,55,GRID,DARK)
            c.txt(529,262,'3 秒 · 1500 个样本',23,WHITE,bold=True)
        return '用实际事件截取想象段，另行标记眨眼和动作干扰。'
    c.txt(92,122,f'{t:04.1f} s',30,CYAN,'lm',True)
    c.txt(868,122,'事件  '+str(101+i),25,VIOLET,'rm')
    if i==1:
        c.arrow(484,119,1.25)
    elif i==3:
        c.txt(484,120,'休息',34,WHITE)
    else:
        c.line([(460,120),(508,120)],WHITE,4)
        c.line([(484,96),(484,144)],WHITE,4)
    x=100+t*96
    c.line([(x,182),(x,370)],WHITE,2)
    c.pulse(x,182,t,4)
    return ['注视中央十字，准备开始。','记住方向。','箭头消失后，想象右手反复握拳，手保持不动。','停止想象，放松双手。'][i]


def taskbar(c,y,selection,t,warning=False):
    color=AMBER if warning else CYAN
    x=207+selection*273
    for j,name in enumerate(['总结要点','提取待办','生成提纲']):
        xx=207+j*273
        col=mix(DIM,color,max(0,1-abs(selection-j)))
        for k in range(3):
            yy=y-25+k*14
            if j==1:
                c.line([(xx-29,yy),(xx-25,yy+4),(xx-18,yy-5)],col,2.5)
            if j==2 and k:
                c.line([(xx-22,yy-14),(xx-22,yy),(xx-12,yy)],col,2)
            c.line([(xx-7 if j==1 or (j==2 and k) else xx-26,yy),(xx+27-9*(k%2),yy)],col,3)
        c.txt(xx,y+40,name,26,col,bold=abs(selection-j)<.25)
    c.line([(116,y+77),(844,y+77)],GRID)
    c.line([(x-89,y+77),(x+89,y+77)],color,3)
    c.pulse(x,y+77,.6*t,4,color)


def meeting(c,t,poster):
    c.txt(89,106,'周五  /  原型评审',24,CYAN,'lm')
    sentence='小林负责整理反馈，验收日期待定。'
    c.txt(89,172,sentence,37,WHITE,'lm',True)
    for j,(a,b) in enumerate([(89,163),(237,385),(422,644)]):
        c.line([(a,207),(a+(b-a)*ease((t-j*.7)/.8),207)],VIOLET,2)
    taskbar(c,304,1 if poster else 0,t)
    return '准备请 WorkBuddy 把会议记录整理成待办清单。'


def decode(c,t,poster):
    for j in range(3):
        c.wave(78,176+58*j,237,20,t,j)
    c.txt(197,112,'运动想象',26,WHITE)
    c.txt(197,358,'波形示意',22,DIM)
    for x in (332,583):
        c.flow(curve((x,234),(x+21,234),(x+29,234),(x+50,234)),t*.8)
    record=next(d for d in REPLAYS if d['id']=='bciciii3a')['trials'][4]
    for j,(key,title) in enumerate(zip(['left_hand','right_hand','foot','tongue'],['左手','右手','脚','舌'])):
        y=164+j*45
        color=VIOLET if key==record['predictedClass'] else DIM
        c.txt(410,y,title,21,color,'lm')
        c.line([(466,y),(565,y)],GRID,6)
        score=record['probabilities'][key]
        c.line([(466,y),(466+99*score*ease(t),y)],color,6)
    c.txt(479,112,'离线预测',26,WHITE)
    c.txt(479,358,'III-IIIa  ·  S01 #05',21,DIM)
    c.circle(753,234,77,STEEL,DARK)
    c.txt(753,112,'桌面指令',26,WHITE)
    if t>1:
        c.arrow(753,234,1.5*ease((t-1)*2))
        c.txt(753,358,'右移一项',25,CYAN)
    return '模型预测为右手，桌面焦点将向右移动。'


def choose(c,t,poster):
    moving=ease((t-.5)/1.4)
    if t<2.7:
        c.arrow(286+195*moving,155,1.1)
        c.txt(480,96,'右手想象',26,WHITE)
    else:
        c.txt(480,96,'空闲模拟',26,WHITE)
        c.circle(480,158,23,CYAN,None,3)
    taskbar(c,296,moving,t)
    return '焦点右移，选中「提取待办」。' if t<2.7 else '阅读时没有控制意图，焦点保持不动。'


def correction(c,t,poster):
    undo=t>=2.8
    c.txt(480,98,'另一个样本  ·  误判回放   /   IV-2a  ·  S01 #03',23,DIM)
    c.txt(287,168,'提示右手',29,WHITE)
    c.arrow(480,168,-.85,AMBER)
    c.txt(672,168,'预测左手',29,AMBER)
    taskbar(c,296,1-ease((t-.36)/1.1)+ease(t-2.8),t,not undo)
    return '人工返回重选，恢复「提取待办」。' if undo else '如果方向识别错了，先暂停交接。'


def handoff(c,t,poster):
    c.txt(84,106,'WorkBuddy   /   任务草稿',28,CYAN,'lm',True)
    c.txt(84,176,'请按事项、负责人、截止日期列出待办。',32,WHITE,'lm')
    c.txt(84,225,'未明确的信息标为待定。',30,WHITE,'lm')
    c.line([(84,268),(862,268)],GRID,1)
    c.txt(84,308,'会议记录',21,DIM,'lm')
    c.txt(84,355,'周五评审原型。小林负责整理反馈，验收日期待定。',26,WHITE,'lm')
    ok=t>2.6
    col=CYAN if ok else VIOLET
    c.rect(648,80,208,51,col,DARK,25)
    c.txt(752,105,'可复制任务' if ok else '确认草稿',23,col)
    x=839-45*ease((t-1)/1.6)
    y=247-128*ease((t-1)/1.6)
    if t<3.3:
        c.line([(x,y),(x+5,y+29),(x+12,y+20),(x+24,y+34),(x+30,y+29),(x+18,y+15),(x+29,y+12),(x,y)],WHITE,2)
    if 2.6<t<3.6:
        c.pulse(794,119,t-2.6,3)
    return '在本地检查草稿，只复制任务文字。' if not ok else '粘贴到 WorkBuddy，核对无误后由用户发送。'


SETUP=[
    (5,'布置工作台',desk),
    (5,'核对电极与波形',channels),
    (8,'同步记录一次试验',timeline),
    (5,'核对分析窗口',lambda c,t,p: timeline(c,t,p,True))
]
APPLICATION=[
    (5,'从会议记录提取待办',meeting),
    (5,'脑电如何变成指令',decode),
    (5,'选择桌面任务',choose),
    (5,'选错了怎么办？',correction),
    (6,'复核并交接',handoff)
]


def frame(scenes,i,t,poster=False):
    c=Canvas()
    length,title,draw=scenes[i]
    caption=draw(c,t,poster)
    mode='设备布置' if scenes is SETUP else '典型应用'
    c.txt(42,33,mode+'   /   '+title,25,WHITE,'lm',True)
    c.txt(918,33,f'流程示意    0{i+1} / 0{len(scenes)}',19,DIM,'rm')
    c.txt(480,433,caption,28,WHITE)
    width=876/len(scenes)
    if not poster:
        for j in range(len(scenes)):
            x=42+j*width
            c.line([(x,486),(x+width-9,486)],GRID)
            if j<=i:
                p=1 if j<i else t/length
                c.line([(x,486),(x+(width-9)*p,486)],CYAN,2)
    return c.finish()


def render(scenes,suffix):
    path=OUT/('workbuddy-'+suffix)
    frame(scenes,0,4,True).save(path.with_suffix('.webp'),quality=94)
    video=imageio_ffmpeg.write_frames(str(path.with_suffix('.mp4')),SIZE,fps=FPS,codec='libx264',
        quality=None,macro_block_size=1,output_params=['-threads','4','-vf','scale=1280:720','-crf','18','-movflags','+faststart'])
    video.send(None)
    try:
        prior=None
        for i,(length,_,_) in enumerate(scenes):
            for n in range(length*FPS):
                im=frame(scenes,i,n/FPS)
                if prior is not None and n<6:
                    im=Image.blend(prior,im,ease((n+1)/6))
                video.send(im.tobytes())
            prior=im
    finally:
        video.close()


if __name__=='__main__':
    render(SETUP,'setup')
    render(APPLICATION,'application')
