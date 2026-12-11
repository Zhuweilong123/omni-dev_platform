const item=(name,sheet,cell,x,y,w,above=false)=>({name,sheet,cell,x,y,w,above});
export const duration=36;
export const scenes={
 'lab-setup':{
  title:'受控实验室 · 设备布置',tag:'LAB / SETUP',note:'辅助观测按需配置 · Trigger 接口待验证',
  items:[item('参与者与脑电帽','lab',0,175,365,280),item('任务屏','lab',1,450,315,280,true),item('脑电放大器','lab',2,480,485,190),item('观察控制区','lab',3,1030,365,340),item('辅助观测 · 可选','lab',6,750,485,230)],
  captions:['保持声光稳定，参与者与观察控制区分开','连接脑电记录通路，预览信号','按需增加辅助观测，核对同步接口'],
 },
 'lab-application':{
  title:'受控实验室 · 提示与回应',tag:'LAB / APPLICATION',note:'教学示意波形 · Trigger 接口待验证',
  items:[item('观察提示','lab',1,430,270,275,true),item('参与者','lab',0,170,365,270),item('按键回应','lab',4,430,500,185),item('连续记录','lab',2,710,480,205),item('脑电与事件 · 示意','lab',5,995,315,365,true)],
  captions:['提示出现 → 参与者按键回应','分别记录提示与响应时刻','保存原始数据与事件，检查时间对齐'],
 },
 'k12-setup':{
  title:'K12 课堂 · 设备布置',tag:'K12 / SETUP',note:'默认使用模拟或预录脑电 · 设备演示可选',
  items:[item('教学大屏','classroom',0,735,250,320,true),item('教师演示位','classroom',1,175,370,260),item('教师电脑','classroom',2,405,385,275),item('学生席位与反应键','classroom',3,820,465,310),item('EEG 演示设备 · 可选','classroom',4,1100,325,205)],
  captions:['教师组织演示，学生观察与提问','布置反应键，跟随静态图形提示','按需演示设备，先认识信号与干扰'],
 },
 'k12-application':{
  title:'K12 课堂 · 观察与实验',tag:'K12 / APPLICATION',note:'模拟脑电与示例事件 · 不用于学生能力评分',
  items:[item('教师引导','classroom',1,155,355,235),item('静态图形提示','lab',7,480,235,300,true),item('学生观察','classroom',3,460,470,290),item('按键回应','lab',4,755,470,195),item('信号与干扰 · 示意','lab',5,1030,305,330,true)],
  captions:['看到圆形时按键，其他图形保持等待','对照提示和回应，认识事件的先后','讨论波形中的干扰，不给专注力打分'],
 }
};
