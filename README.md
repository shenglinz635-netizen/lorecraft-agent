# LoreCraft Studio — 酒馆 AI 作品高精度美化 Agent

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-8b5cf6?style=for-the-badge)](https://shenglinz635-netizen.github.io/lorecraft-agent/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=for-the-badge)](tsconfig.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981?style=for-the-badge)](LICENSE)

> **在线可交互 Demo（无需 API Key，打开即测）**：👉 **https://shenglinz635-netizen.github.io/lorecraft-agent/**

面向类似 SillyTavern / 酒馆 AI 互动作品的**全题材动态玩法拆解 + 8 槽位隔离局部修改 Agent**。输入任意未知题材 JSON（排球部养成、后宫权谋、食堂经营、赛博朋克、克苏鲁推理、仙侠修真或任意原创设定），自动拆解世界观、核心数值与**专属交互玩法模块**，生成 3 套差异化视觉主题与分层 SVG 场景插画，并支持多轮对话下**严格的局部精准修改（其余区域像素级零漂移）**与**任意中间单步独立撤回**。

---

## 核心工程架构（为什么能兼顾「任意题材生成」与「只改局部、其余零漂移」？）

```text
任意作品 JSON ──► Stage 1: 全题材动态拆解 / LLM 原创设计引擎 (analyzer.ts + llmBridge.ts)
                  ├── 12+ 题材语义识别 + 任意未知字段深度挖掘（不再误判为通用 RPG）
                  ├── 专属玩法模块生成（赛场记分牌+阵容 / 后宫位份阶梯 / 食堂账本菜牌 / 自定义看板）
                  └── 3 套定制配色、排版、分层 SVG 场景画与角色立绘徽章
                                                       │
                                                       ▼
多轮局部修改指令 ──► Stage 2: 8 槽位隔离补丁引擎 (patchEngine.ts + 可选 LLM/限流代理)
                  ├── 支持否定句与自由改写（如「别用金色改成冰蓝色」「不要分段条换回普通进度条」）
                  ├── 仅克隆并修改命中的目标 Slot（8 槽位独立 FNV-1a 结构哈希校验）
                  └── 不可变补丁历史栈：支持顺序撤回 + 历史中任意中间单步「仅撤回此步」
```

* **8 个独立隔离槽位**：`theme`（全局主题）、`layout`（布局骨架）、`slots.header`（顶部横幅与场景画）、`slots.statusPanel`（状态栏）、`slots.gameplayModule`（专属玩法模块）、`slots.sideWidgets`（随身物品/人物/目标）、`slots.dialogueStage`（主对话舞台）、`slots.actionBar`（快捷选项与输入区）。
* **免 Key 开箱可测 + 生产级限流后端代理**：
  * 静态 GitHub Pages 上无需 API Key 即可完整体验 12 题材动态拆解、专属玩法模块、程序化主题合成与否定句局部修补；
  * 仓库内置 Cloudflare Worker（[cloudflare-worker/worker.js](cloudflare-worker/worker.js)）与 Vercel Edge Function（[api/llm-proxy.ts](api/llm-proxy.ts)）限流代理模板，API Key 严格保留在服务端环境变量中，配置 `VITE_LLM_PROXY_URL` 即可让评审免 Key 调用大模型全链路生成与修补；亦支持右上角「API」直连任意 OpenAI 兼容接口。

---

## 9 步验收流程快速验证清单

打开在线 Demo（https://shenglinz635-netizen.github.io/lorecraft-agent/），可直接按以下顺序逐项检验：

| 验收项 | 操作方式 | 验证看点 |
| :--- | :--- | :--- |
| **1. 任意 JSON 解析与主题推荐** | 粘贴任意题材 JSON（如排球部、后宫权谋、食堂经营）并点击「解析作品 JSON」 | 准确识别题材、生成专属数值与玩法模块（记分牌/位份阶梯/账本菜牌），给出 3 套定制主题 |
| **2. 界面精度与视觉素材** | 观察生成的桌面游玩界面 | 专属场景 SVG 背景画、风格化角色立绘徽章、材质底纹、分段能量格/仪表盘与玩法模块 |
| **3. 切换主题差异对比** | 切换另一套推荐主题并点顶栏「前后对比」 | 配色、材质、场景画、纹样、字体与对话风格整体换代，保留所有数据 |
| **4. 状态栏极端数据压测** | 点顶栏「数据压测」→ 侧栏停靠无遮挡，点击「极端溢出压测」 | 右侧停靠栏绝不遮挡第 4 个状态卡；`0%`/`9.9M`/超长地名/5 标签均不破版 |
| **5. 2 次布局调整** | 在「局部修改」点击「把状态栏移到左侧边栏」「恢复顶部状态栏布局」 | 布局骨架平滑切换，其他 7 个槽位哈希零变化 |
| **6. 8 次连续局部修改（含否定句）** | 发出「别用金色，把标题改成冰蓝色」「不要顶部装饰纹样」「不要分段条，换回普通进度条」「把对话字体改成 17px」「隐藏专属玩法模块」等指令 | 每次对话均输出 8 槽位哈希审计卡片 **`仅改动 1 个槽位 · 其余 7 个零变化`** |
| **7. 顺序撤回 & 任意单步独立撤回** | 顶栏「撤回」或进入「历史」对任意中间步点击 **「仅撤回此步」** | 可精准撤销历史中任意一步修改，同时完整保留后续其他槽位的所有改动 |
| **8. 390×844 手机端适配** | 点击顶栏「390×844 手机」**或直接把浏览器窗口缩至 390×844** | 两种方式均原生适配、0 横向溢出，底部 5 键导航栏 + 可折叠 HUD 抽屉 |
| **9. 未知题材泛化 & 独立导出** | 输入从未见过的新题材 JSON 重复验证，并点击「导出 HTML」 | 自动匹配/合成新主题与专属模块，导出的单文件 HTML 完整保留玩法模块、交互标签页与手机端响应式 |

---

## 本地运行与构建

```bash
npm install
npm run dev      # 启动本地开发服务器
npm run build    # TypeScript 严格校验 + Vite 生产构建
```
