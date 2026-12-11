# 独立沙画预览 V2

本预览应用户要求独立保存，不接入正式 K12 卡片，不替换 `public/paradigm-media/k12-setup.mp4`。

预览入口：`public/previews/k12-sand-v2/index.html`。生成的沙画组件表与透明手部素材在同目录。`composition.html` 用这些静态素材制作软边显现、手部移动、缩小归位与课堂总览；这是生成素材合成，不是真人连续绘制实拍。

启动平台开发服务（当前地址 `http://127.0.0.1:5174`），运行 `node tools/lab-scene/render-preview.mjs`，导出该目录中的 `preview.mp4`、`poster.png` 和 `.local/preview-sand-v2-*.png` 检查截图。时长 32 秒，1280 × 720。预览页支持本地播放与下载。

目前用于评估材质、构图和展示节奏；静态手部素材不能表现连续的关节形变，不能视作真实沙画动作的最终实现。
