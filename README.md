# AI Compute Economics Advisor

[Standalone demo / 独立访问](https://joyzhou123123.github.io/ai-compute-economics-advisor/)

## English

**AI Compute Economics Advisor** is a standalone, bilingual decision-support prototype for comparing the economics of **Cloud**, **Local**, and **Hybrid** AI workloads. It is designed to make the business impact of workload volume, model choice, context length, data-deployment requirements, and local-system planning easier to understand.

It uses selected catalog records and technical concepts from AI Compute Advisor as a data bridge only. The UI, product structure, and economic decision logic are maintained independently.

### What it does

- Calculates monthly AI tasks, model calls, token demand, and peak concurrency from adjustable workload assumptions.
- Provides scenario presets for Coding/Agent, RAG/Knowledge, Office AI, Content Generation, Enterprise Agent, Model Serving, and Custom workloads.
- Lets users compare local open-weight models with current cloud API offerings through searchable selectors.
- Screens local capacity using model size, quantization, context length, per-device VRAM, KV-cache overhead, and multi-system planning.
- Separates **required systems** (capacity minimum) from **planned systems** (the deployment the user intends to buy or operate).
- Compares Cloud, Local, and Hybrid monthly cost, annual run-rate, 3-year TCO, cost per task, workload share, and confidence level.
- Supports multiple local systems rather than assuming that a single workstation is always sufficient.
- Includes bilingual methodology, source registry, provenance labels, and a separate maintenance workspace at /maintenance for reviewing catalog imports.

### Important calculation guardrails

- Unknown whole-system CAPEX is shown as **Pending CAPEX**. It is never silently converted to zero or inferred from GPU list prices.
- Capacity conclusions require matched performance evidence. If a benchmark is missing, the product shows a memory lower bound and a pending capacity state rather than claiming that a deployment meets an SLA.
- A multi-GPU product does not automatically combine VRAM for a model unless sharding is explicitly validated.
- Model, hardware, benchmark, and cloud-price records carry confidence or provenance labels such as Official, Measured, Vendor Spec, Directional, or Estimated.

### Decision flow

~~~text
Workload → AI Usage → Model Layer → Local Compute Layer
→ Capacity Engine → Cloud / Local / Hybrid → Economic Engine → Decision
~~~

### Run locally

~~~bash
npm install
npm run dev
~~~

Run the build and automated checks with:

~~~bash
npm test
~~~

### Local-compute white paper

The review draft that argues from fit and sales price, before a third-party study, is in [docs/whitepaper/ai-value-local-compute-zh.html](docs/whitepaper/ai-value-local-compute-zh.html) ([English](docs/whitepaper/ai-value-local-compute-en.html)). It is marked not for distribution. Open either file in a browser.

### Project layout

- app/page.tsx — bilingual calculator and comparison workspace
- app/catalog.ts — normalized models, products, cloud pricing, scenarios, and source records
- app/engine.ts — workload, memory, capacity-screening, and economics engine
- app/maintenance/page.tsx — local catalog import and validation workspace
- tests/ — capacity, CAPEX guardrail, and rendered-page checks

---

## 中文

**AI Compute Economics Advisor** 是一个独立维护的中英文 AI 算力经济性决策原型，用于比较 **云端（Cloud）**、**本地（Local）** 与 **混合（Hybrid）** 三种部署路径。在这里，用户可以把工作负载、模型选择、上下文长度、数据部署边界和本地机器规划放到同一套计算逻辑中理解。

项目只把 AI Compute Advisor 中的部分目录数据和技术概念作为数据桥接来源；界面、产品结构和经济决策逻辑均独立维护，不与原项目合并。

### 能做什么

- 根据可调的工作负载假设，实时计算月度 AI 任务、模型调用、Token 用量和峰值并发。
- 提供 Coding/Agent、RAG/Knowledge、Office AI、内容生成、企业 Agent、模型服务及自定义等预设场景。
- 使用可搜索选择器，对比本地开源权重模型与当前云端 API 模型。
- 结合模型规模、量化、Context、单卡显存、KV Cache 开销以及多机规划，进行本地容量筛选。
- 明确区分 **最低所需系统数**（容量下限）和 **计划部署系统数**（用户实际准备部署的机器数）。
- 横向比较 Cloud / Local / Hybrid 的月度成本、年度运行成本、三年 TCO、单任务成本、负载占比与数据可信度。
- 支持多台本地系统部署，而不是默认一台工作站一定够用。
- 提供中英文方法论、来源目录、证据标签，以及位于 /maintenance 的独立数据维护与导入校验界面。

### 关键计算边界

- 整机 CAPEX 未提供时，必须显示 **Pending CAPEX / 待补充 CAPEX**；不会把它当作 0，也不会用 GPU 单卡标价替代整机价格。
- 本地容量结论必须有匹配的性能证据。缺少 Benchmark 时，系统仅显示显存下限与“容量待验证”，不会声称满足 SLA。
- 多 GPU 产品不会因为物理显存相加，就自动被视为可以容纳单个大模型；只有在模型分片被验证后才允许这样计算。
- 模型、硬件、Benchmark 与云端价格数据均带有 Official、Measured、Vendor Spec、Directional 或 Estimated 等来源/可信度标识。

### 决策链路

~~~text
工作负载 → AI 使用量 → 模型层 → 本地算力层
→ 容量引擎 → Cloud / Local / Hybrid → 经济引擎 → 决策
~~~

### 本地运行

~~~bash
npm install
npm run dev
~~~

使用下面的命令构建并运行自动检查：

~~~bash
npm test
~~~

### 本地算力白皮书

第三方评测之前的审阅稿，用适配和售价论证本地算力，见 [docs/whitepaper/ai-value-local-compute-zh.html](docs/whitepaper/ai-value-local-compute-zh.html)（[英文](docs/whitepaper/ai-value-local-compute-en.html)）。稿件标明请勿对外分发。用浏览器打开即可。

### 项目结构

- app/page.tsx：中英文计算器与对比工作区
- app/catalog.ts：模型、产品、云端价格、场景与来源的标准化目录
- app/engine.ts：工作负载、显存、容量筛选和经济性计算引擎
- app/maintenance/page.tsx：本地数据目录导入与校验界面
- tests/：容量、CAPEX 边界与页面渲染检查

## License / 许可

No open-source license has been selected yet. / 当前尚未指定开源许可证。
