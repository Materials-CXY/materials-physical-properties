# 四象实验室 · 材料物理性能（Materials Physical Properties）

> 面向《材料物理性能》课程的交互式学习网站：把热、电、磁、光四章知识做成可翻阅的长卷、可动手调参的物理模型，以及覆盖五种题型的考前自测。

🌐 **在线体验**：https://materials-cxy.github.io/materials-physical-properties/

✨ **完全静态、零后端、可离线使用**：无需安装依赖，直接用浏览器打开 `index.html` 即可运行；公式与配图均已本地化，不依赖外部 CDN。

## 核心内容

- **四章知识长卷**：热学、电学、磁学、光学，按物理因果链组织知识点与配图。
- **17 个可调参数物理模型**：包含 8 座三维物理剧场（3D 可视化与交互演示）。
- **[三维知识星图](https://materials-cxy.github.io/materials-physical-properties/#/galaxy)** 覆盖四章 82 个小节，提供 5 条漫游航线、25 个回忆站点和 28 道分步推导题。
- **公式图鉴与名词卡**：265 条公式卡片、82 张名词解释卡，支持全文搜索（快捷键 `/`）。
- **五类考前练习**：判断、填空、名词解释、简答、综合（综合题含分步推导）。
- **体验细节**：支持深浅色主题切换、全文字号调节、移动端底部导航，学习进度保存在本地 `localStorage`。

## 从星图开始复习

1. 打开「星图」，选择「一次升温，四章响应」，沿着热膨胀、电阻率、顺磁性和拉曼散射四站复习。点「看全程」可以查看跨章连线。
2. 每站先试着回答，再点「看答案」。选择「再想想」的站点会进入「回看」。
3. 途中查阅原文、打开实验或进入自测后，点「返回星图」回到刚才的位置。在星图里查其他概念时，点「继续漫游」即可接上原航线。

拖动星空旋转视角，滚轮或双指缩放。也可以用「目录」和搜索框直达小节。航线进度保存在当前浏览器中，镜头位置和答案展开状态保存在当前标签页中。

## 快速开始

### 方式一：直接打开（离线）
下载或克隆本仓库后，双击根目录的 `index.html` 即可。

### 方式二：本地静态服务器（推荐）
```bash
# Python
python -m http.server 8080

# 或 Node.js
npx serve .
```
然后访问 `http://localhost:8080`。

## 目录结构

```text
.
├── index.html               # 站点入口
├── assets/
│   ├── css/                 # 页面与交互样式
│   ├── js/                  # 应用逻辑、内容数据、物理仿真与 3D 演示
│   ├── figs/                # 课程配图
│   ├── space/               # 星图背景与星体纹理
│   └── vendor/katex/        # 本地 KaTeX 公式渲染库及字体
└── _build/                  # 内容构建与题库生成脚本（网站运行无需使用）
```

## 内容与构建说明

网站运行所需的 `assets/js/data.js` 已经生成并随仓库提供，日常使用**不需要**运行 `_build` 中的脚本。

如需修改原始 Markdown 底稿后重新生成数据：
1. 安装构建依赖：
   ```bash
   cd _build
   npm install
   ```
2. 通过环境变量指定底稿路径后执行：
   ```bash
   # Windows PowerShell
   $env:SIXIANG_SRC_MD = "你的底稿路径/全册.md"
   node build_content.mjs

   # macOS / Linux
   SIXIANG_SRC_MD=/path/to/全册.md node build_content.mjs
   ```

## 开源协议

- 本仓库代码采用 [MIT License](LICENSE) 开源。
- 内嵌的 [KaTeX](https://katex.org/) 遵循其自身 MIT License。
- 课程复习文字与配图仅供学习交流使用，请勿用于商业出版。
