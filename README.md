# LoreCraft Studio — 酒馆 AI 作品高精度美化 Agent

面向类似 SillyTavern / 酒馆 AI 互动作品的**高精度界面美化与槽位隔离局部修改 Agent**。

## 核心架构亮点

1. **通用 JSON 作品分析器（`src/engine/analyzer.ts`）**
   - 兼容 SillyTavern Character Card v2、自定义 RPG JSON 及任意未知题材嵌套设定。
   - 自动提炼世界观题材、玩法循环、核心状态栏数值、物品/证物栏、人物关系与主舞台开场对话，并推荐 3 套差异显著的专属主题方向。
2. **9 套高精度手工主题方向（`src/engine/themes.ts` + `src/components/Ornaments.tsx`）**
   - 每套主题拥有独立材质纹理（黑曜鎏金、青瓷宣纸、朱漆赤金、CRT 赛博扫描线、荒坂军工网格、极光毛玻璃、维多利亚羊皮纸、绯红丝绒、樱落手账）、定制 SVG 边角纹样与分隔符、专属字体搭配、状态栏形态（分段能量格 / 流光进度条 / 胶囊 / 环形仪表盘）与对话风格（RPG 剧本框 / 聊天气泡 / 卷轴叙事 / 终端日志流）。
3. **槽位隔离局部补丁引擎（`src/engine/patchEngine.ts` + `src/engine/llmBridge.ts`）**
   - 将界面拆分为 7 个相互隔离的声明式槽位（`theme` / `layout` / `slots.header` / `slots.statusPanel` / `slots.sideWidgets` / `slots.dialogueStage` / `slots.actionBar`）。
   - 每次局部修改仅编译为针对目标槽位的原子 Patch，并对全部 7 个槽位做 FNV-1a 结构哈希校验，输出可视化 Diff 审计卡片，确保未涉及区域**像素级零漂移**。
   - 默认内置确定性中英文自然语言局部修补引擎（零 API Key 开箱即用），同时支持在右上角接入任意 OpenAI 兼容 LLM API（DeepSeek / OpenAI / OpenRouter 等）执行自由语义 JSON-Patch 修补。
4. **完整验证工具链**
   - 精确 **撤回 / 重做** 历史时间线栈；
   - **前后并排对比模式**与**槽位边界高亮**；
   - **状态栏极端数据压测面板**（0%、超上限溢出、超长地名、多状态标签均不破版）；
   - **390×844 手机端精准视口**（带可折叠 HUD 状态抽屉）；
   - 一键 **导出独立可运行 HTML**。

## 本地运行

```bash
npm install
npm run dev
```

## 构建与部署

```bash
npm run build
```
