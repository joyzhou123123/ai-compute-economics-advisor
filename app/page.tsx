"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  cloudOfferings,
  models,
  products,
  sources,
  type Evidence,
  type Language,
} from "./catalog";
import { calculateScenario, formatCompact, formatUsd, type MoneyValue, type ScenarioInput } from "./engine";

export const dynamic = "force-static";

const isGitHubPages = process.env.NEXT_PUBLIC_GITHUB_PAGES === "true";

const copy = {
  en: {
    navCalculator: "Calculator",
    navEconomics: "Economics",
    navMethod: "Method",
    reset: "Reset scenario",
    eyebrow: "CAPACITY-AWARE AI ECONOMICS",
    title: "Plan the economics of your AI workload.",
    intro: "Compare Local, Cloud and Hybrid compute with memory, context and peak-capacity guardrails — before you commit budget.",
    prototype: "Independent V1 prototype",
    prototypeNote: "Official cloud pricing · CAPEX-safe outputs",
    start: "Build a scenario",
    workload: "Workload & assumptions",
    workloadHint: "Shape a representative month. Every control updates the analysis instantly.",
    scenario: "Workload scenario",
    scenarioApplied: "Directional preset applied",
    scenarioAdjusted: "Adjusted from preset",
    restorePreset: "Restore preset",
    scenarioPresetHint: "Selecting a scenario pre-fills the workload bars and constraints. Manual changes are marked as adjusted and can be restored in one click.",
    scenarioCustomHint: "Custom scenario · values are controlled directly by you.",
    team: "Team size",
    apiClients: "API client groups",
    tasks: "AI tasks / user / day",
    requestsPerClient: "Requests / group / day",
    days: "Working days / month",
    input: "Input tokens / task",
    output: "Output tokens / task",
    peak: "Peak concurrent users",
    peakRequests: "Peak concurrent requests",
    tokenBasis: "Token basis: total per business task; agent turns change call count, not token volume.",
    characteristics: "Workload characteristics",
    characteristicsHint: "Translate business intent into capacity and deployment constraints.",
    contextRequirement: "Context requirement",
    quality: "Quality requirement",
    response: "Response priority",
    privacy: "Data deployment boundary",
    basic: "Basic",
    advanced: "Advanced",
    frontier: "Frontier",
    throughput: "Throughput",
    balanced: "Balanced",
    latency: "Latency",
    cloudOk: "Cloud allowed",
    sensitive: "Sensitive · local preferred",
    localOnly: "Local required",
    privacyHelp: "Cloud allowed sends workload data to an approved provider. Local preferred keeps sensitive work local and may use Cloud for non-sensitive bursts. Local required keeps all workload data on local infrastructure.",
    modelCompute: "Model & compute",
    modelComputeHint: "Discrete choices use catalog selectors, never sliders.",
    modelFamily: "Model family",
    variant: "Variant",
    quantization: "Quantization",
    configuredContext: "Configured context",
    localProduct: "Local compute product",
    cloudComparator: "Cloud comparator",
    searchModelOptions: "Search name, provider or model ID",
    searchCloudOptions: "Search provider, model or API model ID",
    searchProductOptions: "Search product, GPU or product ID",
    noModelOptions: "No matching model variants.",
    noCloudOptions: "No matching cloud models.",
    noProductOptions: "No matching local products.",
    modelCard: "Model profile",
    computeCard: "Local compute profile",
    cloudCard: "Official cloud rate card",
    technicalDetails: "Technical profiles & rate details",
    technicalDetailsSummary: "Optional audit details for model, memory and API pricing",
    parameters: "parameters",
    totalActiveParameters: "total / active parameters",
    maxContext: "max context",
    nativeContext: "native context",
    extendedContext: "extended context",
    apiModel: "API model ID",
    billingRegion: "billing scope",
    inputRate: "Input",
    cachedRate: "Cached input",
    outputRate: "Output",
    perMillion: "per 1M tokens",
    usableMemory: "usable memory / device",
    physicalMemory: "physical GPU memory",
    noSharding: "Model sharding unverified",
    capex: "Local hardware CAPEX",
    notProvided: "Not provided",
    hardwareEconomics: "Local fleet & economics",
    hardwareEconomicsSummary: "Plan multiple systems and add only the cost inputs you know",
    plannedSystems: "Planned systems",
    capexPerSystem: "Whole-system CAPEX / system",
    amortizationYears: "Amortization period",
    years: "years",
    loadPower: "Load power / system",
    catalogPower: "Directional catalog power",
    powerOverrideHelp: "Leave blank to use the directional catalog value. Enter measured wall power when available.",
    operatingHours: "Operating hours / day",
    powerUtilization: "Power duty cycle",
    electricityRate: "Electricity / kWh",
    electricityAssumption: "Editable scenario assumption — not vendor data.",
    maintenanceCost: "Maintenance & IT / system / year",
    excludedByDefault: "0 means excluded from this scenario.",
    benchmarkInputs: "Optional matched performance inputs",
    benchmarkInputsHelp: "Only enter results for this exact model × quantization × runtime × product configuration. User entries remain Estimated.",
    benchmarkConcurrency: "Validated concurrent streams / system",
    humanFactor: "Human factor",
    optional: "optional",
    humanFactorSummary: "Incremental local review effort; excluded unless you provide it",
    engineerHourlyCost: "Fully-loaded employee cost / hour",
    extraReviewTime: "Extra review time, Local vs. Cloud",
    minutesPerTask: "min / business task",
    humanFactorHelp: "0 minutes assumes review parity. If extra review is added, provide the hourly rate; Hybrid applies it only to the local share.",
    advancedAssumptions: "Advanced assumptions",
    advancedSummary: "Cache, agent behavior, load shape and SLA targets",
    cache: "Cloud cache hit rate",
    localWorkloadShare: "Hybrid workload kept local",
    turns: "Average agent turns",
    retry: "Retry rate",
    peakAverage: "Peak / average load",
    ttft: "Target TTFT",
    utilization: "Utilization target",
    activeHours: "Active hours / day",
    decodeTarget: "Target decode / user",
    benchmarkCoverage: "Benchmark coverage",
    benchmarkMatch: "Exact benchmark match",
    none: "None",
    prefill: "Prefill throughput",
    decode: "Decode throughput",
    measuredTtft: "Measured p95 TTFT",
    notMeasured: "Not measured",
    benchmarkWarning: "Capacity is a memory-only screening result until a model × quantization × runtime × product benchmark is added.",
    snapshot: "Live workload snapshot",
    comparisonSummary: "Decision summary",
    comparisonSummaryHint: "Inputs stay on the left; the live Cloud / Local / Hybrid decision stays together here.",
    monthlyTasks: "Monthly AI tasks",
    monthlyTokens: "Monthly tokens",
    modelCalls: "Monthly model calls",
    peakConcurrency: "Peak concurrency",
    technicalScreen: "Technical screen",
    tasksUnit: "tasks / month",
    tokensUnit: "tokens / month",
    callsUnit: "calls / month",
    usersUnit: "concurrent users",
    systemsUnit: "systems",
    plannedRequired: "Planned / memory minimum",
    performancePendingShort: "performance pending",
    annualCost: "Annual run-rate",
    deployment: "Multi-system deployment",
    deploymentHint: "Scale with independent replicas. Memory is not pooled unless sharding is validated.",
    memoryMinimum: "Memory capacity minimum",
    performanceMinimum: "Peak performance minimum",
    plannedFleet: "Planned fleet",
    capacityCoverage: "Capacity screen",
    fleetCovered: "Covers memory lower bound",
    fleetShort: "Below memory lower bound",
    needsMoreSystems: "Add systems",
    clusterFootprint: "Fleet footprint",
    replicaOnly: "replica-only deployment",
    totalGpus: "GPUs total",
    requiredSystems: "Required systems",
    pendingBenchmark: "Pending matched benchmark",
    tcoComparison: "Cloud / Local / Hybrid comparison",
    tcoComparisonHint: "One table keeps all cost, share and capacity differences aligned.",
    metric: "Metric",
    confidence: "Confidence",
    costBreakdown: "Known monthly cost breakdown",
    annualBreakdown: "Annual cost breakdown",
    annualBreakdownHint: "Cloud tokens and the planned local fleet, separated by cost driver",
    amortizedCapex: "Amortized CAPEX",
    electricity: "Electricity",
    maintenanceIt: "Maintenance & IT",
    incrementalHuman: "Incremental human review",
    cloudTokens: "Cloud tokens",
    relativeCloud: "Difference vs. Cloud",
    pendingInputs: "Pending inputs",
    userProvided: "User provided",
    lowerBoundOnly: "Memory lower bound only",
    summaryRecommendationPrefix: "Current direction",
    systemsScreening: "systems minimum · memory screen",
    systemScreeningOne: "system minimum · memory screen",
    liveNote: "Results recalculate from the full scenario.",
    economics: "Economic result",
    economicsHint: "Known values are calculated. Missing CAPEX propagates as pending — never as zero.",
    cloud: "Cloud",
    local: "Local",
    hybrid: "Hybrid",
    recommended: "Current direction",
    monthlyCost: "Monthly cost",
    threeYear: "3-year TCO",
    systems: "Systems",
    share: "Cloud / Local share",
    costTask: "Cost / task",
    providerManaged: "Provider managed",
    pendingCapex: "Pending CAPEX",
    invalidCapex: "CAPEX must be greater than 0",
    pendingPower: "Pending power data",
    pendingHumanRate: "Pending employee rate",
    pendingLocalAssumptions: "Pending local assumptions",
    cloudSubtotal: "Known cloud subtotal",
    apiPricing: "Official API pricing",
    technicalOnly: "Technical screen only",
    provisional: "Provisional economics",
    costGuardrail: "Local and Hybrid totals remain pending until whole-system CAPEX is supplied. GPU list prices are not substituted for system price.",
    recommendation: "Current recommendation",
    why: "Why this configuration",
    recCloudTitle: "Use Cloud as the cost baseline",
    recCloudBody: "Cloud is the only fully priced option. Keep Local and Hybrid as technical candidates until system CAPEX and matching benchmarks are available.",
    recLocalTitle: "Local-first technical candidate",
    recLocalBody: "The workload requires local processing. Memory and context can be screened now; the purchase case remains provisional until CAPEX and measured peak performance are added.",
    recHybridTitle: "Hybrid technical candidate",
    recHybridBody: "Sensitive work can remain local while burst traffic uses Cloud. This is a deployment direction, not a cost winner, because local CAPEX is missing.",
    recPendingTitle: "Deployment direction set · capacity pending",
    recPendingBody: "The fleet cost can be estimated from your inputs, but no exact Prefill / Decode / TTFT benchmark proves peak capacity yet. Treat the system count as a memory lower bound.",
    recNeedsTitle: "Local requirement needs a different configuration",
    recNeedsBody: "The selected model or context does not fit the selected local product. Change the model, quantization, context or product before evaluating economics.",
    modelFit: "Model Fit",
    memoryFit: "Memory Fit",
    contextFit: "Context Fit",
    peakCapacity: "Peak Capacity",
    privacyFit: "Privacy",
    costConfidence: "Cost Confidence",
    pass: "Pass",
    warning: "Review",
    fail: "Does not fit",
    unknown: "Pending",
    modelFitPass: "Catalog tier meets the selected quality target.",
    modelFitWarn: "Quality tier is a directional mapping; validate on your evaluation set.",
    memoryFitPass: "Weights, runtime and one active KV sequence fit per device.",
    memoryFitFail: "Static model memory plus KV cache exceeds usable memory on one device.",
    contextFitPass: "Required sequence fits the configured and model context limits.",
    contextFitFail: "Required sequence exceeds the configured or model context limit.",
    peakPending: "No matching prefill/decode benchmark; peak SLA is not proven.",
    privacyPass: "Deployment direction respects the selected privacy constraint.",
    costPending: "Cloud is official-priced; Local and Hybrid await whole-system CAPEX.",
    explore: "Explore the economics",
    exploreHint: "Scale the workload and rerun capacity screening. Local economics stay pending until CAPEX is known.",
    workloadScale: "Workload scale",
    costPerMonth: "Cost / month (USD)",
    currentVolume: "Current scenario",
    provideCapexForCurve: "Provide CAPEX and remaining local assumptions to draw the Local and Hybrid curves.",
    scenarioVolume: "Scenario volume",
    cloudVariable: "Cloud variable spend",
    localEconomics: "Local economics",
    hybridEconomics: "Hybrid economics",
    memorySystems: "Memory-screened systems",
    breakEven: "Break-even",
    pending: "Pending",
    breakEvenNote: "A crossover is only calculated after CAPEX is provided; the sensitivity engine then preserves system-count step changes.",
    assumptions: "Assumptions & methodology",
    assumptionsSummary: "Calculation basis, capacity guardrails and pending-value rules",
    flowWorkload: "Workload",
    flowUsage: "AI usage",
    flowModel: "Model layer",
    flowCapacity: "Capacity engine",
    flowEconomics: "Economics",
    flowDecision: "Decision",
    methodUsage: "Usage",
    methodUsageBody: "Business tasks and model calls are separate. Tokens are defined per complete task; retries add expected volume while agent turns change call count.",
    methodMemory: "Memory",
    methodMemoryBody: "Weights + runtime + activation scratch + KV cache must fit one device unless model sharding is explicitly validated. Extra GPUs can host replicas only after this check.",
    methodPerformance: "Performance",
    methodPerformanceBody: "Systems must eventually satisfy memory concurrency, prefill TTFT, per-user decode and peak-rate constraints. Missing matched benchmarks produce Pending, not a green pass.",
    methodEconomics: "Economics",
    methodEconomicsBody: "Cloud uses official token rates. Local/Hybrid 3-year TCO, cost/task and break-even remain Pending CAPEX until a whole-system price is provided.",
    bridgeNote: "Data bridge: selected model, GPU and Lenovo product records were copied from the clean AI Compute Advisor catalog snapshot dated 2026-08-11. This project is independently maintained and does not share UI or product logic.",
    sources: "Sources",
    sourcesSummary: "official and primary records",
    lastVerified: "Last verified",
    searchSources: "Search provider, title or type",
    all: "All",
    models: "Models",
    hardware: "Hardware",
    cloudPricing: "Cloud Pricing",
    methodology: "Methodology",
    openSource: "Open source",
    noSources: "No sources match this search.",
    maintenance: "Data maintenance",
    footer: "Independent prototype · AI Compute Advisor data bridge · No invented hardware CAPEX",
  },
  zh: {
    navCalculator: "计算器",
    navEconomics: "经济性",
    navMethod: "方法论",
    reset: "重置场景",
    eyebrow: "考虑容量约束的 AI 经济性分析",
    title: "先算清 AI 工作负载的经济账。",
    intro: "在投入预算前，结合显存、Context 与峰值容量约束，对比本地、云端和混合部署。",
    prototype: "独立 V1 原型",
    prototypeNote: "官方云端价格 · CAPEX 安全输出",
    start: "开始构建场景",
    workload: "工作负载与假设",
    workloadHint: "构建一个典型月份；所有控件都会即时刷新分析结果。",
    scenario: "工作负载场景",
    scenarioApplied: "已应用方向性场景预设",
    scenarioAdjusted: "已基于预设调整",
    restorePreset: "恢复场景预设",
    scenarioPresetHint: "选择场景会自动填充工作负载 Bar 与约束；手动调整后会标记为“已调整”，并可一键恢复预设。",
    scenarioCustomHint: "自定义场景 · 当前数值由你直接控制。",
    team: "团队规模",
    apiClients: "API 客户端组数",
    tasks: "每人每天 AI 任务数",
    requestsPerClient: "每组每天请求数",
    days: "每月工作日",
    input: "每任务输入 Token",
    output: "每任务输出 Token",
    peak: "峰值并发用户",
    peakRequests: "峰值并发请求",
    tokenBasis: "Token 口径：按完整业务任务计；agent turns 改变调用次数，不重复放大 Token。",
    characteristics: "工作负载特征",
    characteristicsHint: "将业务意图映射为容量与部署约束。",
    contextRequirement: "Context 需求",
    quality: "质量要求",
    response: "响应优先级",
    privacy: "数据部署边界",
    basic: "基础",
    advanced: "进阶",
    frontier: "前沿",
    throughput: "吞吐优先",
    balanced: "平衡",
    latency: "延迟优先",
    cloudOk: "允许云端",
    sensitive: "敏感数据 · 本地优先",
    localOnly: "必须本地",
    privacyHelp: "“允许云端”表示数据可发送至获批云厂商；“本地优先”表示敏感任务留在本地，非敏感或突发流量可用云端；“必须本地”表示所有工作负载数据均不离开本地环境。",
    modelCompute: "模型与算力",
    modelComputeHint: "离散选项使用下拉选择，不使用滑杆。",
    modelFamily: "模型家族",
    variant: "型号",
    quantization: "量化方式",
    configuredContext: "配置 Context",
    localProduct: "本地计算产品",
    cloudComparator: "云端对比模型",
    searchModelOptions: "搜索名称、提供方或模型 ID",
    searchCloudOptions: "搜索云厂商、模型或 API 模型 ID",
    searchProductOptions: "搜索产品、GPU 或产品 ID",
    noModelOptions: "没有匹配的模型型号。",
    noCloudOptions: "没有匹配的云端模型。",
    noProductOptions: "没有匹配的本地产品。",
    modelCard: "模型概览",
    computeCard: "本地算力概览",
    cloudCard: "官方云端价格卡",
    technicalDetails: "技术规格与价格明细",
    technicalDetailsSummary: "用于复核模型、显存与 API 价格的可选信息",
    parameters: "参数",
    totalActiveParameters: "总参数 / 激活参数",
    maxContext: "最大 Context",
    nativeContext: "原生 Context",
    extendedContext: "扩展 Context",
    apiModel: "API 模型 ID",
    billingRegion: "计费范围",
    inputRate: "Input",
    cachedRate: "Cached Input",
    outputRate: "Output",
    perMillion: "每 100 万 Token",
    usableMemory: "每设备可用显存",
    physicalMemory: "物理 GPU 显存",
    noSharding: "模型分片尚未验证",
    capex: "本地硬件 CAPEX",
    notProvided: "未提供",
    hardwareEconomics: "本地集群与经济假设",
    hardwareEconomicsSummary: "支持多台整机部署，只填写你已掌握的成本数据",
    plannedSystems: "计划部署系统数",
    capexPerSystem: "整机 CAPEX / 台",
    amortizationYears: "摊销年限",
    years: "年",
    loadPower: "单机负载功耗",
    catalogPower: "Catalog 方向性功耗",
    powerOverrideHelp: "留空则使用 Catalog 中的方向性功耗；有实测墙上功耗时可覆盖。",
    operatingHours: "每日运行小时",
    powerUtilization: "电力负载系数",
    electricityRate: "电价 / kWh",
    electricityAssumption: "可编辑场景假设，不是厂商数据。",
    maintenanceCost: "单机每年维护与 IT 成本",
    excludedByDefault: "0 表示本场景暂不计入。",
    benchmarkInputs: "可选的匹配性能数据",
    benchmarkInputsHelp: "仅填写当前模型 × 量化 × Runtime × 产品的精确匹配结果；用户输入仍标记为 Estimated。",
    benchmarkConcurrency: "单机验证并发流数",
    humanFactor: "人力因素",
    optional: "可选",
    humanFactorSummary: "仅计算本地相对云端增加的复核投入；未填写则不计入",
    engineerHourlyCost: "完全成本口径员工时薪",
    extraReviewTime: "本地相对云端增加的复核时间",
    minutesPerTask: "分钟 / 业务任务",
    humanFactorHelp: "0 分钟表示人工复核相同；如增加复核时间，需填写时薪。混合部署仅按本地份额计入。",
    advancedAssumptions: "高级假设",
    advancedSummary: "缓存、Agent 行为、负载形态与 SLA 目标",
    cache: "云端 Cache 命中率",
    localWorkloadShare: "混合部署中本地处理占比",
    turns: "平均 Agent 轮次",
    retry: "重试率",
    peakAverage: "峰值 / 平均负载",
    ttft: "目标 TTFT",
    utilization: "利用率目标",
    activeHours: "每日活跃小时",
    decodeTarget: "每用户 Decode 目标",
    benchmarkCoverage: "Benchmark 覆盖情况",
    benchmarkMatch: "精确匹配 Benchmark",
    none: "无",
    prefill: "Prefill 吞吐",
    decode: "Decode 吞吐",
    measuredTtft: "实测 p95 TTFT",
    notMeasured: "未实测",
    benchmarkWarning: "在补充 model × quantization × runtime × product 匹配的 benchmark 前，容量仅为显存筛选结果。",
    snapshot: "实时工作负载概览",
    comparisonSummary: "决策汇总",
    comparisonSummaryHint: "左侧集中调整输入，右侧把 Cloud / Local / Hybrid 的实时结果放在一起比较。",
    monthlyTasks: "每月 AI 任务",
    monthlyTokens: "每月 Token",
    modelCalls: "每月模型调用",
    peakConcurrency: "峰值并发",
    technicalScreen: "技术筛选",
    tasksUnit: "个任务 / 月",
    tokensUnit: "Token / 月",
    callsUnit: "次调用 / 月",
    usersUnit: "并发用户",
    systemsUnit: "套系统",
    plannedRequired: "计划部署 / 显存下限",
    performancePendingShort: "性能待验证",
    annualCost: "年度运行成本",
    deployment: "多机部署方案",
    deploymentHint: "通过独立副本横向扩展；未验证分片前，不合并多卡或多机显存。",
    memoryMinimum: "显存容量下限",
    performanceMinimum: "峰值性能下限",
    plannedFleet: "计划部署",
    capacityCoverage: "容量筛选",
    fleetCovered: "已覆盖显存下限",
    fleetShort: "低于显存下限",
    needsMoreSystems: "需要增加系统",
    clusterFootprint: "集群规模",
    replicaOnly: "仅副本并行",
    totalGpus: "GPU 总数",
    requiredSystems: "最低所需系统",
    pendingBenchmark: "等待匹配 Benchmark",
    tcoComparison: "Cloud / Local / Hybrid 对比",
    tcoComparisonHint: "把成本、占比与容量差异放进同一张表，便于横向判断。",
    metric: "指标",
    confidence: "可信度",
    costBreakdown: "已知月度成本明细",
    annualBreakdown: "年度成本构成",
    annualBreakdownHint: "将云端 Token 与计划部署集群按成本驱动项拆开",
    amortizedCapex: "CAPEX 摊销",
    electricity: "电费",
    maintenanceIt: "维护与 IT",
    incrementalHuman: "增量人工复核",
    cloudTokens: "云端 Token",
    relativeCloud: "相对 Cloud 差额",
    pendingInputs: "待补充输入",
    userProvided: "用户提供",
    lowerBoundOnly: "仅显存容量下限",
    summaryRecommendationPrefix: "当前方向",
    systemsScreening: "套系统起步 · 仅显存筛选",
    systemScreeningOne: "套系统起步 · 仅显存筛选",
    liveNote: "结果会基于完整场景重新计算。",
    economics: "经济性结果",
    economicsHint: "已知数据参与计算；缺失 CAPEX 会传播为待定，绝不按 0 处理。",
    cloud: "云端",
    local: "本地",
    hybrid: "混合",
    recommended: "当前方向",
    monthlyCost: "月度成本",
    threeYear: "三年 TCO",
    systems: "系统数量",
    share: "云端 / 本地占比",
    costTask: "每任务成本",
    providerManaged: "云厂商管理",
    pendingCapex: "待补充 CAPEX",
    invalidCapex: "CAPEX 必须大于 0",
    pendingPower: "待补充功耗数据",
    pendingHumanRate: "待补充员工时薪",
    pendingLocalAssumptions: "待补充本地成本假设",
    cloudSubtotal: "已知云端小计",
    apiPricing: "官方 API 价格",
    technicalOnly: "仅技术筛选",
    provisional: "暂定经济性",
    costGuardrail: "在获得整机 CAPEX 前，本地与混合部署总成本保持待定。不会用 GPU 标价替代整机价格。",
    recommendation: "当前建议",
    why: "为何是这个配置",
    recCloudTitle: "以云端作为成本基准",
    recCloudBody: "云端是目前唯一价格完整的方案。在补齐整机 CAPEX 与匹配 benchmark 前，本地与混合部署只作为技术候选。",
    recLocalTitle: "本地优先的技术候选",
    recLocalBody: "该工作负载要求本地处理。当前可筛选显存与 Context；在补齐 CAPEX 与峰值实测前，采购经济性仍为暂定。",
    recHybridTitle: "混合部署的技术候选",
    recHybridBody: "敏感任务保留在本地，突发流量使用云端。这是部署方向，不是成本胜者，因为本地 CAPEX 尚缺失。",
    recPendingTitle: "部署方向已明确 · 容量仍待验证",
    recPendingBody: "可根据你提供的输入估算集群成本，但尚无精确匹配的 Prefill / Decode / TTFT Benchmark 证明峰值容量；当前系统数仅代表显存下限。",
    recNeedsTitle: "本地要求需要调整配置",
    recNeedsBody: "所选模型或 Context 无法适配当前本地产品。请先更换模型、量化、Context 或产品，再评估经济性。",
    modelFit: "模型适配",
    memoryFit: "显存适配",
    contextFit: "Context 适配",
    peakCapacity: "峰值容量",
    privacyFit: "隐私约束",
    costConfidence: "成本可信度",
    pass: "通过",
    warning: "需复核",
    fail: "不适配",
    unknown: "待补齐",
    modelFitPass: "Catalog 等级满足当前质量目标。",
    modelFitWarn: "质量等级仅为方向性映射；请用实际评测集验证。",
    memoryFitPass: "权重、运行时与一个活跃 KV 序列可装入单设备。",
    memoryFitFail: "静态模型显存与 KV cache 超出单设备可用显存。",
    contextFitPass: "所需序列满足配置与模型 Context 上限。",
    contextFitFail: "所需序列超出配置或模型 Context 上限。",
    peakPending: "缺少匹配的 Prefill/Decode benchmark，峰值 SLA 尚未证明。",
    privacyPass: "部署方向符合所选隐私约束。",
    costPending: "云端为官方定价；本地与混合部署等待整机 CAPEX。",
    explore: "探索经济性",
    exploreHint: "缩放工作负载并重新做容量筛选；CAPEX 未知时本地经济性保持待定。",
    workloadScale: "工作负载倍数",
    costPerMonth: "月度成本（USD）",
    currentVolume: "当前场景",
    provideCapexForCurve: "补齐 CAPEX 与本地成本假设后，将绘制 Local 与 Hybrid 曲线。",
    scenarioVolume: "场景用量",
    cloudVariable: "云端可变成本",
    localEconomics: "本地经济性",
    hybridEconomics: "混合经济性",
    memorySystems: "显存筛选系统数",
    breakEven: "盈亏平衡点",
    pending: "待补齐",
    breakEvenNote: "只有补齐 CAPEX 后才计算交点；届时敏感性引擎会保留系统数量的阶梯变化。",
    assumptions: "假设与方法论",
    assumptionsSummary: "计算口径、容量约束与待定值规则",
    flowWorkload: "工作负载",
    flowUsage: "AI 使用量",
    flowModel: "模型层",
    flowCapacity: "容量引擎",
    flowEconomics: "经济引擎",
    flowDecision: "决策",
    methodUsage: "使用量",
    methodUsageBody: "业务任务与模型调用分开计算。Token 按完整任务定义；重试增加期望用量，Agent 轮次只改变调用次数。",
    methodMemory: "显存",
    methodMemoryBody: "除非明确验证模型分片，否则权重、运行时、activation scratch 与 KV cache 必须装入单设备；额外 GPU 仅在通过该检查后用于副本。",
    methodPerformance: "性能",
    methodPerformanceBody: "最终系统数必须同时满足显存并发、Prefill TTFT、单用户 Decode 与峰值速率约束。缺少匹配 benchmark 时输出待定，而不是绿色通过。",
    methodEconomics: "经济性",
    methodEconomicsBody: "云端使用官方 Token 价格。本地/混合部署的三年 TCO、每任务成本和 break-even 在获得整机价格前均为 Pending CAPEX。",
    bridgeNote: "数据桥接：选取的模型、GPU 与 Lenovo 产品记录复制自 2026-08-11 的干净版 AI Compute Advisor catalog。本项目独立维护，不共享 UI 或产品逻辑。",
    sources: "来源",
    sourcesSummary: "条官方与一手记录",
    lastVerified: "最后核验",
    searchSources: "搜索提供方、标题或类型",
    all: "全部",
    models: "模型",
    hardware: "硬件",
    cloudPricing: "云端定价",
    methodology: "方法论",
    openSource: "打开来源",
    noSources: "没有符合搜索条件的来源。",
    maintenance: "数据维护",
    footer: "独立原型 · AI Compute Advisor 数据桥接 · 不虚构硬件 CAPEX",
  },
};

const scenarioLabels = {
  coding_agent: { en: "Coding / Agent", zh: "编程 / Agent" },
  rag_knowledge: { en: "RAG / Knowledge", zh: "RAG / 知识库" },
  office_ai: { en: "Office AI", zh: "办公 AI" },
  content_generation: { en: "Content Generation", zh: "内容生成" },
  enterprise_agent: { en: "Enterprise Agent", zh: "企业 Agent" },
  model_serving: { en: "Model Serving", zh: "模型服务" },
  custom: { en: "Custom", zh: "自定义" },
};

type AppState = {
  teamSize: number;
  tasksPerUserPerDay: number;
  workingDaysPerMonth: number;
  inputTokensPerTask: number;
  outputTokensPerTask: number;
  peakConcurrentUsers: number;
  scenario: keyof typeof scenarioLabels;
  requiredContextTokens: number;
  quality: "basic" | "advanced" | "frontier";
  responsePriority: "throughput" | "balanced" | "latency";
  privacy: "cloud_ok" | "sensitive" | "local_only";
  family: string;
  modelId: string;
  quantizationId: string;
  configuredContextTokens: number;
  productId: string;
  cloudId: string;
  cloudCacheHitRate: number;
  hybridLocalShare: number;
  averageAgentTurns: number;
  retryRate: number;
  peakToAverageLoad: number;
  activeHoursPerDay: number;
  targetTTFTSeconds: number;
  targetDecodeTpsPerUser: number;
  utilizationTarget: number;
  plannedSystems: number;
  capexPerSystemUsd: number | null;
  amortizationYears: number;
  loadPowerWOverride: number | null;
  operatingHoursPerDay: number;
  powerUtilization: number;
  electricityUsdPerKwh: number;
  maintenanceUsdPerSystemPerYear: number;
  fullyLoadedEngineerUsdPerHour: number | null;
  extraReviewMinutesPerTaskLocalVsCloud: number;
  benchmarkPrefillTpsPerSystem: number | null;
  benchmarkDecodeTpsPerSystem: number | null;
  benchmarkConcurrencyPerSystem: number | null;
  benchmarkP95TtftSeconds: number | null;
};

type ScenarioPreset = Omit<AppState,
  "scenario" | "family" | "modelId" | "quantizationId" | "configuredContextTokens" | "productId" | "cloudId" |
  "plannedSystems" | "capexPerSystemUsd" | "amortizationYears" | "loadPowerWOverride" | "operatingHoursPerDay" |
  "powerUtilization" | "electricityUsdPerKwh" | "maintenanceUsdPerSystemPerYear" | "fullyLoadedEngineerUsdPerHour" |
  "extraReviewMinutesPerTaskLocalVsCloud" | "benchmarkPrefillTpsPerSystem" | "benchmarkDecodeTpsPerSystem" |
  "benchmarkConcurrencyPerSystem" | "benchmarkP95TtftSeconds"
>;

const scenarioPresets: Record<Exclude<keyof typeof scenarioLabels, "custom">, ScenarioPreset> = {
  coding_agent: { teamSize: 30, tasksPerUserPerDay: 10, workingDaysPerMonth: 22, inputTokensPerTask: 20000, outputTokensPerTask: 2000, peakConcurrentUsers: 8, requiredContextTokens: 32768, quality: "advanced", responsePriority: "balanced", privacy: "sensitive", cloudCacheHitRate: 0.35, hybridLocalShare: 0.75, averageAgentTurns: 4, retryRate: 0.08, peakToAverageLoad: 4, activeHoursPerDay: 8, targetTTFTSeconds: 2.5, targetDecodeTpsPerUser: 20, utilizationTarget: 0.7 },
  rag_knowledge: { teamSize: 120, tasksPerUserPerDay: 12, workingDaysPerMonth: 22, inputTokensPerTask: 12000, outputTokensPerTask: 1500, peakConcurrentUsers: 24, requiredContextTokens: 65536, quality: "advanced", responsePriority: "latency", privacy: "sensitive", cloudCacheHitRate: 0.65, hybridLocalShare: 0.8, averageAgentTurns: 2, retryRate: 0.05, peakToAverageLoad: 5, activeHoursPerDay: 10, targetTTFTSeconds: 1.5, targetDecodeTpsPerUser: 20, utilizationTarget: 0.65 },
  office_ai: { teamSize: 200, tasksPerUserPerDay: 8, workingDaysPerMonth: 22, inputTokensPerTask: 6000, outputTokensPerTask: 1200, peakConcurrentUsers: 35, requiredContextTokens: 32768, quality: "advanced", responsePriority: "balanced", privacy: "sensitive", cloudCacheHitRate: 0.5, hybridLocalShare: 0.7, averageAgentTurns: 2, retryRate: 0.04, peakToAverageLoad: 5, activeHoursPerDay: 10, targetTTFTSeconds: 2, targetDecodeTpsPerUser: 18, utilizationTarget: 0.7 },
  content_generation: { teamSize: 20, tasksPerUserPerDay: 6, workingDaysPerMonth: 22, inputTokensPerTask: 4000, outputTokensPerTask: 4500, peakConcurrentUsers: 6, requiredContextTokens: 32768, quality: "advanced", responsePriority: "throughput", privacy: "cloud_ok", cloudCacheHitRate: 0.15, hybridLocalShare: 0.2, averageAgentTurns: 2, retryRate: 0.06, peakToAverageLoad: 3, activeHoursPerDay: 8, targetTTFTSeconds: 3, targetDecodeTpsPerUser: 25, utilizationTarget: 0.75 },
  enterprise_agent: { teamSize: 100, tasksPerUserPerDay: 15, workingDaysPerMonth: 22, inputTokensPerTask: 30000, outputTokensPerTask: 3000, peakConcurrentUsers: 30, requiredContextTokens: 131072, quality: "frontier", responsePriority: "latency", privacy: "sensitive", cloudCacheHitRate: 0.45, hybridLocalShare: 0.85, averageAgentTurns: 6, retryRate: 0.1, peakToAverageLoad: 6, activeHoursPerDay: 12, targetTTFTSeconds: 1.5, targetDecodeTpsPerUser: 25, utilizationTarget: 0.65 },
  model_serving: { teamSize: 500, tasksPerUserPerDay: 20, workingDaysPerMonth: 30, inputTokensPerTask: 4000, outputTokensPerTask: 1000, peakConcurrentUsers: 80, requiredContextTokens: 32768, quality: "advanced", responsePriority: "throughput", privacy: "cloud_ok", cloudCacheHitRate: 0.25, hybridLocalShare: 0.2, averageAgentTurns: 1, retryRate: 0.03, peakToAverageLoad: 7, activeHoursPerDay: 24, targetTTFTSeconds: 1, targetDecodeTpsPerUser: 30, utilizationTarget: 0.8 },
};

const defaults: AppState = {
  ...scenarioPresets.coding_agent,
  scenario: "coding_agent",
  family: "DeepSeek",
  modelId: "deepseek-r1-distill-qwen-32b",
  quantizationId: "q4",
  configuredContextTokens: 32768,
  productId: "x-tower-pro5000-72-1x",
  cloudId: "openai-gpt-5.6-luna",
  plannedSystems: 1,
  capexPerSystemUsd: null,
  amortizationYears: 3,
  loadPowerWOverride: null,
  operatingHoursPerDay: 8,
  powerUtilization: 0.6,
  electricityUsdPerKwh: 0.12,
  maintenanceUsdPerSystemPerYear: 0,
  fullyLoadedEngineerUsdPerHour: null,
  extraReviewMinutesPerTaskLocalVsCloud: 0,
  benchmarkPrefillTpsPerSystem: null,
  benchmarkDecodeTpsPerSystem: null,
  benchmarkConcurrencyPerSystem: null,
  benchmarkP95TtftSeconds: null,
};

const contextOptions = [16384, 32768, 65536, 131072, 262144, 524288, 1048576];

function formatContextOption(value: number) {
  return value >= 1048576 ? `${value / 1048576}M` : `${value / 1024}K`;
}

function clampConfiguredContext(modelContext: number, currentContext: number) {
  const allowed = contextOptions.filter((value) => value <= modelContext);
  if (allowed.includes(currentContext)) return currentContext;
  return allowed.at(-1) ?? Math.min(modelContext, currentContext);
}

function formatCloudRate(value: number) {
  const digits = value < 0.01 ? 6 : value < 1 ? 3 : 2;
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: digits })}`;
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  format = (number) => number.toLocaleString(),
  minLabel,
  maxLabel,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
  minLabel?: string;
  maxLabel?: string;
}) {
  const progress = ((value - min) / (max - min)) * 100;
  return (
    <label className="slider-field">
      <span className="slider-heading"><span>{label}</span><strong>{format(value)}</strong></span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--range-progress": `${progress}%` } as React.CSSProperties}
      />
      <span className="range-ends"><span>{minLabel ?? format(min)}</span><span>{maxLabel ?? format(max)}</span></span>
    </label>
  );
}

function Segments<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="segment-field">
      <legend>{label}</legend>
      <div className="segments">
        {options.map((option) => (
          <button key={option.value} type="button" className={value === option.value ? "active" : ""} aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
    </fieldset>
  );
}

function SelectField({ label, value, onChange, children }: { label: string; value: string | number; onChange: (value: string) => void; children: React.ReactNode }) {
  return <label className="select-field"><span>{label}</span><select value={value} onChange={(event) => onChange(event.target.value)}>{children}</select></label>;
}

type SearchableSelectOption = {
  value: string;
  label: string;
  meta?: string;
  searchText?: string;
};

function filterSearchableOptions(options: SearchableSelectOption[], query: string) {
  const normalizedQuery = query.trim().toLocaleLowerCase();
  if (!normalizedQuery) return options;
  return options.filter((option) => (
    `${option.label} ${option.meta ?? ""} ${option.value} ${option.searchText ?? ""}`
      .toLocaleLowerCase()
      .includes(normalizedQuery)
  ));
}

function SearchableSelectField({
  label,
  value,
  options,
  onChange,
  searchPlaceholder,
  emptyMessage,
}: {
  label: string;
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  searchPlaceholder: string;
  emptyMessage: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const labelId = useId();
  const selectedValueId = useId();
  const listboxId = useId();
  const selectedOption = options.find((option) => option.value === value) ?? options[0];
  const filteredOptions = useMemo(() => filterSearchableOptions(options, query), [options, query]);

  const openMenu = (direction: "selected" | "first" | "last" = "selected") => {
    const selectedIndex = options.findIndex((option) => option.value === value);
    const nextIndex = direction === "first" ? 0 : direction === "last" ? options.length - 1 : Math.max(0, selectedIndex);
    setQuery("");
    setActiveIndex(options.length ? nextIndex : -1);
    setIsOpen(true);
  };

  const closeMenu = (restoreTriggerFocus = false) => {
    setIsOpen(false);
    setQuery("");
    setActiveIndex(-1);
    if (restoreTriggerFocus) requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const chooseOption = (option: SearchableSelectOption) => {
    onChange(option.value);
    closeMenu(true);
  };

  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    const closeFromOutside = (event: Event) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) closeMenu();
    };
    const closeFromEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closeMenu(true);
    };
    document.addEventListener("pointerdown", closeFromOutside);
    document.addEventListener("focusin", closeFromOutside);
    document.addEventListener("keydown", closeFromEscape);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("pointerdown", closeFromOutside);
      document.removeEventListener("focusin", closeFromOutside);
      document.removeEventListener("keydown", closeFromEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || activeIndex < 0) return;
    rootRef.current
      ?.querySelector<HTMLElement>(`[data-searchable-option-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, isOpen]);

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((current) => filteredOptions.length ? (current + 1 + filteredOptions.length) % filteredOptions.length : -1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((current) => filteredOptions.length ? (current - 1 + filteredOptions.length) % filteredOptions.length : -1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(filteredOptions.length ? 0 : -1);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(filteredOptions.length ? filteredOptions.length - 1 : -1);
    } else if (event.key === "Enter" && activeIndex >= 0 && filteredOptions[activeIndex]) {
      event.preventDefault();
      chooseOption(filteredOptions[activeIndex]);
    }
  };

  return (
    <div className="select-field searchable-select-field" ref={rootRef}>
      <span className="searchable-select-label" id={labelId}>{label}</span>
      <div className={`searchable-select-shell ${isOpen ? "is-open" : ""}`}>
        <button
          className="searchable-select-trigger"
          ref={triggerRef}
          type="button"
          aria-labelledby={`${labelId} ${selectedValueId}`}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listboxId : undefined}
          onClick={() => isOpen ? closeMenu() : openMenu()}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              openMenu("first");
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              openMenu("last");
            }
          }}
        >
          <span className="searchable-select-trigger-copy">
            <strong className="searchable-select-value" id={selectedValueId}>{selectedOption?.label ?? value}</strong>
            {selectedOption?.meta ? <small className="searchable-select-meta">{selectedOption.meta}</small> : null}
          </span>
          <span className="searchable-select-chevron" aria-hidden="true">⌄</span>
        </button>
        {isOpen ? (
          <div className="searchable-select-popover">
            <input
              className="searchable-select-search"
              ref={inputRef}
              type="search"
              role="combobox"
              autoComplete="off"
              spellCheck={false}
              value={query}
              aria-label={`${label}: ${searchPlaceholder}`}
              aria-expanded="true"
              aria-autocomplete="list"
              aria-controls={listboxId}
              aria-activedescendant={activeIndex >= 0 ? `${listboxId}-option-${activeIndex}` : undefined}
              placeholder={searchPlaceholder}
              onChange={(event) => {
                const nextQuery = event.target.value;
                setQuery(nextQuery);
                setActiveIndex(filterSearchableOptions(options, nextQuery).length ? 0 : -1);
              }}
              onKeyDown={handleSearchKeyDown}
            />
            <ul className="searchable-select-list" id={listboxId} role="listbox" aria-labelledby={labelId}>
              {filteredOptions.map((option, index) => (
                <li
                  className={`searchable-select-option ${index === activeIndex ? "is-active" : ""} ${option.value === value ? "is-selected" : ""}`}
                  id={`${listboxId}-option-${index}`}
                  key={option.value}
                  role="option"
                  tabIndex={-1}
                  aria-selected={option.value === value}
                  data-searchable-option-index={index}
                  onPointerMove={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => chooseOption(option)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      chooseOption(option);
                    }
                  }}
                >
                  <span className="searchable-select-option-copy">
                    <strong className="searchable-select-option-label">{option.label}</strong>
                    {option.meta ? <small className="searchable-select-option-meta">{option.meta}</small> : null}
                  </span>
                  {option.value === value ? <span className="searchable-select-check" aria-hidden="true">✓</span> : null}
                </li>
              ))}
            </ul>
            {!filteredOptions.length ? <p className="searchable-select-empty" role="status">{emptyMessage}</p> : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min = 0,
  step = "any",
  unit,
  placeholder,
  help,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  min?: number;
  step?: number | "any";
  unit?: string;
  placeholder?: string;
  help?: string;
}) {
  return (
    <label className="number-field">
      <span>{label}</span>
      <div>
        <input
          type="number"
          min={min}
          step={step}
          value={value ?? ""}
          placeholder={placeholder}
          onChange={(event) => {
            if (event.target.value === "") return onChange(null);
            const parsed = Number(event.target.value);
            onChange(Number.isFinite(parsed) ? parsed : null);
          }}
        />
        {unit ? <b>{unit}</b> : null}
      </div>
      {help ? <small>{help}</small> : null}
    </label>
  );
}

function ConfidenceTag({ value }: { value: Evidence }) {
  return <span className={`confidence-tag tag-${value.toLowerCase().replace(" ", "-")}`}>{value}</span>;
}

function StatusPill({ status, label }: { status: "pass" | "warn" | "fail" | "pending"; label: string }) {
  return <span className={`status-pill ${status}`}><i />{label}</span>;
}

export default function Home() {
  const [language, setLanguage] = useState<Language>("en");
  const [state, setState] = useState(defaults);
  const [scenarioAdjusted, setScenarioAdjusted] = useState(false);
  const [sensitivityScale, setSensitivityScale] = useState(1);
  const [sourceQuery, setSourceQuery] = useState("");
  const [sourceCategory, setSourceCategory] = useState<"All" | "Models" | "Hardware" | "Cloud Pricing" | "Methodology">("All");
  const t = copy[language];

  useEffect(() => { document.documentElement.lang = language === "zh" ? "zh-CN" : "en"; }, [language]);

  const families = useMemo(() => Array.from(new Set(models.map((model) => model.family))), []);
  const familyModels = models.filter((model) => model.family === state.family);
  const selectedModel = models.find((model) => model.id === state.modelId) ?? models[0];
  const selectedQuantization = selectedModel.quantizations.find((item) => item.id === state.quantizationId) ?? selectedModel.quantizations[0];
  const selectedProduct = products.find((product) => product.id === state.productId) ?? products[0];
  const selectedCloud = cloudOfferings.find((offering) => offering.id === state.cloudId) ?? cloudOfferings[0];

  const input: ScenarioInput = {
    workload: {
      teamSize: state.teamSize,
      tasksPerUserPerDay: state.tasksPerUserPerDay,
      workingDaysPerMonth: state.workingDaysPerMonth,
      inputTokensPerTask: state.inputTokensPerTask,
      outputTokensPerTask: state.outputTokensPerTask,
      peakConcurrentUsers: state.peakConcurrentUsers,
      tokenBasis: "per_task_total",
    },
    characteristics: {
      scenario: state.scenario,
      requiredContextTokens: state.requiredContextTokens,
      quality: state.quality,
      responsePriority: state.responsePriority,
      privacy: state.privacy,
    },
    advanced: {
      cloudCacheHitRate: state.cloudCacheHitRate,
      hybridLocalShare: state.hybridLocalShare,
      averageAgentTurns: state.averageAgentTurns,
      retryRate: state.retryRate,
      peakToAverageLoad: state.peakToAverageLoad,
      activeHoursPerDay: state.activeHoursPerDay,
      targetTTFTSeconds: state.targetTTFTSeconds,
      targetDecodeTpsPerUser: state.targetDecodeTpsPerUser,
      utilizationTarget: state.utilizationTarget,
      vramAllocationFraction: 0.9,
    },
    localEconomics: {
      plannedSystems: state.plannedSystems,
      capexPerSystemUsd: state.capexPerSystemUsd,
      amortizationYears: state.amortizationYears,
      loadPowerWOverride: state.loadPowerWOverride,
      operatingHoursPerDay: state.operatingHoursPerDay,
      powerUtilization: state.powerUtilization,
      electricityUsdPerKwh: state.electricityUsdPerKwh,
      maintenanceUsdPerSystemPerYear: state.maintenanceUsdPerSystemPerYear,
      fullyLoadedEngineerUsdPerHour: state.fullyLoadedEngineerUsdPerHour,
      extraReviewMinutesPerTaskLocalVsCloud: state.extraReviewMinutesPerTaskLocalVsCloud,
    },
    capacityEvidence: {
      prefillTokensPerSecond: state.benchmarkPrefillTpsPerSystem,
      decodeTokensPerSecond: state.benchmarkDecodeTpsPerSystem,
      concurrency: state.benchmarkConcurrencyPerSystem,
      ttftP95Seconds: state.benchmarkP95TtftSeconds,
    },
    configuredContextTokens: state.configuredContextTokens,
  };

  const result = calculateScenario(input, selectedModel, selectedQuantization, selectedProduct, selectedCloud);
  const scaledResult = calculateScenario(
    {
      ...input,
      workload: {
        ...input.workload,
        teamSize: input.workload.teamSize * sensitivityScale,
        peakConcurrentUsers: Math.max(1, Math.round(input.workload.peakConcurrentUsers * sensitivityScale)),
      },
    },
    selectedModel,
    selectedQuantization,
    selectedProduct,
    selectedCloud,
  );
  const chartScales = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];
  const chartResults = chartScales.map((scale) => calculateScenario(
    {
      ...input,
      workload: {
        ...input.workload,
        teamSize: input.workload.teamSize * scale,
        peakConcurrentUsers: Math.max(1, Math.round(input.workload.peakConcurrentUsers * scale)),
      },
    },
    selectedModel,
    selectedQuantization,
    selectedProduct,
    selectedCloud,
  ));
  const chartAmounts = chartResults.flatMap((entry) => [entry.economics.cloud.monthlyCost, entry.economics.local.monthlyCost, entry.economics.hybrid.monthlyCost]).flatMap((value) => value.state === "known" ? [value.amount] : []);
  const chartMax = Math.max(1, ...chartAmounts) * 1.12;
  const chartPoints = (strategy: "cloud" | "local" | "hybrid") => chartResults.flatMap((entry, index) => {
    const value = entry.economics[strategy].monthlyCost;
    if (value.state !== "known") return [];
    const x = 52 + index * (636 / (chartResults.length - 1));
    const y = 220 - value.amount / chartMax * 170;
    return [`${x.toFixed(1)},${y.toFixed(1)}`];
  }).join(" ");

  const filteredSources = sources.filter((source) => {
    const inCategory = sourceCategory === "All" || source.category === sourceCategory;
    const haystack = `${source.provider} ${source.title} ${source.type}`.toLowerCase();
    return inCategory && haystack.includes(sourceQuery.trim().toLowerCase());
  });

  const set = <K extends keyof AppState>(key: K, value: AppState[K]) => setState((current) => ({ ...current, [key]: value }));
  const setScenarioValue = <K extends keyof AppState>(key: K, value: AppState[K]) => {
    setState((current) => ({ ...current, [key]: value }));
    setScenarioAdjusted(true);
  };
  const applyScenario = (scenario: keyof typeof scenarioLabels) => {
    if (scenario === "custom") {
      setState((current) => ({ ...current, scenario }));
    } else {
      setState((current) => ({ ...current, ...scenarioPresets[scenario], scenario }));
    }
    setScenarioAdjusted(false);
  };
  const clearedPerformanceEvidence = {
    benchmarkPrefillTpsPerSystem: null,
    benchmarkDecodeTpsPerSystem: null,
    benchmarkConcurrencyPerSystem: null,
    benchmarkP95TtftSeconds: null,
  } as const;
  const changeFamily = (family: string) => {
    const first = models.find((model) => model.family === family) ?? models[0];
    setState((current) => ({ ...current, family, modelId: first.id, quantizationId: first.quantizations[0].id, configuredContextTokens: clampConfiguredContext(first.contextWindowTokens, current.configuredContextTokens), ...clearedPerformanceEvidence }));
  };
  const changeModel = (modelId: string) => {
    const next = models.find((model) => model.id === modelId) ?? models[0];
    setState((current) => ({ ...current, modelId, family: next.family, quantizationId: next.quantizations[0].id, configuredContextTokens: clampConfiguredContext(next.contextWindowTokens, current.configuredContextTokens), ...clearedPerformanceEvidence }));
  };
  const changeQuantization = (quantizationId: string) => setState((current) => ({ ...current, quantizationId, ...clearedPerformanceEvidence }));
  const changeProduct = (productId: string) => setState((current) => ({ ...current, productId, capexPerSystemUsd: null, loadPowerWOverride: null, ...clearedPerformanceEvidence }));
  const resetScenario = () => { setState(defaults); setScenarioAdjusted(false); setSensitivityScale(1); };

  const recTitle = result.recommendation === "cloud" ? t.recCloudTitle : result.recommendation === "local_candidate" ? t.recLocalTitle : result.recommendation === "hybrid_candidate" ? t.recHybridTitle : result.recommendation === "pending_capacity" ? t.recPendingTitle : t.recNeedsTitle;
  const recBody = result.recommendation === "cloud" ? t.recCloudBody : result.recommendation === "local_candidate" ? t.recLocalBody : result.recommendation === "hybrid_candidate" ? t.recHybridBody : result.recommendation === "pending_capacity" ? t.recPendingBody : t.recNeedsBody;
  const pendingMoneyText = (value: Extract<MoneyValue, { state: "pending" }>) => value.reasons.includes("INVALID_CAPEX") ? t.invalidCapex : value.reasons.includes("PENDING_CAPEX") ? t.pendingCapex : value.reasons.includes("MISSING_POWER_DATA") ? t.pendingPower : value.reasons.includes("MISSING_HUMAN_COST") ? t.pendingHumanRate : t.pendingLocalAssumptions;
  const moneyText = (value: MoneyValue, decimals = 0) => value.state === "known" ? formatUsd(value.amount, decimals) : pendingMoneyText(value);
  const annualizedMoneyText = (value: MoneyValue) => value.state === "known" ? formatUsd(value.amount * 12) : pendingMoneyText(value);
  const systemSummary = result.capacity.sizing.local;
  const hybridSystemSummary = result.capacity.sizing.hybrid;
  const memoryMinimum = systemSummary.memoryMinimumSystems;
  const plannedCoversMemory = systemSummary.plannedMeetsMemoryMinimum;
  const pendingEconomicInputs = state.capexPerSystemUsd === null || state.capexPerSystemUsd <= 0;

  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="AI Compute Economics Advisor home"><span className="brand-mark">A·E</span><span>AI Compute<br />Economics Advisor</span></a>
        <nav className="desktop-nav" aria-label="Primary navigation"><a href="#calculator">{t.navCalculator}</a><a href="#economics">{t.navEconomics}</a><a href="#method">{t.navMethod}</a></nav>
        <div className="header-actions">
          <button className="reset-button" type="button" onClick={resetScenario}>↻ <span>{t.reset}</span></button>
          <div className="language-switch" aria-label="Language"><button type="button" className={language === "zh" ? "active" : ""} aria-pressed={language === "zh"} onClick={() => setLanguage("zh")}>中文</button><button type="button" className={language === "en" ? "active" : ""} aria-pressed={language === "en"} onClick={() => setLanguage("en")}>EN</button></div>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-copy">
          <p className="eyebrow"><span />{t.eyebrow}</p>
          <h1>{t.title}</h1>
          <p className="hero-intro">{t.intro}</p>
          <div className="advisor-links">
            <a className="primary-link" href="#calculator">{t.start}<span>↓</span></a>
            <a className="sizing-link" href={`./ai-sizing-tool.html?lang=${language}`}>AI Sizing Tool <span aria-hidden="true">→</span></a>
          </div>
        </div>
        <div className="prototype-stamp"><span className="pulse-dot" /><div><strong>{t.prototype}</strong><small>{t.prototypeNote}</small></div></div>
      </section>

      <section className="decision-area" id="calculator">
        <div className="decision-workspace">
          <aside className="input-rail" aria-label={t.workload}>
            <section className="input-card workload-card">
              <div className="rail-heading"><div><span className="section-number">01</span><h2>{t.workload}</h2></div><small>{scenarioLabels[state.scenario][language]} · {state.teamSize} · {state.tasksPerUserPerDay}/{language === "zh" ? "天" : "day"}</small></div>
              <div className="input-card-body">
                <SelectField label={t.scenario} value={state.scenario} onChange={(value) => applyScenario(value as keyof typeof scenarioLabels)}>
                  {Object.entries(scenarioLabels).map(([value, label]) => <option key={value} value={value}>{label[language]}</option>)}
                </SelectField>
                <div className={`scenario-preset-note ${scenarioAdjusted ? "is-adjusted" : ""}`}><div><strong>{state.scenario === "custom" ? t.scenarioCustomHint : scenarioAdjusted ? t.scenarioAdjusted : t.scenarioApplied}</strong><span>{state.scenario === "custom" ? "" : t.scenarioPresetHint}</span></div>{scenarioAdjusted && state.scenario !== "custom" ? <button type="button" onClick={() => applyScenario(state.scenario)}>{t.restorePreset}</button> : null}</div>
                <div className="rail-slider-stack">
                  <Slider label={state.scenario === "model_serving" ? t.apiClients : t.team} value={state.teamSize} min={1} max={500} step={1} onChange={(value) => setScenarioValue("teamSize", value)} format={(value) => state.scenario === "model_serving" ? `${value} ${language === "zh" ? "组" : "groups"}` : language === "zh" ? `${value} 人` : `${value} people`} minLabel="1" maxLabel="500" />
                  <Slider label={state.scenario === "model_serving" ? t.requestsPerClient : t.tasks} value={state.tasksPerUserPerDay} min={1} max={40} step={1} onChange={(value) => setScenarioValue("tasksPerUserPerDay", value)} />
                  <Slider label={t.days} value={state.workingDaysPerMonth} min={5} max={31} step={1} onChange={(value) => setScenarioValue("workingDaysPerMonth", value)} format={(value) => language === "zh" ? `${value} 天` : `${value} days`} minLabel="5" maxLabel="31" />
                  <Slider label={t.input} value={state.inputTokensPerTask} min={1000} max={128000} step={1000} onChange={(value) => setScenarioValue("inputTokensPerTask", value)} format={(value) => `${formatCompact(value)} tokens`} minLabel="1K" maxLabel="128K" />
                  <Slider label={t.output} value={state.outputTokensPerTask} min={250} max={16000} step={250} onChange={(value) => setScenarioValue("outputTokensPerTask", value)} format={(value) => `${formatCompact(value)} tokens`} minLabel="250" maxLabel="16K" />
                  <Slider label={state.scenario === "model_serving" ? t.peakRequests : t.peak} value={state.peakConcurrentUsers} min={1} max={100} step={1} onChange={(value) => setScenarioValue("peakConcurrentUsers", value)} />
                </div>
                <p className="inline-method-note"><span>i</span>{t.tokenBasis}</p>
              </div>
            </section>

            <details className="input-card input-accordion">
              <summary><div><span className="section-number">02</span><span><strong>{t.characteristics}</strong><small>{formatContextOption(state.requiredContextTokens)} · {state.quality === "basic" ? t.basic : state.quality === "advanced" ? t.advanced : t.frontier} · {state.privacy === "cloud_ok" ? t.cloudOk : state.privacy === "sensitive" ? t.sensitive : t.localOnly}</small></span></div><span className="summary-plus">+</span></summary>
              <div className="input-card-body">
                <div className="rail-segment-stack">
                  <Segments label={t.contextRequirement} value={String(state.requiredContextTokens)} options={contextOptions.map((value) => ({ value: String(value), label: formatContextOption(value) }))} onChange={(value) => setScenarioValue("requiredContextTokens", Number(value))} />
                  <Segments label={t.quality} value={state.quality} options={[{ value: "basic", label: t.basic }, { value: "advanced", label: t.advanced }, { value: "frontier", label: t.frontier }]} onChange={(value) => setScenarioValue("quality", value)} />
                  <Segments label={t.response} value={state.responsePriority} options={[{ value: "throughput", label: t.throughput }, { value: "balanced", label: t.balanced }, { value: "latency", label: t.latency }]} onChange={(value) => setScenarioValue("responsePriority", value)} />
                  <Segments label={t.privacy} value={state.privacy} options={[{ value: "cloud_ok", label: t.cloudOk }, { value: "sensitive", label: t.sensitive }, { value: "local_only", label: t.localOnly }]} onChange={(value) => setScenarioValue("privacy", value)} />
                </div>
                <p className="privacy-explainer"><span>i</span>{t.privacyHelp}</p>
              </div>
            </details>

            <details className="input-card input-accordion">
              <summary><div><span className="section-number">03</span><span><strong>{t.modelCompute}</strong><small>{selectedModel.name} · {selectedCloud.name}</small></span></div><span className="summary-plus">+</span></summary>
              <div className="input-card-body">
                <div className="rail-select-stack">
                  <SelectField label={t.modelFamily} value={state.family} onChange={changeFamily}>{families.map((family) => <option key={family} value={family}>{family}</option>)}</SelectField>
                  <SearchableSelectField
                    label={t.variant}
                    value={state.modelId}
                    onChange={changeModel}
                    searchPlaceholder={t.searchModelOptions}
                    emptyMessage={t.noModelOptions}
                    options={familyModels.map((model) => ({
                      value: model.id,
                      label: model.name,
                      meta: `${model.provider} · ${model.id}`,
                      searchText: `${model.provider} ${model.family} ${model.series ?? ""} ${model.id}`,
                    }))}
                  />
                  <SelectField label={t.quantization} value={state.quantizationId} onChange={changeQuantization}>{selectedModel.quantizations.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</SelectField>
                  <SelectField label={t.configuredContext} value={state.configuredContextTokens} onChange={(value) => set("configuredContextTokens", Number(value))}>{contextOptions.filter((value) => value <= selectedModel.contextWindowTokens).map((value) => <option key={value} value={value}>{formatContextOption(value)} tokens</option>)}</SelectField>
                  <SearchableSelectField
                    label={t.cloudComparator}
                    value={state.cloudId}
                    onChange={(value) => set("cloudId", value)}
                    searchPlaceholder={t.searchCloudOptions}
                    emptyMessage={t.noCloudOptions}
                    options={cloudOfferings.map((offering) => ({
                      value: offering.id,
                      label: offering.name,
                      meta: `${offering.provider} · ${offering.modelId}`,
                      searchText: `${offering.provider} ${offering.modelId} ${offering.id} ${offering.region} ${offering.serviceTier}`,
                    }))}
                  />
                </div>
                <details className="selection-details compact-details">
                  <summary><span><strong>{t.technicalDetails}</strong><small>{t.technicalDetailsSummary}</small></span><span className="summary-plus">+</span></summary>
                  <div className="rail-profile-stack">
                    <article className="profile-card"><div className="profile-card-top"><span>{t.modelCard}</span><ConfidenceTag value={selectedModel.bridgeConfidence} /></div><h3>{selectedModel.name}</h3><dl><div><dt>{selectedModel.modelType === "moe" ? t.totalActiveParameters : t.parameters}</dt><dd>{selectedModel.parametersB}B{selectedModel.modelType === "moe" ? ` / ${selectedModel.activeParametersB}B` : ""}</dd></div><div><dt>{t.nativeContext}</dt><dd>{formatCompact(selectedModel.contextWindowTokens)}</dd></div><div><dt>{t.quantization}</dt><dd>{selectedQuantization.label}</dd></div></dl></article>
                    <article className="profile-card cloud-profile-card"><div className="profile-card-top"><span>{t.cloudCard}</span><ConfidenceTag value="Official" /></div><h3>{selectedCloud.provider} · {selectedCloud.name}</h3><dl className="cloud-rate-grid"><div><dt>{t.inputRate}</dt><dd>{formatCloudRate(selectedCloud.inputUsdPerMillion)}</dd></div><div><dt>{selectedCloud.cacheLabel[language]}</dt><dd>{formatCloudRate(selectedCloud.cachedInputUsdPerMillion)}</dd></div><div><dt>{t.outputRate}</dt><dd>{formatCloudRate(selectedCloud.outputUsdPerMillion)}</dd></div></dl><p>{t.perMillion} · {selectedCloud.pricingNote[language]}</p></article>
                  </div>
                </details>
              </div>
            </details>

            <details className="input-card input-accordion">
              <summary><div><span className="section-number">04</span><span><strong>{t.hardwareEconomics}</strong><small>{state.plannedSystems} {t.systemsUnit} · {state.capexPerSystemUsd && state.capexPerSystemUsd > 0 ? `${formatUsd(state.capexPerSystemUsd)} / ${t.systemsUnit}` : `${t.capex}: ${t.notProvided}`}</small></span></div><span className="summary-plus">+</span></summary>
              <div className="input-card-body">
                <SearchableSelectField
                  label={t.localProduct}
                  value={state.productId}
                  onChange={changeProduct}
                  searchPlaceholder={t.searchProductOptions}
                  emptyMessage={t.noProductOptions}
                  options={products.map((product) => ({
                    value: product.id,
                    label: product.shortName,
                    meta: `${product.gpuCount} × ${product.gpu}`,
                    searchText: `${product.name} ${product.shortName} ${product.gpu} ${product.id}`,
                  }))}
                />
                <div className="selected-hardware-line"><span>{selectedProduct.gpuCount} × {selectedProduct.gpu}</span><strong>{selectedProduct.gpuCount} × {selectedProduct.memoryPerDeviceGiB}GB</strong></div>
                <Slider label={t.plannedSystems} value={state.plannedSystems} min={1} max={64} step={1} onChange={(value) => set("plannedSystems", value)} format={(value) => `${value} ${t.systemsUnit}`} />
                <div className="number-grid">
                  <NumberField label={t.capexPerSystem} value={state.capexPerSystemUsd} onChange={(value) => set("capexPerSystemUsd", value)} min={1} step={100} unit="USD" placeholder={t.notProvided} />
                  <NumberField label={t.loadPower} value={state.loadPowerWOverride} onChange={(value) => set("loadPowerWOverride", value)} min={1} step={1} unit="W" placeholder={selectedProduct.loadPowerW ? `${selectedProduct.loadPowerW}` : t.notProvided} help={t.powerOverrideHelp} />
                </div>
                <Segments label={t.amortizationYears} value={String(state.amortizationYears)} options={[1, 2, 3, 4, 5].map((value) => ({ value: String(value), label: `${value}${language === "zh" ? "年" : "y"}` }))} onChange={(value) => set("amortizationYears", Number(value))} />
                <div className="rail-slider-stack compact-stack">
                  <Slider label={t.operatingHours} value={state.operatingHoursPerDay} min={1} max={24} step={1} onChange={(value) => set("operatingHoursPerDay", value)} format={(value) => `${value} h`} />
                  <Slider label={t.powerUtilization} value={state.powerUtilization * 100} min={10} max={100} step={5} onChange={(value) => set("powerUtilization", value / 100)} format={(value) => `${value}%`} />
                </div>
                <div className="number-grid">
                  <NumberField label={t.electricityRate} value={state.electricityUsdPerKwh} onChange={(value) => set("electricityUsdPerKwh", value ?? 0)} min={0} step={0.01} unit="USD" help={t.electricityAssumption} />
                  <NumberField label={t.maintenanceCost} value={state.maintenanceUsdPerSystemPerYear} onChange={(value) => set("maintenanceUsdPerSystemPerYear", value ?? 0)} min={0} step={100} unit="USD" help={t.excludedByDefault} />
                </div>
                <details className="benchmark-entry">
                  <summary><span><strong>{t.benchmarkInputs}</strong><small>{t.benchmarkInputsHelp}</small></span><span className="summary-plus">+</span></summary>
                  <div className="number-grid benchmark-number-grid">
                    <NumberField label={t.prefill} value={state.benchmarkPrefillTpsPerSystem} onChange={(value) => set("benchmarkPrefillTpsPerSystem", value)} min={0.01} step="any" unit="tok/s" placeholder={t.notMeasured} />
                    <NumberField label={t.decode} value={state.benchmarkDecodeTpsPerSystem} onChange={(value) => set("benchmarkDecodeTpsPerSystem", value)} min={0.01} step="any" unit="tok/s" placeholder={t.notMeasured} />
                    <NumberField label={t.benchmarkConcurrency} value={state.benchmarkConcurrencyPerSystem} onChange={(value) => set("benchmarkConcurrencyPerSystem", value)} min={1} step={1} placeholder={t.notMeasured} />
                    <NumberField label={t.measuredTtft} value={state.benchmarkP95TtftSeconds} onChange={(value) => set("benchmarkP95TtftSeconds", value)} min={0.01} step="any" unit="s" placeholder={t.notMeasured} />
                  </div>
                </details>
              </div>
            </details>

            <details className="input-card input-accordion">
              <summary><div><span className="section-number">05</span><span><strong>{t.humanFactor} <i>{t.optional}</i></strong><small>{state.extraReviewMinutesPerTaskLocalVsCloud > 0 ? `${state.extraReviewMinutesPerTaskLocalVsCloud} ${t.minutesPerTask}` : t.humanFactorSummary}</small></span></div><span className="summary-plus">+</span></summary>
              <div className="input-card-body">
                <NumberField label={t.engineerHourlyCost} value={state.fullyLoadedEngineerUsdPerHour} onChange={(value) => set("fullyLoadedEngineerUsdPerHour", value)} min={1} step={1} unit="USD / h" placeholder={t.notProvided} />
                <Slider label={t.extraReviewTime} value={state.extraReviewMinutesPerTaskLocalVsCloud} min={0} max={30} step={1} onChange={(value) => set("extraReviewMinutesPerTaskLocalVsCloud", value)} format={(value) => `${value} min`} />
                <p className="inline-method-note"><span>i</span>{t.humanFactorHelp}</p>
              </div>
            </details>

            <details className="input-card input-accordion">
              <summary><div><span className="section-number">06</span><span><strong>{t.advancedAssumptions}</strong><small>{t.advancedSummary}</small></span></div><span className="summary-plus">+</span></summary>
              <div className="input-card-body"><div className="rail-slider-stack">
                <Slider label={t.cache} value={state.cloudCacheHitRate * 100} min={0} max={90} step={5} onChange={(value) => setScenarioValue("cloudCacheHitRate", value / 100)} format={(value) => `${value}%`} />
                <Slider label={t.localWorkloadShare} value={state.hybridLocalShare * 100} min={0} max={100} step={5} onChange={(value) => setScenarioValue("hybridLocalShare", value / 100)} format={(value) => `${value}%`} />
                <Slider label={t.turns} value={state.averageAgentTurns} min={1} max={12} step={1} onChange={(value) => setScenarioValue("averageAgentTurns", value)} format={(value) => `${value}×`} />
                <Slider label={t.retry} value={state.retryRate * 100} min={0} max={40} step={1} onChange={(value) => setScenarioValue("retryRate", value / 100)} format={(value) => `${value}%`} />
                <Slider label={t.peakAverage} value={state.peakToAverageLoad} min={1} max={8} step={0.5} onChange={(value) => setScenarioValue("peakToAverageLoad", value)} format={(value) => `${value.toFixed(1)}×`} />
                <Slider label={t.ttft} value={state.targetTTFTSeconds} min={0.5} max={10} step={0.5} onChange={(value) => setScenarioValue("targetTTFTSeconds", value)} format={(value) => `${value.toFixed(1)} s`} />
                <Slider label={t.utilization} value={state.utilizationTarget * 100} min={40} max={90} step={5} onChange={(value) => setScenarioValue("utilizationTarget", value / 100)} format={(value) => `${value}%`} />
                <Slider label={t.activeHours} value={state.activeHoursPerDay} min={4} max={24} step={1} onChange={(value) => setScenarioValue("activeHoursPerDay", value)} format={(value) => `${value} h`} />
                <Slider label={t.decodeTarget} value={state.targetDecodeTpsPerUser} min={5} max={60} step={5} onChange={(value) => setScenarioValue("targetDecodeTpsPerUser", value)} format={(value) => `${value} tok/s`} />
              </div></div>
            </details>
          </aside>

          <section className="comparison-workspace" id="economics" aria-labelledby="decision-summary-title">
            <div className="workspace-heading"><div><span className="live-dot" /><p>{t.snapshot}</p></div><h2 id="decision-summary-title">{t.comparisonSummary}</h2><p>{t.comparisonSummaryHint}</p></div>

            <div className="kpi-strip" aria-live="polite">
              <article className="kpi-card"><span>{t.monthlyTasks}</span><strong>{formatCompact(result.usage.monthlyTasks)}</strong><small>{t.tasksUnit}</small></article>
              <article className="kpi-card kpi-cloud"><span>{t.cloud} · {t.costTask}</span><strong>{moneyText(result.economics.cloud.costPerTask, 3)}</strong><small>{selectedCloud.name}</small></article>
              <article className="kpi-card kpi-local"><span>{t.local} · {t.costTask}</span><strong>{moneyText(result.economics.local.costPerTask, 3)}</strong><small>{pendingEconomicInputs ? `${t.capex}: ${t.notProvided}` : t.userProvided}</small></article>
              <article className="kpi-card"><span>{t.plannedRequired}</span><strong>{state.plannedSystems} / {memoryMinimum === null ? "—" : `≥${memoryMinimum}`}</strong><small>{t.performancePendingShort}</small></article>
            </div>

            <article className={`recommendation-banner ${result.recommendation === "needs_configuration" || result.recommendation === "pending_capacity" ? "is-pending" : ""}`}>
              <div><span>{t.summaryRecommendationPrefix}</span><ConfidenceTag value="Directional" /></div><h3>{recTitle}</h3><p>{recBody}</p>
            </article>

            <article className="tco-panel">
              <div className="panel-heading"><div><span>01</span><div><h3>{t.tcoComparison}</h3><p>{t.tcoComparisonHint}</p></div></div><span className="live-calc">↻ {t.liveNote}</span></div>
              <div className="tco-scroll" role="region" aria-label={t.tcoComparison}>
                <table className="tco-table">
                  <thead><tr><th scope="col">{t.metric}</th><th scope="col" className="cloud-column"><span className="strategy-dot" />{t.cloud}</th><th scope="col" className="local-column"><span className="strategy-dot" />{t.local}</th><th scope="col" className="hybrid-column"><span className="strategy-dot" />{t.hybrid}</th></tr></thead>
                  <tbody>
                    <tr><th scope="row">{t.monthlyCost}</th><td>{moneyText(result.economics.cloud.monthlyCost)}</td><td>{moneyText(result.economics.local.monthlyCost)}</td><td>{moneyText(result.economics.hybrid.monthlyCost)}{result.economics.hybrid.monthlyCost.state === "pending" && typeof result.economics.hybrid.monthlyCost.knownSubtotal === "number" ? <small>{t.cloudSubtotal}: {formatUsd(result.economics.hybrid.monthlyCost.knownSubtotal)}</small> : null}</td></tr>
                    <tr><th scope="row">{t.annualCost}</th><td>{moneyText(result.economics.cloud.annualCost)}</td><td>{moneyText(result.economics.local.annualCost)}</td><td>{moneyText(result.economics.hybrid.annualCost)}</td></tr>
                    <tr className="emphasis-row"><th scope="row">{t.threeYear}</th><td>{moneyText(result.economics.cloud.threeYearTco)}</td><td>{moneyText(result.economics.local.threeYearTco)}</td><td>{moneyText(result.economics.hybrid.threeYearTco)}</td></tr>
                    <tr><th scope="row">{t.costTask}</th><td>{moneyText(result.economics.cloud.costPerTask, 3)}</td><td>{moneyText(result.economics.local.costPerTask, 3)}</td><td>{moneyText(result.economics.hybrid.costPerTask, 3)}</td></tr>
                    <tr><th scope="row">{t.systems}</th><td>{t.providerManaged}</td><td>{state.plannedSystems} / {systemSummary.requiredSystems.state === "known" ? `≥${systemSummary.requiredSystems.value}` : systemSummary.memoryMinimumSystems === null ? t.unknown : `≥${systemSummary.memoryMinimumSystems} · ${t.lowerBoundOnly}`}</td><td>{result.economics.hybrid.localShare === 0 ? "0" : `${state.plannedSystems} / ${hybridSystemSummary.requiredSystems.state === "known" ? `≥${hybridSystemSummary.requiredSystems.value}` : hybridSystemSummary.memoryMinimumSystems === null ? t.unknown : `≥${hybridSystemSummary.memoryMinimumSystems} · ${t.lowerBoundOnly}`}`}</td></tr>
                    <tr><th scope="row">{t.share}</th><td>100% / 0%</td><td>0% / 100%</td><td>{Math.round(result.economics.hybrid.cloudShare * 100)}% / {Math.round(result.economics.hybrid.localShare * 100)}%</td></tr>
                    <tr><th scope="row">{t.confidence}</th><td><ConfidenceTag value="Official" /></td><td><ConfidenceTag value="Directional" /></td><td><ConfidenceTag value="Directional" /></td></tr>
                  </tbody>
                </table>
              </div>
              <p className="guardrail-note"><span>!</span>{t.costGuardrail}</p>
            </article>

            <article className="deployment-panel">
              <div className="panel-heading"><div><span>02</span><div><h3>{t.deployment}</h3><p>{t.deploymentHint}</p></div></div><ConfidenceTag value={selectedProduct.bridgeConfidence} /></div>
              <div className="deployment-body">
                <div className="fleet-visual"><div className="machine-nodes" aria-label={`${state.plannedSystems} ${t.systemsUnit}`}>{Array.from({ length: Math.min(state.plannedSystems, 8) }, (_, index) => <span key={index}><i /><i /></span>)}{state.plannedSystems > 8 ? <b>+{state.plannedSystems - 8}</b> : null}</div><h4>{state.plannedSystems} × {selectedProduct.shortName}</h4><p>{state.plannedSystems * selectedProduct.gpuCount} {t.totalGpus} · {selectedProduct.gpuCount} × {selectedProduct.memoryPerDeviceGiB}GB / {t.systemsUnit} · {t.replicaOnly}</p></div>
                <dl className="deployment-stats">
                  <div><dt>{t.memoryMinimum}</dt><dd>{memoryMinimum === null ? t.fail : `≥ ${memoryMinimum} ${t.systemsUnit}`}</dd></div>
                  <div><dt>{t.performanceMinimum}</dt><dd>{systemSummary.requiredSystems.state === "known" ? `≥ ${systemSummary.requiredSystems.value} ${t.systemsUnit}` : t.pendingBenchmark}</dd></div>
                  <div><dt>{t.plannedFleet}</dt><dd>{state.plannedSystems} {t.systemsUnit} · {state.plannedSystems * selectedProduct.gpuCount} GPU</dd></div>
                  <div><dt>{t.capacityCoverage}</dt><dd><StatusPill status={plannedCoversMemory ? "pending" : "fail"} label={plannedCoversMemory ? t.fleetCovered : t.fleetShort} />{!plannedCoversMemory && memoryMinimum !== null ? <small>{t.needsMoreSystems}: {memoryMinimum - state.plannedSystems}</small> : null}</dd></div>
                </dl>
              </div>
            </article>

            <article className="sensitivity-panel">
              <div className="panel-heading"><div><span>03</span><div><h3>{t.explore}</h3><p>{t.exploreHint}</p></div></div><span className="summary-plus">↗</span></div>
              <div className="cost-volume-chart">
                <div className="chart-legend"><span className="cloud-legend"><i />{t.cloud}</span><span className="local-legend"><i />{t.local}</span><span className="hybrid-legend"><i />{t.hybrid}</span></div>
                <svg viewBox="0 0 720 260" role="img" aria-label={`${t.explore} · ${t.costPerMonth}`}>
                  {[50, 92.5, 135, 177.5, 220].map((y) => <line key={y} x1="52" y1={y} x2="688" y2={y} className="chart-gridline" />)}
                  <line x1="52" y1="50" x2="52" y2="220" className="chart-axis" /><line x1="52" y1="220" x2="688" y2="220" className="chart-axis" />
                  <text x="48" y="224" textAnchor="end">$0</text><text x="48" y="54" textAnchor="end">{formatUsd(chartMax, 0)}</text>
                  <text x="52" y="244" textAnchor="middle">25%</text><text x="290.5" y="244" textAnchor="middle">100%</text><text x="688" y="244" textAnchor="middle">300%</text>
                  <line x1="290.5" y1="50" x2="290.5" y2="220" className="current-volume-line" />
                  <polyline points={chartPoints("cloud")} className="chart-series series-cloud" />
                  {chartPoints("local") ? <polyline points={chartPoints("local")} className="chart-series series-local" /> : null}
                  {chartPoints("hybrid") ? <polyline points={chartPoints("hybrid")} className="chart-series series-hybrid" /> : null}
                  <circle cx="290.5" cy={220 - result.economics.cloud.monthlyCost.amount / chartMax * 170} r="5" className="chart-current cloud-current" />
                </svg>
                {result.economics.local.monthlyCost.state === "pending" ? <p className="chart-pending-note"><span>!</span>{t.provideCapexForCurve}</p> : null}
              </div>
              <div className="sensitivity-inline">
                <div><Slider label={t.workloadScale} value={sensitivityScale * 100} min={25} max={300} step={25} onChange={(value) => setSensitivityScale(value / 100)} format={(value) => `${value}%`} /><dl><div><dt>{t.scenarioVolume}</dt><dd>{formatCompact(scaledResult.usage.monthlyTasks)} {t.tasksUnit}</dd></div><div><dt>{t.memoryMinimum}</dt><dd>{scaledResult.capacity.sizing.local.memoryMinimumSystems === null ? "—" : `≥ ${scaledResult.capacity.sizing.local.memoryMinimumSystems}`}</dd></div></dl></div>
                <div className="sensitivity-bars">
                  <div className="comparison-row cloud-row"><div><span>{t.cloudVariable}</span><strong>{moneyText(scaledResult.economics.cloud.monthlyCost)}/mo</strong></div><div className="comparison-track"><span style={{ width: `${Math.max(8, sensitivityScale / 3 * 100)}%` }} /></div></div>
                  <div className="comparison-row hybrid-row"><div><span>{t.hybridEconomics}</span><strong>{moneyText(scaledResult.economics.hybrid.monthlyCost)}</strong></div><div className={`comparison-track ${scaledResult.economics.hybrid.monthlyCost.state === "pending" ? "pending-track" : ""}`}><span style={{ width: `${Math.max(8, sensitivityScale / 3 * 75)}%` }} /></div></div>
                  <div className="comparison-row local-row"><div><span>{t.localEconomics}</span><strong>{moneyText(scaledResult.economics.local.monthlyCost)}</strong></div><div className={`comparison-track ${scaledResult.economics.local.monthlyCost.state === "pending" ? "pending-track" : ""}`}><span style={{ width: `${Math.max(8, Math.min(100, (scaledResult.capacity.sizing.local.memoryMinimumSystems ?? 1) * 22))}%` }} /></div></div>
                  <div className="break-even-row"><div><span>{t.breakEven}</span><strong>{t.pending} · CAPEX / Benchmark</strong></div><p>{t.breakEvenNote}</p></div>
                </div>
              </div>
            </article>

            <details className="summary-details breakdown-details">
              <summary><span><strong>{t.annualBreakdown}</strong><small>{t.annualBreakdownHint}</small></span><span className="summary-plus">+</span></summary>
              <div className="breakdown-grid">
                {(["cloud", "local", "hybrid"] as const).map((strategy) => {
                  const economics = result.economics[strategy];
                  return <article key={strategy} className={`breakdown-card breakdown-${strategy}`}><div><span className="strategy-dot" /><h4>{strategy === "cloud" ? t.cloud : strategy === "local" ? t.local : t.hybrid}</h4><strong>{moneyText(economics.annualCost)}</strong></div><dl><div><dt>{t.amortizedCapex}</dt><dd>{annualizedMoneyText(economics.breakdown.amortizedCapexMonthly)}</dd></div><div><dt>{t.cloudTokens}</dt><dd>{annualizedMoneyText(economics.breakdown.cloudMonthly)}</dd></div><div><dt>{t.electricity}</dt><dd>{annualizedMoneyText(economics.breakdown.electricityMonthly)}</dd></div><div><dt>{t.maintenanceIt}</dt><dd>{annualizedMoneyText(economics.breakdown.maintenanceMonthly)}</dd></div><div><dt>{t.incrementalHuman}</dt><dd>{annualizedMoneyText(economics.breakdown.incrementalHumanMonthly)}</dd></div></dl></article>;
                })}
              </div>
            </details>

            <details className="summary-details reason-details-light"><summary><span><strong>{t.why}</strong><small>{t.technicalDetailsSummary}</small></span><span className="summary-plus">+</span></summary><div className="reason-grid">
              <article><div><span className="reason-icon">M</span><strong>{t.modelFit}</strong></div><StatusPill status={result.capacity.modelFit ? "pass" : "warn"} label={result.capacity.modelFit ? t.pass : t.warning} /><p>{result.capacity.modelFit ? t.modelFitPass : t.modelFitWarn}</p></article>
              <article><div><span className="reason-icon">V</span><strong>{t.memoryFit}</strong></div><StatusPill status={result.capacity.memoryFit ? "pass" : "fail"} label={result.capacity.memoryFit ? t.pass : t.fail} /><p>{result.capacity.memoryFit ? t.memoryFitPass : t.memoryFitFail}</p><small>{result.capacity.staticGiB.toFixed(1)} GiB + {result.capacity.kvGiBPerSequence.toFixed(1)} GiB KV</small></article>
              <article><div><span className="reason-icon">C</span><strong>{t.contextFit}</strong></div><StatusPill status={result.capacity.contextFit ? "pass" : "fail"} label={result.capacity.contextFit ? t.pass : t.fail} /><p>{result.capacity.contextFit ? t.contextFitPass : t.contextFitFail}</p></article>
              <article><div><span className="reason-icon">P</span><strong>{t.peakCapacity}</strong></div><StatusPill status={result.capacity.performanceState === "pass" ? "pass" : result.capacity.performanceState === "fail" ? "fail" : "pending"} label={result.capacity.performanceState === "pass" ? t.pass : result.capacity.performanceState === "fail" ? t.fail : t.unknown} /><p>{result.capacity.performanceState === "pending_benchmark" ? t.peakPending : t.benchmarkInputsHelp}</p></article>
              <article><div><span className="reason-icon">S</span><strong>{t.privacyFit}</strong></div><StatusPill status="pass" label={t.pass} /><p>{t.privacyPass}</p></article>
              <article><div><span className="reason-icon">$</span><strong>{t.costConfidence}</strong></div><StatusPill status={result.economics.local.monthlyCost.state === "known" ? "pending" : "warn"} label={result.economics.local.monthlyCost.state === "known" ? t.userProvided : t.warning} /><p>{result.economics.local.monthlyCost.state === "known" ? t.provisional : t.costPending}</p></article>
            </div></details>
          </section>
        </div>
      </section>

      <section className="bottom-accordions" id="method">
        <details className="bottom-details">
          <summary><div><span className="section-number">07</span><span><strong>{t.assumptions}</strong><small>{t.assumptionsSummary}</small></span></div><span className="summary-plus">+</span></summary>
          <div className="method-content"><div className="engine-flow">{[t.flowWorkload, t.flowUsage, t.flowModel, t.flowCapacity, t.flowEconomics, t.flowDecision].map((item, index) => <div key={item}><span>{String(index + 1).padStart(2, "0")}</span><strong>{item}</strong>{index < 5 ? <i>→</i> : null}</div>)}</div><div className="method-grid"><article><span>01</span><h3>{t.methodUsage}</h3><p>{t.methodUsageBody}</p></article><article><span>02</span><h3>{t.methodMemory}</h3><p>{t.methodMemoryBody}</p></article><article><span>03</span><h3>{t.methodPerformance}</h3><p>{t.methodPerformanceBody}</p></article><article><span>04</span><h3>{t.methodEconomics}</h3><p>{t.methodEconomicsBody}</p></article></div><p className="bridge-note">{t.bridgeNote}</p></div>
        </details>

        <details className="bottom-details sources-details">
          <summary><div><span className="section-number">08</span><span><strong>{t.sources}</strong><small>{sources.length} {t.sourcesSummary} · {t.lastVerified} 2026-08-15</small></span></div><span className="summary-plus">+</span></summary>
          <div className="sources-content"><div className="source-tools"><label><span className="sr-only">{t.searchSources}</span><input type="search" value={sourceQuery} onChange={(event) => setSourceQuery(event.target.value)} placeholder={t.searchSources} /><i>⌕</i></label><div className="source-tabs">{(["All", "Models", "Hardware", "Cloud Pricing", "Methodology"] as const).map((category) => <button type="button" key={category} className={sourceCategory === category ? "active" : ""} onClick={() => setSourceCategory(category)}>{category === "All" ? t.all : category === "Models" ? t.models : category === "Hardware" ? t.hardware : category === "Cloud Pricing" ? t.cloudPricing : t.methodology}</button>)}</div></div><div className="source-list">{filteredSources.length ? filteredSources.map((source) => <article key={source.id}><div className="source-main"><span>{source.category}</span><h3>{source.title}</h3><p>{source.note[language]}</p></div><div className="source-meta"><strong>{source.provider}</strong><span>{source.type}</span><span>{source.lastVerified}</span><ConfidenceTag value={source.confidence} /><a href={source.url} target="_blank" rel="noreferrer">{t.openSource} ↗</a></div></article>) : <p className="empty-sources">{t.noSources}</p>}</div></div>
        </details>
      </section>

      <footer><a className="brand footer-brand" href="#top"><span className="brand-mark">A·E</span><span>AI Compute<br />Economics Advisor</span></a><p>{t.footer}</p><div className="footer-links"><a href={isGitHubPages ? "./maintenance.html" : "/maintenance"}>{t.maintenance}</a><a href="#top">↑ Top</a></div></footer>
    </main>
  );
}
