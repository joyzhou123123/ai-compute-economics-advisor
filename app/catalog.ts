export type Language = "en" | "zh";
export type Evidence = "Official" | "Measured" | "Vendor Spec" | "Estimated" | "Directional" | "Mock";

export type Quantization = {
  id: string;
  label: string;
  bitsPerParameter: number;
  packingOverheadRatio: number;
};

export type ModelRecord = {
  id: string;
  family: string;
  name: string;
  provider: string;
  parametersB: number;
  activeParametersB: number;
  contextWindowTokens: number;
  kvCacheBytesPerToken?: number;
  capability: "basic" | "balanced" | "advanced" | "frontier";
  quantizations: Quantization[];
  sourceId: string;
  bridgeConfidence: Evidence;
};

export type ComputeProduct = {
  id: string;
  name: string;
  shortName: string;
  gpu: string;
  gpuCount: number;
  memoryPerDeviceGiB: number;
  unifiedMemoryGiB?: number;
  supportsModelSharding: boolean;
  loadPowerW?: number;
  capex: { state: "not_provided"; reason: "CAPEX_NOT_PROVIDED" };
  status: { en: string; zh: string };
  sourceId: string;
  bridgeConfidence: Evidence;
};

export type CloudOffering = {
  id: string;
  name: string;
  inputUsdPerMillion: number;
  cachedInputUsdPerMillion: number;
  outputUsdPerMillion: number;
  sourceId: string;
  lastVerified: string;
};

export type SourceRecord = {
  id: string;
  provider: string;
  title: string;
  category: "Models" | "Hardware" | "Cloud Pricing" | "Methodology";
  type: string;
  url: string;
  lastVerified: string;
  confidence: Evidence;
  note: { en: string; zh: string };
};

// Selected records are bridged from the clean AI Compute Advisor catalog snapshot
// (schema v1, last updated 2026-08-11). This project owns an independent copy.
export const models: ModelRecord[] = [
  {
    id: "llama-3.2-3b-instruct",
    family: "Llama",
    name: "Llama 3.2 3B Instruct",
    provider: "Meta",
    parametersB: 3.21,
    activeParametersB: 3.21,
    contextWindowTokens: 131072,
    kvCacheBytesPerToken: 114688,
    capability: "basic",
    quantizations: [
      { id: "q4", label: "Q4 · 4-bit", bitsPerParameter: 4, packingOverheadRatio: 0.05 },
      { id: "q8", label: "Q8 · 8-bit", bitsPerParameter: 8, packingOverheadRatio: 0.03 },
      { id: "fp16", label: "FP16", bitsPerParameter: 16, packingOverheadRatio: 0 },
    ],
    sourceId: "model-llama32",
    bridgeConfidence: "Official",
  },
  {
    id: "qwen2.5-14b-instruct",
    family: "Qwen",
    name: "Qwen2.5 14B Instruct",
    provider: "Alibaba Cloud",
    parametersB: 14.7,
    activeParametersB: 14.7,
    contextWindowTokens: 131072,
    kvCacheBytesPerToken: 196608,
    capability: "balanced",
    quantizations: [
      { id: "q4", label: "Q4 · 4-bit", bitsPerParameter: 4, packingOverheadRatio: 0.05 },
      { id: "q8", label: "Q8 · 8-bit", bitsPerParameter: 8, packingOverheadRatio: 0.03 },
      { id: "fp16", label: "FP16", bitsPerParameter: 16, packingOverheadRatio: 0 },
    ],
    sourceId: "model-qwen25",
    bridgeConfidence: "Official",
  },
  {
    id: "mistral-small-3.1-24b-instruct",
    family: "Mistral",
    name: "Mistral Small 3.1 24B Instruct",
    provider: "Mistral AI",
    parametersB: 24,
    activeParametersB: 24,
    contextWindowTokens: 131072,
    capability: "advanced",
    quantizations: [
      { id: "q4", label: "Q4 · 4-bit", bitsPerParameter: 4, packingOverheadRatio: 0.05 },
      { id: "q8", label: "Q8 · 8-bit", bitsPerParameter: 8, packingOverheadRatio: 0.03 },
      { id: "bf16", label: "BF16", bitsPerParameter: 16, packingOverheadRatio: 0 },
    ],
    sourceId: "model-mistral31",
    bridgeConfidence: "Official",
  },
  {
    id: "deepseek-r1-distill-qwen-32b",
    family: "DeepSeek",
    name: "DeepSeek-R1-Distill-Qwen-32B",
    provider: "DeepSeek",
    parametersB: 32,
    activeParametersB: 32,
    contextWindowTokens: 131072,
    kvCacheBytesPerToken: 262144,
    capability: "advanced",
    quantizations: [
      { id: "q4", label: "Q4 · 4-bit", bitsPerParameter: 4, packingOverheadRatio: 0.05 },
      { id: "q8", label: "Q8 · 8-bit", bitsPerParameter: 8, packingOverheadRatio: 0.03 },
      { id: "fp16", label: "FP16", bitsPerParameter: 16, packingOverheadRatio: 0 },
    ],
    sourceId: "model-deepseek32",
    bridgeConfidence: "Official",
  },
  {
    id: "llama-3.1-70b-instruct",
    family: "Llama",
    name: "Llama 3.1 70B Instruct",
    provider: "Meta",
    parametersB: 70.6,
    activeParametersB: 70.6,
    contextWindowTokens: 131072,
    kvCacheBytesPerToken: 327680,
    capability: "advanced",
    quantizations: [
      { id: "q4", label: "Q4 · 4-bit", bitsPerParameter: 4, packingOverheadRatio: 0.05 },
      { id: "q8", label: "Q8 · 8-bit", bitsPerParameter: 8, packingOverheadRatio: 0.03 },
      { id: "fp16", label: "FP16", bitsPerParameter: 16, packingOverheadRatio: 0 },
    ],
    sourceId: "model-llama31",
    bridgeConfidence: "Official",
  },
  {
    id: "gpt-oss-20b",
    family: "gpt-oss",
    name: "gpt-oss-20b",
    provider: "OpenAI",
    parametersB: 21,
    activeParametersB: 3.6,
    contextWindowTokens: 131072,
    capability: "advanced",
    quantizations: [
      { id: "mxfp4", label: "MXFP4 · native", bitsPerParameter: 4, packingOverheadRatio: 0.1 },
      { id: "bf16", label: "BF16", bitsPerParameter: 16, packingOverheadRatio: 0 },
    ],
    sourceId: "model-gptoss",
    bridgeConfidence: "Official",
  },
];

export const products: ComputeProduct[] = [
  {
    id: "x-tower-pro5000-72-1x",
    name: "ThinkCentre X Tower — 1× RTX PRO 5000 Blackwell 72GB (Tech Ready)",
    shortName: "X Tower · 1× PRO 5000 72GB",
    gpu: "NVIDIA RTX PRO 5000 Blackwell 72GB",
    gpuCount: 1,
    memoryPerDeviceGiB: 72,
    supportsModelSharding: false,
    loadPowerW: 603,
    capex: { state: "not_provided", reason: "CAPEX_NOT_PROVIDED" },
    status: { en: "Pre-release · validation pending", zh: "预发布 · 待验证" },
    sourceId: "hardware-pro5000",
    bridgeConfidence: "Directional",
  },
  {
    id: "x-tower-pro5000-72-2x",
    name: "ThinkCentre X Tower — 2× RTX PRO 5000 Blackwell 72GB (Tech Ready)",
    shortName: "X Tower · 2× PRO 5000 72GB",
    gpu: "NVIDIA RTX PRO 5000 Blackwell 72GB",
    gpuCount: 2,
    memoryPerDeviceGiB: 72,
    supportsModelSharding: false,
    loadPowerW: 883,
    capex: { state: "not_provided", reason: "CAPEX_NOT_PROVIDED" },
    status: { en: "2 physical GPUs · sharding unverified", zh: "2 张物理 GPU · 分片能力未验证" },
    sourceId: "hardware-pro5000",
    bridgeConfidence: "Directional",
  },
  {
    id: "x-tower-pro5000-48-2x",
    name: "ThinkCentre X Tower — 2× RTX PRO 5000 Blackwell 48GB (Tech Ready)",
    shortName: "X Tower · 2× PRO 5000 48GB",
    gpu: "NVIDIA RTX PRO 5000 Blackwell 48GB",
    gpuCount: 2,
    memoryPerDeviceGiB: 48,
    supportsModelSharding: false,
    loadPowerW: 883,
    capex: { state: "not_provided", reason: "CAPEX_NOT_PROVIDED" },
    status: { en: "2 physical GPUs · sharding unverified", zh: "2 张物理 GPU · 分片能力未验证" },
    sourceId: "hardware-pro5000",
    bridgeConfidence: "Directional",
  },
  {
    id: "x-tower-5090-32",
    name: "ThinkCentre X Tower — GeForce RTX 5090 32GB (MTM)",
    shortName: "X Tower · RTX 5090 32GB",
    gpu: "NVIDIA GeForce RTX 5090",
    gpuCount: 1,
    memoryPerDeviceGiB: 32,
    supportsModelSharding: false,
    loadPowerW: 878,
    capex: { state: "not_provided", reason: "CAPEX_NOT_PROVIDED" },
    status: { en: "MTM option · runtime validation pending", zh: "MTM 选项 · 运行时待验证" },
    sourceId: "hardware-5090",
    bridgeConfidence: "Directional",
  },
  {
    id: "x-tower-5080-16",
    name: "ThinkCentre X Tower — GeForce RTX 5080 16GB (MTM / CTO / SPB)",
    shortName: "X Tower · RTX 5080 16GB",
    gpu: "NVIDIA GeForce RTX 5080",
    gpuCount: 1,
    memoryPerDeviceGiB: 16,
    supportsModelSharding: false,
    loadPowerW: 663,
    capex: { state: "not_provided", reason: "CAPEX_NOT_PROVIDED" },
    status: { en: "Directional option · validate before quote", zh: "方向性选项 · 报价前需验证" },
    sourceId: "hardware-5080",
    bridgeConfidence: "Directional",
  },
  {
    id: "x-ultra-96-unified",
    name: "ThinkCentre X Ultra — 128GB / 96GB GPU allocation (pre-release)",
    shortName: "X Ultra · 96GB allocation",
    gpu: "AMD Radeon 8065S",
    gpuCount: 1,
    memoryPerDeviceGiB: 96,
    unifiedMemoryGiB: 96,
    supportsModelSharding: false,
    capex: { state: "not_provided", reason: "CAPEX_NOT_PROVIDED" },
    status: { en: "Pre-final · runtime and power unknown", zh: "预最终版 · 运行时与功耗未知" },
    sourceId: "hardware-xultra",
    bridgeConfidence: "Directional",
  },
];

export const cloudOfferings: CloudOffering[] = [
  { id: "gpt-5.6-luna", name: "GPT-5.6 Luna · Standard", inputUsdPerMillion: 1, cachedInputUsdPerMillion: 0.1, outputUsdPerMillion: 6, sourceId: "cloud-openai", lastVerified: "2026-08-15" },
  { id: "gpt-5.6-terra", name: "GPT-5.6 Terra · Standard", inputUsdPerMillion: 2.5, cachedInputUsdPerMillion: 0.25, outputUsdPerMillion: 15, sourceId: "cloud-openai", lastVerified: "2026-08-15" },
  { id: "gpt-5.6-sol", name: "GPT-5.6 Sol · Standard", inputUsdPerMillion: 5, cachedInputUsdPerMillion: 0.5, outputUsdPerMillion: 30, sourceId: "cloud-openai", lastVerified: "2026-08-15" },
];

export const sources: SourceRecord[] = [
  {
    id: "model-llama32",
    provider: "Meta",
    title: "Llama 3.2 3B Instruct model card",
    category: "Models",
    type: "Model card",
    url: "https://huggingface.co/meta-llama/Llama-3.2-3B-Instruct",
    lastVerified: "2026-08-15",
    confidence: "Official",
    note: { en: "Architecture and context metadata; no local performance inferred.", zh: "用于架构与 context 元数据；不据此推导本地性能。" },
  },
  {
    id: "model-qwen25",
    provider: "Qwen",
    title: "Qwen2.5 14B Instruct model card",
    category: "Models",
    type: "Model card",
    url: "https://huggingface.co/Qwen/Qwen2.5-14B-Instruct",
    lastVerified: "2026-08-15",
    confidence: "Official",
    note: { en: "Official checkpoint metadata and context guidance.", zh: "官方 checkpoint 元数据与 context 说明。" },
  },
  {
    id: "model-mistral31",
    provider: "Mistral AI",
    title: "Mistral Small 3.1 24B Instruct model card",
    category: "Models",
    type: "Model card",
    url: "https://huggingface.co/mistralai/Mistral-Small-3.1-24B-Instruct-2503",
    lastVerified: "2026-08-15",
    confidence: "Official",
    note: { en: "Official model specification and deployment notes.", zh: "官方模型规格与部署说明。" },
  },
  {
    id: "model-deepseek32",
    provider: "DeepSeek",
    title: "DeepSeek-R1-Distill-Qwen-32B model card",
    category: "Models",
    type: "Model card",
    url: "https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-32B",
    lastVerified: "2026-08-15",
    confidence: "Official",
    note: { en: "Official model and license lineage; performance remains workload-specific.", zh: "官方模型与许可来源；性能仍取决于实际工作负载。" },
  },
  {
    id: "model-llama31",
    provider: "Meta",
    title: "Llama 3.1 70B Instruct model card",
    category: "Models",
    type: "Model card",
    url: "https://huggingface.co/meta-llama/Llama-3.1-70B-Instruct",
    lastVerified: "2026-08-15",
    confidence: "Official",
    note: { en: "Official model specification and usage terms.", zh: "官方模型规格与使用条款。" },
  },
  {
    id: "model-gptoss",
    provider: "OpenAI",
    title: "gpt-oss-20b model card",
    category: "Models",
    type: "Model card",
    url: "https://huggingface.co/openai/gpt-oss-20b",
    lastVerified: "2026-08-15",
    confidence: "Official",
    note: { en: "Native MXFP4 checkpoint details; no TPS assumption added.", zh: "原生 MXFP4 checkpoint 信息；未添加 TPS 假设。" },
  },
  {
    id: "hardware-pro5000",
    provider: "NVIDIA",
    title: "RTX PRO 5000 Blackwell specifications",
    category: "Hardware",
    type: "Product specification",
    url: "https://www.nvidia.com/en-us/products/workstations/professional-desktop-gpus/rtx-pro-5000/",
    lastVerified: "2026-08-11",
    confidence: "Vendor Spec",
    note: { en: "GPU memory and board specifications only; Lenovo system CAPEX is not provided.", zh: "仅用于 GPU 显存与板卡规格；Lenovo 整机 CAPEX 未提供。" },
  },
  {
    id: "hardware-5090",
    provider: "NVIDIA",
    title: "GeForce RTX 5090 specifications",
    category: "Hardware",
    type: "Product specification",
    url: "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5090/",
    lastVerified: "2026-08-11",
    confidence: "Vendor Spec",
    note: { en: "Vendor board specification; system qualification is directional.", zh: "厂商板卡规格；整机资格信息仅为方向性数据。" },
  },
  {
    id: "hardware-5080",
    provider: "NVIDIA",
    title: "GeForce RTX 5080 specifications",
    category: "Hardware",
    type: "Product specification",
    url: "https://www.nvidia.com/en-us/geforce/graphics-cards/50-series/rtx-5080/",
    lastVerified: "2026-08-11",
    confidence: "Vendor Spec",
    note: { en: "Vendor board specification; whole-system price remains unknown.", zh: "厂商板卡规格；整机价格仍未知。" },
  },
  {
    id: "hardware-xultra",
    provider: "AMD",
    title: "Ryzen AI Max+ PRO 495 specifications",
    category: "Hardware",
    type: "Processor specification",
    url: "https://www.amd.com/en/products/processors/laptop/ryzen-pro/ai-max-pro-400-series/amd-ryzen-ai-max-plus-pro-495.html",
    lastVerified: "2026-08-11",
    confidence: "Vendor Spec",
    note: { en: "Processor specification; product configuration is pre-final and directional.", zh: "处理器规格；整机配置为预最终版方向性数据。" },
  },
  {
    id: "cloud-openai",
    provider: "OpenAI",
    title: "API pricing — standard processing",
    category: "Cloud Pricing",
    type: "Pricing",
    url: "https://openai.com/api/pricing/",
    lastVerified: "2026-08-15",
    confidence: "Official",
    note: { en: "Standard token pricing; excludes tools, regional uplift and negotiated contracts.", zh: "标准 Token 价格；不含工具调用、区域加价与协议折扣。" },
  },
  {
    id: "method-pagedattention",
    provider: "UC Berkeley / vLLM",
    title: "Efficient Memory Management for LLM Serving with PagedAttention",
    category: "Methodology",
    type: "Research paper",
    url: "https://arxiv.org/abs/2309.06180",
    lastVerified: "2026-08-15",
    confidence: "Measured",
    note: { en: "Primary methodology reference for KV-cache allocation and serving capacity.", zh: "KV cache 分配与服务容量的一手方法论参考。" },
  },
];
