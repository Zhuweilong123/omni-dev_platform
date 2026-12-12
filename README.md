# 脑域 Atlas · 脑机接口开发者平台

## 环境

- Node.js 22.12 或更高版本（本项目使用 Node.js 22 验证）
- Python 3.12 或更高版本，并确保 `python` 命令可用

## 开发运行

在项目目录执行：

```powershell
npm.cmd ci
npm.cmd run dev -- --host 127.0.0.1 --port 5173
```

打开 http://127.0.0.1:5173/ 。开发命令同时启动前端与论坛后端，后端使用 8787 端口。
macOS / Linux 可将 `npm.cmd` 替换为 `npm`；如果 Python 命令为 `python3`，设置 `PYTHON=python3` 后运行开发命令。

常用入口：

- 探索大脑：`/#/guide/brain`
- 开始项目：`/#/guide/brain/launch`
- 采集范式：`/#/guide/paradigms`
- 脑电设备：`/#/guide/devices`
- 开发者论坛：`/#/forum`

## 构建与本地演示

```powershell
npm.cmd run build
python server/forum.py
```

打开 http://127.0.0.1:8787/ 。Git 仓库不包含 `dist/`，首次克隆后先运行 `npm.cmd ci` 和 `npm.cmd run build`；修改源码后需重新构建。另行提供的离线源码包可能附带构建产物。
不要直接双击 HTML 文件，模型及样例需要通过 HTTP 加载。

## 检查

```powershell
npm.cmd test
npm.cmd run test:forum
```

## 打包内容

Git 仓库包含源码、公开资源、模型、演示媒体、工具、配置及依赖锁文件。`dist/` 为本地构建产物，不纳入版本管理；离线打包时可按需附带。
不包含 `node_modules/`、本地缓存、截图、日志、论坛数据库或环境配置文件。
首次运行会创建 `.local/forum.sqlite3`；已有论坛帖子不随源码包迁移。
论坛目前为本地昵称发帖演示。解剖与数据来源说明见 `public/` 内相应 NOTICE 和 provenance 文件。

## 独立设计预览

实验室与 K12 卡片的四段 36 秒视频采用 V3 无手流沙效果。访问 `/previews/k12-sand-v3/index.html` 可拖动查看教学大屏的成形过程。制作与导出说明见 `tools/lab-scene/UNIFIED-SAND.md`。原有的手绘试作保留在 `/previews/k12-sand-v2/index.html`。


## 探索大脑与第一个项目

“探索大脑”第三屏提供信号实验，第四屏介绍运动想象项目。顶部“开始开发”直接进入项目工作台。

- 信号实验入口为 `/#/guide/brain/lab`，兼容 `/#/guide/start`。
- 运动想象项目入口为 `/#/guide/brain/project`，兼容 `/#/guide/start/project`。
- 旧的 `/#/projects/mi/v1`、`v2`、`v3` 链接兼容进入整合后的项目。

项目依次包含认识数据、本地运行、检验结果、驱动小车、交付项目五个步骤。检验和控制步骤提供并排工作台，最后可导出报告并携带上下文到论坛提问。步骤和学习入口切换保留当前结果，切回信号实验时暂停小车播放。刷新页面后需要重新导入 CSV。

复现包位于 `public/projects/mi/mi-starter.zip`。解压后在包根目录按页面命令创建虚拟环境、安装固定依赖并运行。已验证 Windows、Python 3.14、NumPy 2.4.4、SciPy 1.18.1、scikit-learn 1.9.0。当前主线为 S01 的 4 个固定测试试次，复现得到 2 / 4 正确。该片段用于验证软件链路，完整基准、跨被试评估和真实设备在线采集仍需进一步实施。
