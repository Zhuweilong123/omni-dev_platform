"""Render the eight protocol illustrations used in the paradigm guide."""
from pathlib import Path
from math import sin, cos, pi, exp
from functools import lru_cache
import imageio_ffmpeg
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / "public" / "paradigm-media"
W, H, FPS = 768, 432, 24
INK, MUTED, PAPER = "#ffffff", "#ffffff", "#000000"
DATA = [
    ("rest", "静息态", "#bba2ff", "口令提示", "O1 · Oz · O2", "比较睁闭眼基线",
     ["正对注视点坐好，按口令切换睁眼或闭眼。", "检查枕区通道与参考设置，在采集端预览波形。", "把睁眼和闭眼起止标记写入同一条时间轴。"],
     ["先记录安静睁眼片段，保留起止标记。", "闭眼后继续记录，备注眨眼和身体移动。", "比较清洁片段的功率谱，观察枕区节律变化。"]),
    ("mi", "运动想象", "#58e0c4", "方向提示屏", "C3 · Cz · C4", "想象动作控制小车",
     ["将方向提示屏放在参与者正前方，双手放松。", "核对中央区通道，让放大器连续记录脑电。", "提示出现时写入左右手类别，并标记休息段。"],
     ["看到左向提示，保持双手放松。", "想象左手动作，截取提示后的脑电片段。", "将分类结果映射为小车左转，观察离线回放。"]),
    ("ssvep", "视觉稳态响应", "#76bcff", "多目标显示屏", "O1 · Oz · O2", "注视目标选择字符",
     ["在参与者正前方呈现目标，固定各目标位置。", "检查枕区通道，预览脑电并记录刺激参数。", "同步写入目标编号和刺激起止时间。"],
     ["提示参与者注视字母 B 所在位置。", "采集注视时段，比较各目标对应的频率响应。", "把解码得到的目标编号映射为字母 B。"]),
    ("erp", "事件相关电位", "#ffb365", "耳机与按键", "Fz · Cz · Pz", "听觉目标检测",
     ["参与者戴好耳机，手边放置反应键。", "检查中线通道，连接放大器与记录电脑。", "标准音、目标音和按键分别写入事件轨。"],
     ["依次呈现标准音，偶尔插入目标音。", "听到目标音后按键，单独记录反应时刻。", "按声音起点对齐试次，分别平均并比较响应。"])
]

@lru_cache(None)
def font(size, bold=False):
    return ImageFont.truetype("C:/Windows/Fonts/msyh" + ("bd" if bold else "") + ".ttc", size)

def label(d, xy, value, size=19, color=INK, bold=False, anchor="mm"):
    d.text(xy, value, font=font(size,bold), fill=color, anchor=anchor)

def box(d, rect, fill="#000000", edge="#ffffff", radius=12):
    d.rounded_rectangle(rect, radius, fill=fill, outline=edge, width=2)

def trace(d,x,y,w,h,t,color,kind=0):
    def sample(s):
        if kind==2: return .92*exp(-((s-.53)/.085)**2)-.37*exp(-((s-.40)/.06)**2)+.04*sin(s*38)
        return (.72*sin(s*49+t)+.16*sin(s*92+t))*(.8+.19*cos(s*6))*(1 if kind==1 else .48)
    d.line([(x+j,y-h*sample(j/w)) for j in range(w+1)],fill=color,width=3)

def scope_grid(d, bounds):
    x0,y0,x1,y1=bounds
    for x in range(x0,x1+1,24):
        d.line((x,y0,x,y1),fill="#000000")
    for y in range(y0,y1+1,20):
        d.line((x0,y,x1,y),fill="#000000")

def sweep(d, bounds, t, c):
    x0,y0,x1,y1=bounds
    x=x0+round((x1-x0)*t/3)
    d.line((x,y0,x,y1),fill="#ffffff")
    d.polygon([(x-3,y0),(x+3,y0),(x,y0+5)],fill=c)

def setup(d,i,step,t,c,device,sites):
    # The participant faces the task device; separate signal and marker paths.
    box(d,(24,86,248,295));box(d,(267,86,741,295))
    label(d,(136,108),"电极位置示例",18)
    x,y=136,185
    d.ellipse((x-47,y-55,x+47,y+55),fill="#000000",outline=MUTED,width=2)
    d.line([(x-7,y-53),(x,y-63),(x+7,y-53)],fill=MUTED,width=2)
    dots=[(-20,30),(0,38),(20,30)] if i in (0,2) else ([(-28,0),(0,0),(28,0)] if i==1 else [(0,-26),(0,0),(0,26)])
    for width in (17,33):
        d.ellipse((x-width,y-54,x+width,y+54),outline="#000000")
    for dy in (-22,0,22):
        reach=int(45*(1-(dy/55)**2)**.5)
        d.line((x-reach,y+dy,x+reach,y+dy),fill="#000000")
    for dx,dy in dots:
        r=9+round(2*sin(t*2*pi/3))
        d.ellipse((x+dx-r,y+dy-r,x+dx+r,y+dy+r),outline="#ffffff")
        d.ellipse((x+dx-5,y+dy-5,x+dx+5,y+dy+5),fill=c)
        d.point((x+dx,y+dy),fill=INK)
    label(d,(136,270),sites,19,c,True)
    labels=[device,"参与者","放大器","记录电脑"]
    for j,(xx,name) in enumerate(zip([327,445,563,681],labels)):
        active=(j<=1 and step==0) or (j in (1,2) and step==1) or (j==3 and step==2)
        col=c if active else MUTED
        if j in (0,3):
            if i==3 and j==0:
                d.arc((xx-22,135,xx+22,179),180,360,fill=col,width=4)
                for a in (-20,14):box(d,(xx+a,153,xx+a+7,171),col,col,2)
            elif i==0 and j==0:label(d,(xx,154),"＋",32,col)
            else:
                box(d,(xx-27,134,xx+27,169),"#000000",col,4)
                d.line((xx,169,xx,178,xx+15,178),fill=col,width=2)
                if j==3:trace(d,xx-20,152,40,10,t,col)
                else:label(d,(xx,151),"←" if i==1 else "A  B",18,col)
        elif j==1:
            d.ellipse((xx-13,130,xx+13,156),outline=col,width=3)
            d.arc((xx-24,155,xx+24,199),185,355,fill=col,width=3)
        else:
            box(d,(xx-24,140,xx+24,169),"#000000",col,5)
            for a in range(3):d.ellipse((xx-15+a*10,150,xx-10+a*10,155),fill=col)
        label(d,(xx,203),name,16,col,active)
        if j<3:
            d.line((xx+30,157,xx+81,157),fill="#ffffff",width=2)
            p=xx+30+int(t%1*48);d.ellipse((p-3,154,p+3,160),fill=c)
    d.line([(327,220),(327,248),(681,248),(681,221)],fill=c,width=2)
    if step==2:
        px=327+int(354*t/3)
        d.line((max(327,px-19),248,px,248),fill=INK,width=3)
    label(d,(510,272),["人工标记条件切换","同步方向提示","同步目标编号","同步声音及按键"][i],16,c)

def application(d,i,step,t,c):
    box(d,(24,86,744,295))
    if i==0:
        scope_grid(d,(172,112,549,270))
        sweep(d,(172,112,549,270),t,c)
        for j,name in enumerate(["睁眼片段","闭眼片段"]):
            y=151+j*79;label(d,(102,y),name,19,c,step==j)
            if step>=j:trace(d,178,y,370,26,t,c,j)
        label(d,(638,181),["睁眼","闭眼","比较节律"][step],23,c,True)
    elif i==1:
        label(d,(177,181),"←",64,c,True);label(d,(177,247),["方向提示","想象左手","预测：左手"][step],20)
        scope_grid(d,(332,109,695,276))
        d.line([(360,254),(480,254),(480,145),(660,145)],fill="#ffffff",width=36)
        p=min(1,t/2.6) if step==2 else 0
        x,y=480-119*max(0,(p-.5)*2),147+106*min(1,p*2)
        # The car approaches the bend and exits to the left.
        for a in (-11,9):
            for b in (-12,7):
                box(d,(x+a,y+b,x+a+5,y+b+5),MUTED,MUTED,2)
        box(d,(x-15,y-8,x+15,y+8),c,c,4)
        box(d,(x-7,y-6,x+5,y+6),"#000000",c,2)
    elif i==2:
        for j,char in enumerate("ABCD"):
            x,y=84+j%2*122,110+j//2*82
            box(d,(x,y,x+96,y+64),c if j==1 else PAPER,c if j==1 else "#ffffff")
            label(d,(x+48,y+31),char,29,PAPER if j==1 else c,j==1)
        if step==0:label(d,(530,188),"注视 B",30,c,True)
        elif step==1:
            scope_grid(d,(411,130,674,227))
            for j,h in enumerate([25,79,32,17]):
                h=round(h*min(1,.22+t/.95))
                d.rectangle((430+j*62,227-h,459+j*62,227),fill=c if j==1 else "#ffffff")
                label(d,(445+j*62,247),"ABCD"[j],15)
        else:box(d,(412,144,666,226));label(d,(539,184),"输入   B",31,c,True)
    else:
        if step<2:
            for j in range(8):
                x=79+j*84;hit=j==5;active=j<=int(t/3*8) or step==1
                color=(c if hit else "#ffffff") if active else "#000000"
                d.ellipse((x-12,170,x+12,194),fill=color)
                if hit:label(d,(x,144),"目标音",17,c)
            label(d,(384,251),"声音序列" if step==0 else "目标音出现 → 按键反应",21,c)
        else:
            scope_grid(d,(185,110,662,272))
            sweep(d,(185,110,662,272),t,c)
            trace(d,190,154,464,22,0,MUTED);trace(d,190,239,464,43,0,c,2)
            label(d,(106,154),"标准音",18);label(d,(106,239),"目标音",18,c)

def render(i,mode):
    key,name,c,device,sites,app,setup_text,app_text=DATA[i]
    is_setup=mode=="setup"
    stem=OUT/f"{key}-{mode}"
    video=imageio_ffmpeg.write_frames(str(stem.with_suffix(".mp4")),(W,H),fps=FPS,codec="libx264",macro_block_size=1,output_params=["-movflags","+faststart"])
    video.send(None)
    try:
        for n in range(9*FPS):
            step=n//(3*FPS);t=n/FPS%3
            im=Image.new("RGB",(W,H),PAPER);d=ImageDraw.Draw(im)
            for y in range(0,80,8):
                for x in range(20,750,12):
                    d.point((x,y),fill="#000000")
            d.line((24,66,744,66),fill="#ffffff")
            d.line((24,66,84,66),fill=c,width=3)
            label(d,(24,35),name+"  /  "+("设备布置" if is_setup else app),25,INK,True,"lm")
            label(d,(740,35),"流程示意",16,MUTED,False,"rm")
            if is_setup:setup(d,i,step,t,c,device,sites)
            else:application(d,i,step,t,c)
            d.line((24,314,744,314),fill="#000000")
            label(d,(744,337),f"{n/FPS:04.1f} s   /   09.0 s",15,MUTED,False,"rm")
            label(d,(25,337),f"0{step+1} / 03",17,c,True,"lm")
            label(d,(25,378),(setup_text if is_setup else app_text)[step],21,INK,False,"lm")
            for j in range(3):
                x=26+j*242
                d.rounded_rectangle((x,412,x+226,416),2,fill="#000000")
                fraction=1 if j<step else (t+1/FPS)/3 if j==step else 0
                if fraction:
                    d.rounded_rectangle((x,412,x+round(226*fraction),416),2,fill=c)
            if n==0:im.save(stem.with_suffix(".webp"),quality=92)
            video.send(im.tobytes())
    finally:video.close()

if __name__=="__main__":
    OUT.mkdir(parents=True,exist_ok=True)
    for i in range(len(DATA)):
        for mode in ("setup","application"):render(i,mode)