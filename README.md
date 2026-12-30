# LoreCraft Studio — 酒馆 AI 作品高精度美化 Agent

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-8b5cf6?style=for-the-badge)](https://shenglinz635-netizen.github.io/lorecraft-agent/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=for-the-badge)](tsconfig.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)

> **在线可交互 Demo（无需 API Key，打开即测）**：👉 **https://shenglinz635-netizen.github.io/lorecraft-agent/**

面向类似 SillyTavern / 酒馆 AI 互动作品的**高精度界面美化与槽位隔离局部修改 Agent**。输入任意作品 JSON 设定，自动拆解世界观、玩法与状态栏结构，推荐多套风格迥异的主题界面，并支持多轮对话下**严格的局部精准修改（其余区域像素级零漂移）**与完整撤回历史栈。

---

## 核心工程架构（为什么能保证「只改局部、其他部分不变」？）

传统 AI 美化方案在多轮对话时会重新生成整份 HTML/CSS，极易导致未修改区域的字体、间距、配色或布局发生不可控漂移。

`LoreCraft Studio` 采用 **7 槽位隔离声明式 `UISpec` + 原子补丁引擎（Slot-Isolated Patch Architecture）**：

```text
任意作品 JSON ──► 通用解析器 (analyzer.ts) ──► 题材分类 + 数值/物品/人物提取 + 3套推荐主题
                                                       │
                                                       ▼
多轮局部修改指令 ──► 补丁编译器 (本地确定性引擎 / 可选 OpenAI 兼容 LLM JSON-Patch)
                                                       │
                                                       ▼
                  只克隆并修改命中的目标 Slot（7 个槽位独立 FNV-1a 结构哈希校验）
                                                       │
                                                       ▼
              Diff 审计卡片（1 槽位改动 / 6 槽位哈希零变化）+ 不可变历史栈（精准 Undo/Redo）
```

* **7 个独立隔离槽位**：`theme`（全局主题）、`layout`（布局骨架）、`slots.header`（顶部横幅与天候地点）、`slots.statusPanel`（状态栏）、`slots.sideWidgets`（背包/人物/任务档案）、`slots.dialogueStage`（主对话舞台）、`slots.actionBar`（快捷选项与输入区）。
* **双引擎模式**：
  * 默认内置**确定性中英文自然语言局部修补引擎**（零配置、0 API Key 即可开箱测试全部交互）；
  * 点击右上角 **「API」** 可选填入任意 OpenAI 兼容接口（DeepSeek / OpenAI / OpenRouter / 硅基流动等），在严格 JSON-Patch Schema 约束下支持任意开放式局部修补（网络异常自动回退本地引擎）。

---

## 9 步验收流程快速验证清单

打开在线 Demo（https://shenglinz635-netizen.github.io/lorecraft-agent/），可直接按以下顺序逐项检验：

| 验收项 | 操作方式 | 验证看点 |
| :--- | :--- | :--- |
| **1. JSON 解析与主题推荐** | 左侧「作品与主题」选择内置作品或粘贴/上传任意 JSON，点击「解析作品 JSON」 | 自动提炼题材、世界观、状态项、物品与人物，给出 3 套专属主题方向 |
| **2. 界面精度与素材细节** | 观察默认生成的《九霄问道·太初劫》界面 | 定制 SVG 边角纹样、宣纸/鎏金/CRT 等分层纹理、分段能量格/环形仪表盘、立绘徽章与数值变化标签 |
| **3. 切换主题差异对比** | 点击另一套主题（如「青瓷水墨 · 烟雨山河」），再点顶栏「前后对比」 | 材质、色调、纹样、字体、状态栏与对话样式整体换代，非简单换色 |
| **4. 状态栏极端数据防破版** | 点顶栏「数据压测」→ 拖动滑块或点「极端溢出压测」 | `0%` 危急脉冲、`9.9M` 溢出值、40 字超长地名、5 个状态标签均自动截断/换行不破版 |
| **5. 2 次布局调整** | 切到「局部修改」，依次点「把状态栏移到左侧边栏」「恢复顶部状态栏布局」 | 布局骨架平滑切换，其他槽位样式零漂移 |
| **6. 8 次连续局部修改核验** | 依次发出改标题色、改对话字号、改仪表盘、改按钮文案、隐藏纹样、改单列选项、改圆角、切人物页等指令 | 每次对话均输出哈希审计卡片 **`仅改动 1 个槽位 · 其余 6 个槽位零变化`**；可开启「前后对比」或「槽位边界」核对 |
| **7. 精准撤回修改** | 点击顶栏「撤回」按钮 2 次（或进入「历史」时间线点击任意节点） | 步数回退，对应局部改动精确还原，支持「重做」 |
| **8. 390×844 手机端适配** | 点击顶栏「390×844 手机」 | 精准 390×844 视口，无横向溢出，顶部状态栏自动转为可折叠 HUD 抽屉 |
| **9. 未知题材通用泛化** | 切换内置赛博朋克 / 维多利亚克苏鲁作品，或粘贴任意自定义 JSON（如废土、校园恋爱、西幻）重复以上步骤 | 自动适配对应题材配色、状态栏与可互动选项，并支持「导出 HTML」 |

---

## 目录结构

```text
lorecraft-agent/
├── src/
│   ├── types.ts                        # 严格的 7 槽位 UISpec 与 PatchAudit 类型定义
│   ├── data/presets.ts                 # 3 部跨题材完整作品设定 JSON（仙侠 / 赛博 / 克苏鲁）
│   ├── engine/
│   │   ├── analyzer.ts                 # 通用 JSON 解析器（兼容酒馆 v2 与任意未知结构）
│   │   ├── themes.ts                   # 9 套独立材质/纹样/排版的主题方向库
│   │   ├── patchEngine.ts              # 槽位隔离局部补丁引擎与 FNV-1a 哈希审计
│   │   ├── llmBridge.ts                # OpenAI 兼容 LLM JSON-Patch 桥接器（带回退）
│   │   └── exporter.ts                 # 独立可运行 HTML 导出器
│   ├── components/
│   │   ├── Ornaments.tsx               # 6 套定制 SVG 边角纹样与分隔符
│   │   ├── GameStage.tsx               # 高精度桌面 + 390×844 响应式游戏舞台渲染器
│   │   ├── StateTesterDrawer.tsx       # 状态栏极端数值实时压测抽屉
│   │   └── LlmSettingsModal.tsx        # 可选 LLM API 配置弹窗
│   └── App.tsx                         # Studio 主工作台（三栏对话 / 历史栈 / 前后对比）
├── docs/                               # GitHub Pages 静态构建产物
├── LICENSE                             # MIT License
└── package.json
```

---

## 本地运行与构建

```bash
npm install
npm run dev      # 启动本地开发服务器
npm run build    # TypeScript 严格校验 + Vite 生产构建
```
