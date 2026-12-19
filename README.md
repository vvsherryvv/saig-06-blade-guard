# #06 管制刀具类物品识别与局部放大复核平台（端侧离线工程版）

> 统一平台总控与多视角评测仓库：[saig-workbench](https://github.com/vvsherryvv/saig-workbench) ｜ 支持从 12 路全天候监控视频（含雨雪天气）抓拍送检，提供手部自动定位 + 原图像素无损局部放大复核。

## 工程研发路线：场景 → 选型 → 防误报评测 → 实测指标

1. **公安端侧场景痛点**：高空全景监控中刀具像素极小，整图直接检测几乎必漏；同时街区充满**收拢雨伞、自拍杆、长法棍面包、折扇、戏剧演出道具**等高度易混长条物；且合规红线明确要求**只看外观线索、不做人脸识别、不自动定性是否属于管制刀具**。
2. **技术栈选型（两阶段：手腕关键点精确定位 + CLIP 六类易混物竞争）**：
   - **第一阶段（目标定位）**：本地运行姿态关键点模型定位人体手腕坐标，按人体高度自适应截取多尺度手部局部窗口（最多 32 窗），把原本不到全图 0.5% 的微小手持物放大到高分辨率；
   - **第二阶段（细粒度防误报）**：使用 **OpenAI CLIP ViT-B/16（MIT）** 将每个手部窗与「长刀外观 / 雨伞 / 自拍杆 / 长面包 / 折扇 / 其他」做六类竞争打分，并融合全图九宫格上下文，压低雨伞与自拍杆误报；
   - **人机协同**：前端提供点击原图任意位置移动红框无损放大功能，让值班民警肉眼核清握柄与刃形。
3. **实测指标**：
   - 44 张街景与戏台对照自测：广场全景正例 **3/3**、对照误报 **0/5**，平均耗时 **519 ms（≤1s 达标）**；戏台远景正例 **2/2**、对照误报 **0/2**，平均耗时 **425 ms**。


### 4. 工程目录结构与自动化验证
- **声明式配置**：[`configs/edge_config.yaml`](configs/edge_config.yaml)（集中管理模型、阈值与合规红线）
- **架构与选型文档**：[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)（含 Mermaid 架构图、ADR 选型记录与端侧实测指标）
- **自动化测试与 CI**：[`tests/`](tests/) + [`.github/workflows/ci.yml`](.github/workflows/ci.yml) + [`Makefile`](Makefile) + [`pyproject.toml`](pyproject.toml)，执行 `make check` 一键完成语法检查、合规红线校验与端侧接口测试
- **全天候监控流**：已接入总控工作台 **12 路 3 秒循环监控流**（`C01–C09` 对应 `#01–#09` 阳性样例流 + `C10–C12` 雨雾/大雪恶劣天气流），支持内网 `rtsp://` 零代码替换

```text
blade-guard/
├── .github/workflows/ci.yml   # GitHub Actions 语法与合规红线 CI
├── app/                       # FastAPI 服务（main.py）、推理引擎（engine.py）与手部定位（hands.py）
├── configs/edge_config.yaml   # 手部裁切倍率、提示阈值与合规配置
├── docs/ARCHITECTURE.md       # 端侧架构图、两阶段手部放大 ADR 与实测指标
├── models/
│   ├── clip/                  # 本地离线 CLIP ViT-B/16 推理骨干源码
│   └── README.md              # 离线权重清单（ViT-B-16 + YOLO11m-Pose）
├── sample_data/               # 合规广角远景与日常手持物易混对照集
├── scripts/                   # benchmark.py / install-offline.sh
├── static/                    # 零外部 CDN 值班界面（含 ×6.0 局部放大镜）
├── tests/                     # 接口合规、手部放大与 CI 配置测试
├── Dockerfile                 # 端侧容器镜像定义
├── Makefile                   # make run / lint / test / check
└── pyproject.toml             # 项目元数据与 pytest 配置
```

---

江岸区公安分局 · T01 公共安全视觉 AI · 端侧离线工程模块

![多人街景和手部放大](deliverables/screenshots/01_wide.png)

[下载完整离线包及校验文件](https://github.com/vvsherryvv/saig-06-blade-guard/releases/tag/v1.0.0) · [一页说明](deliverables/一页说明.pdf) · [五张演示截图](deliverables/screenshots)

GitHub 的 Source code 压缩包不含权重和离线依赖。请下载 Release 中名称以 06-blade-guard 开头的 ZIP。

## 部署

使用完整离线压缩包。Apple Silicon Mac，建议 macOS 14+、16 GB 内存、4 GB 可用空间，预装原生 arm64 Python 3.12，终端能执行 python3.12。实测 M1 Max 32 GB。离线依赖只适用于该平台。解压后进入 blade-guard，执行

```bash
bash scripts/install-offline.sh
bash start.sh
```

等待预热完成打开 http://127.0.0.1:8060 。终端按 Ctrl+C 停止。若端口已占用可用 PORT=8061 bash start.sh。只绑定本机。安装脚本核验两份权重，以 --no-index 安装 wheelhouse 内依赖。无需联网或密钥。源代码目录若缺少 models 或 wheelhouse 请使用完整离线包。

## 5 分钟演示

1. 第 1 分钟，打开“多人全景 / 广场手持”。查看全图推荐框、右侧放大图、匹配置信度和处理时间。
2. 第 2 分钟，切换收拢雨伞、自拍杆、长面包、折扇，核对分数。再试雨雪近景中的油纸伞。
3. 第 3 分钟，打开“戏台远景 / 红衣道具”，将阈值从 50% 调至 80%，观察提示变化，点击默认恢复。点击原图移动放大框，手动放大后回到推荐位置。
4. 第 4 分钟，请导师换一张合规静态图片，支持拖放或多选后翻页。单张 JPG、PNG、静态 WebP，最多 16 MB、2400 万像素。无视频和摄像头输入。
5. 第 5 分钟，选择“需进一步核查”“信息不足”或“排除提示”，保存 PNG 复核卡。台账只在当前页面，刷新清空。导出含原图，请本地保管。

## 原理与边界

- 本机 CPU 运行 Ultralytics YOLO11m-Pose（AGPL-3.0），仅用人体框及手腕坐标。不识别人脸，不比对或输出身份。由 ultralytics 8.4.245 的 yolo11m-pose.pt 导出 TorchScript，输入 640，命令为 yolo export model=yolo11m-pose.pt format=torchscript imgsz=640 device=cpu。项目按 AGPL-3.0 提供，见 LICENSE。
- OpenAI CLIP ViT-B/16（MIT，见 models/clip/LICENSE 与 models/clip/model-card.md）在 MPS 上对比长刀、伞、自拍杆、长面包、扇子和其他六组文字描述。仅用于竞赛研究，未经实际部署验证。
- 长边缩至最多 1440 像素。整图与重叠九宫格按 55% 与 45% 融合各类得分。另按人体高度的 69% 和 53% 截取两种手腕窗口，最多 32 个，跳过人体高不足 90 像素或超过画高 86% 的人。优先看高分手部区域，全图强匹配常见物且手部很小时提高局部采信要求。详见 engine.py 和 hands.py。
- 置信度为所选视图或全图融合后的六类相对匹配分，非校准概率。50% 为默认提示线。每图推荐一处，框是复核用参考区域，不是精确轮廓。手部展示框适当外扩，移动和放大不会改变评分。远处物品、反光、多人遮挡或无人手持的小物品可能漏报。不得依据照片判断实际尺寸、材质或管制属性。不自动定性和处置。
- 图片只走回环地址，后端不建图片库，不调用云端。不得使用真实监控图片。自摄需获被摄者同意。

## 自测与复现

OpenAI 图像生成工具为本项目生成五张拼图，拆分为 44 张静态图。未使用真实监控素材。脚本按目录序号提供人工标签，向接口统一发送 sample.png，推理不读取文件名。每张以主要物品是否提示计一次，不按画面全部物品评价。check/02 前景为雨伞，背景有长柄道具架，只按手持目标评估。

|样图|正例提示|对照误报|平均请求耗时|
|---|---:|---:|---:|
|wide 广场全景|3/3|0/5|519 ms|
|check 戏台全景|2/2|0/2|425 ms|
|day 日间近景|4/4|0/12|243 ms|
|dusk 雨雪近景|4/4|0/12|253 ms|

默认阈值，预热后串行发送本机 HTTP 请求，含解码、推理、接口传输，排除浏览器渲染和冷启动。平均 313 ms，最慢 737.1 ms。首次戏台测试漏红衣道具，首次雨雪测试误报油纸伞，原记录见 deliverables/*-initial.json。调整窗口和筛选逻辑后在同一批数据复测，样本少且参与调试，不能代表陌生场景的准确率。模型无法补回缺失的像素。

服务运行时另开终端，在项目目录执行以下命令。基准测试会更新四份同名 JSON。接口测试检查异常输入、匿名文件名、区域边界和正反例。

```bash
.venv/bin/python scripts/benchmark.py
.venv/bin/python -m pytest -q
```

交付材料见 deliverables，包括一页说明.pdf、screenshots 下五张截图、review.png 复核卡和逐图成绩。
