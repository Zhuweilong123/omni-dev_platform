# 四段正式沙画视频

实验室与 K12 卡片各有“设备布置”和“典型应用”两个视频。四段视频共用纯黑背景、香槟金沙画素材和无手流沙效果，每段 36 秒、1280 × 720，无音轨。

源文件位于 `public/paradigm-media/sand-source/`。`scenes.js` 配置内容与布局，`flow.js` 根据轮廓、亮度与元素类型计算沙粒的轨迹和落点时间，`engine.js` 控制归位与演示，`composition.html` 提供画布入口。动画使用 AI 生成的沙画素材，设备和波形均为教学示意。

前 25.4 秒依次放大绘制五个元素。绘制期间隐藏其他元素，完成后短暂停留、缩小归位；随后展开完整场景，26.4、29.6、32.8 秒进入三个演示步骤。页面四步流程分别定位设备布置 0 秒，以及典型应用上述三个时间点。两个视频互斥播放。

在项目根目录运行：

```powershell
node tools/lab-scene/render-unified.mjs --inspect-only
node tools/lab-scene/render-unified.mjs
```

需要支持 H.264 MediaRecorder 的 Chrome，可用 `CHROME_PATH` 指定安装位置。渲染按实时录制，输出位于 `.local/sand-release/`；检查四段视频及截图后，将四个同名 MP4 和 PNG 复制至 `public/paradigm-media/`。脚本不会自动覆盖正式资源。

实验室同步接口仍标注待验证，辅助设备按需配置。K12 默认使用模拟或预录脑电，不提供学生能力评分。
