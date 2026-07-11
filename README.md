# Palette Cluster

**图片颜色聚类可视化** — 信息可视化课程课后大作业

对图片像素做**自研 K-means** 聚类，用 **ECharts** 展示各簇的**均值色**与**像素数量**。纯前端静态站，可一键部署到 GitHub Pages。

> 在线演示（开启 Pages 后）：https://tinjiydon.github.io/palette-cluster/

---

## 功能一览

| 类别 | 能力 |
|------|------|
| 必做 | 自研 K-means（含 K-means++）；可视化簇均值色 + 像素数；ECharts 展示 |
| 交互 | 滑条调节 K（2–12）；预设 7 张样图 + 本地上传 |
| 图表 | 饼图 / 柱状图 / 玫瑰图一键切换 |
| 颜色空间 | RGB / LAB 切换后重新聚类 |
| 和谐度 | 默认本地启发式（免 Key）；可选 Groq / 硅基流动等 OpenAI 兼容 LLM |
| 部署 | 静态资源 + `.nojekyll`，适合 GitHub Pages |

---

## 快速开始

### 方式 A：直接打开在线页

部署完成后访问：

```text
https://tinjiydon.github.io/palette-cluster/
```

### 方式 B：本机预览（推荐开发/截图）

需要已安装 [Node.js](https://nodejs.org/)。在**本仓库根目录**（含 `index.html` 的目录）执行：

```powershell
# 若克隆的是 GitHub 仓库：
cd palette-cluster

# 若在课程本地目录（code/ + img/ 布局）：
# cd code

npx --yes serve -p 5173
```

浏览器打开终端提示的地址（一般为 `http://localhost:5173`）。

> 不建议用 `file://` 直接双击 `index.html`：部分浏览器对本地图片/字体限制更严。用静态服务器最稳。

### 方式 C：Python 简易服务器

```powershell
cd palette-cluster
python -m http.server 5173
```

访问 `http://localhost:5173`。

---

## 使用教程（逐步）

### 1. 选择图片

1. 左侧 **预设图片** 下拉框可选 `样图 01`～`07`。
2. 或点击 **本地上传**，选择自己的 JPG/PNG 等图片。
3. 预览区会显示当前图片。

### 2. 设置聚类参数

| 控件 | 说明 |
|------|------|
| **聚类数 K** | 拖动滑条，范围 2–12。K 越大，主色分得越细。 |
| **颜色空间** | `RGB`：直观、快；`LAB`：更接近人眼感知差异，配色分析时常更合理。 |
| **可视化样式** | `饼图`（默认）/ `柱状图` / `玫瑰图`。可随时切换，无需重新聚类。 |

### 3. 运行聚类

1. 点击 **运行聚类**。
2. 等待状态栏提示「完成」。
3. 右侧将出现：
   - **ECharts 图**：扇区/柱子颜色 = 簇均值色，数值 = 该簇像素数；
   - **色板**：每簇 HEX、RGB 与像素计数；
   - **元信息**：采样点数、迭代次数、处理尺寸等。

原理简述：图片先缩放到最长边约 180px 并步长采样 → 在选定颜色空间做 K-means → 用簇内 RGB 均值作为展示色。

### 4. 切换图表样式

在 **可视化样式** 中切换 `饼图` / `柱状图` / `玫瑰图`，图表立即更新，无需再点「运行聚类」。

### 5. 判断配色是否和谐

1. 聚类完成后，点击 **判断配色和谐度**。
2. **默认（推荐无 Key 时）**：分析方式选「本地启发式（免 Key）」。
   - 基于 HSV 色相距离，识别互补 / 类似 / 三分等关系并打分。
3. **可选 LLM**（需自行注册免费额度 Key）：
   1. 分析方式选 Groq / 硅基流动 / CloseAIAsia / 自定义；
   2. 填写 API Base URL、模型名、API Key；
   3. 点 **保存配置**（仅写入本机 `localStorage`，**不会**进 Git）；
   4. 再点 **判断配色和谐度**。
4. 若 LLM 因 CORS、额度或网络失败，会**自动回退**到本地启发式，并在结果中提示原因。

#### 免费额度 API 参考

| 服务商 | 控制台 | 典型 Base URL |
|--------|--------|----------------|
| Groq | https://console.groq.com/ | `https://api.groq.com/openai/v1` |
| 硅基流动 | https://cloud.siliconflow.cn/ | `https://api.siliconflow.cn/v1` |
| CloseAIAsia | https://doc.closeaiasia.com/ | 以文档为准 |

**切勿**把 API Key 写进代码或提交到仓库。

### 6. 截图与作业提交建议

课程要求通常包含：源码 + **演示截图 2 张** + **1 页 PDF 说明**。

建议截图：

1. 聚类结果页（含色板 + 饼图/柱状图）；
2. 和谐度结果区，或切换 LAB / 玫瑰图后的界面。

说明文档模板见 [`docs/说明文档.md`](docs/说明文档.md)，可用 Word / 浏览器打印为 1 页 PDF。  
打包命名按课程要求「学号+姓名.zip」（自行打包，本仓库不含个人信息）。

---

## 技术说明

### 算法

- **K-means**：`js/kmeans.js` 自研实现，K-means++ 初始化，迭代至收敛或达上限。
- **颜色空间**：`js/color-space.js` 实现 sRGB ↔ XYZ ↔ LAB（D65）。
- **流水线**：`js/image-pipeline.js` 负责读图、采样、聚类与结果整理。

### 可视化

- ECharts 本地文件：`lib/echarts.min.js`（无需外网 CDN 即可出图）。
- 图表封装：`js/charts.js`。

### 和谐度

- `js/ai-harmony.js`：本地启发式 + OpenAI 兼容 `chat/completions`。

### 目录结构

```text
palette-cluster/
├── index.html              # 主页面
├── css/app.css             # 样式
├── js/
│   ├── color-space.js      # RGB ↔ LAB
│   ├── kmeans.js           # 自研 K-means
│   ├── image-pipeline.js   # 读图与聚类编排
│   ├── charts.js           # ECharts
│   ├── ai-harmony.js       # 和谐度
│   └── app.js              # UI 与状态
├── lib/echarts.min.js
├── images/                 # 预设样图
├── docs/说明文档.md
├── scripts/smoke-test.js   # 算法冒烟测试
├── .nojekyll               # Pages 友好
├── HW01.pdf                # 题目原文
└── README.md
```

### 本地冒烟测试（可选）

```powershell
node scripts/smoke-test.js
```

应看到三簇规模分离、LAB 往返与和谐度输出。

---

## GitHub Pages 部署

本仓库为**公开仓库**，根目录即站点源。

1. 仓库 Settings → **Pages**
2. Source：Deploy from a branch
3. Branch：`main`，文件夹：`/`（root）
4. Save 后等待约 1 分钟

访问：`https://<用户名>.github.io/palette-cluster/`

官方文档：[GitHub Pages Quickstart](https://docs.github.com/en/pages/quickstart)

---

## 题目要求对照（Rubric）

| 要求 | 状态 |
|------|------|
| 像素颜色聚类，K 可指定，算法尽量自研 | ✅ |
| 可视化：簇均值色 + 像素数量 | ✅ |
| ECharts（柱/饼等） | ✅ |
| 交互选择 K | ✅ |
| 交互选择不同图片 | ✅ |
| 切换可视化样式 | ✅ |
| 切换 RGB / LAB | ✅ |
| AI/规则判断配色和谐 | ✅（本地 + 可选 LLM） |
| 可构建 GitHub.io 主页 | ✅ |

---

## 许可与声明

- 课程作业演示项目；样图来自课程练习素材。
- 第三方：ECharts（按其自身许可使用）。
- 使用第三方 LLM API 时，请遵守对应服务商条款与隐私政策。

---

## 致谢

信息可视化课程 · 课后大作业（HW01）
