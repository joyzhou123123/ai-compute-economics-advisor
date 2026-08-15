import type { CloudOffering, ComputeProduct, ModelRecord, Quantization } from "./catalog";

export type ScenarioInput = {
  workload: {
    teamSize: number;
    tasksPerUserPerDay: number;
    workingDaysPerMonth: number;
    inputTokensPerTask: number;
    outputTokensPerTask: number;
    peakConcurrentUsers: number;
    tokenBasis: "per_task_total";
  };
  characteristics: {
    scenario: string;
    requiredContextTokens: number;
    quality: "basic" | "advanced" | "frontier";
    responsePriority: "throughput" | "balanced" | "latency";
    privacy: "cloud_ok" | "sensitive" | "local_only";
  };
  advanced: {
    cloudCacheHitRate: number;
    hybridLocalShare: number;
    averageAgentTurns: number;
    retryRate: number;
    peakToAverageLoad: number;
    activeHoursPerDay: number;
    targetTTFTSeconds: number;
    targetDecodeTpsPerUser: number;
    utilizationTarget: number;
    vramAllocationFraction: number;
  };
  configuredContextTokens: number;
};

export type KnownMoney = {
  state: "known";
  amount: number;
  currency: "USD";
  confidence: "Official" | "Estimated";
};

export type PendingMoney = {
  state: "pending";
  reason: "PENDING_CAPEX" | "MISSING_POWER_DATA";
  knownSubtotal?: number;
};

export type MoneyValue = KnownMoney | PendingMoney;

export type CalculationResult = ReturnType<typeof calculateScenario>;

const GIB = 1024 ** 3;

function qualityRank(value: string) {
  return ({ basic: 1, balanced: 2, advanced: 3, frontier: 4 } as Record<string, number>)[value] ?? 1;
}

export function calculateScenario(
  input: ScenarioInput,
  model: ModelRecord,
  quantization: Quantization,
  product: ComputeProduct,
  cloud: CloudOffering,
) {
  const retryMultiplier = 1 + input.advanced.retryRate;
  const monthlyTasks = input.workload.teamSize * input.workload.tasksPerUserPerDay * input.workload.workingDaysPerMonth;
  const monthlyModelCalls = monthlyTasks * input.advanced.averageAgentTurns * retryMultiplier;

  // Token sliders describe the full business task. Turns change call count and SLA,
  // but do not multiply tokens a second time. Retries add expected token volume.
  const monthlyInputTokens = monthlyTasks * input.workload.inputTokensPerTask * retryMultiplier;
  const monthlyOutputTokens = monthlyTasks * input.workload.outputTokensPerTask * retryMultiplier;
  const monthlyTokens = monthlyInputTokens + monthlyOutputTokens;

  const activeSeconds = input.workload.workingDaysPerMonth * input.advanced.activeHoursPerDay * 3600;
  const averageInputTps = monthlyInputTokens / Math.max(1, activeSeconds);
  const averageOutputTps = monthlyOutputTokens / Math.max(1, activeSeconds);
  const peakInputTps = averageInputTps * input.advanced.peakToAverageLoad;
  const peakOutputTps = averageOutputTps * input.advanced.peakToAverageLoad;

  const plannedSequenceTokens = Math.max(
    input.characteristics.requiredContextTokens,
    input.workload.inputTokensPerTask + input.workload.outputTokensPerTask,
  );
  const contextFit = plannedSequenceTokens <= input.configuredContextTokens && input.configuredContextTokens <= model.contextWindowTokens;

  const weightsGiB = (model.parametersB * 1e9 * quantization.bitsPerParameter / 8 / GIB) * (1 + quantization.packingOverheadRatio);
  const runtimeFixedGiB = 2;
  const activationScratchGiB = Math.max(2, weightsGiB * 0.08);
  const staticGiB = weightsGiB + runtimeFixedGiB + activationScratchGiB;
  const kvBytesPerToken = model.kvCacheBytesPerToken ?? (model.parametersB <= 14 ? 196608 : model.parametersB <= 40 ? 262144 : 327680);
  const kvGiBPerSequence = kvBytesPerToken * plannedSequenceTokens / GIB * 1.1;
  const usableGiBPerDevice = product.memoryPerDeviceGiB * input.advanced.vramAllocationFraction;

  // The bridged Lenovo dual-GPU records do not validate model sharding. A model
  // must fit one device; extra GPUs can host replicas only after that hard check.
  const memoryFit = staticGiB + kvGiBPerSequence <= usableGiBPerDevice;
  const slotsPerDevice = memoryFit
    ? Math.max(1, Math.floor((usableGiBPerDevice - staticGiB) / Math.max(kvGiBPerSequence, 0.01)))
    : 0;
  const memoryConcurrencyPerSystem = slotsPerDevice * product.gpuCount;
  const screeningSystems = memoryFit
    ? Math.max(1, Math.ceil(input.workload.peakConcurrentUsers / Math.max(1, memoryConcurrencyPerSystem)))
    : null;

  const cachedInputTokens = monthlyInputTokens * input.advanced.cloudCacheHitRate;
  const uncachedInputTokens = monthlyInputTokens - cachedInputTokens;
  const averageInputTokensPerCall = input.workload.inputTokensPerTask / Math.max(1, input.advanced.averageAgentTurns);
  const useLongContextRate = cloud.longContext
    ? cloud.longContext.comparison === ">"
      ? averageInputTokensPerCall > cloud.longContext.thresholdTokens
      : averageInputTokensPerCall >= cloud.longContext.thresholdTokens
    : false;
  const cloudRates = useLongContextRate && cloud.longContext ? cloud.longContext : cloud;
  const cloudMonthly =
    uncachedInputTokens / 1e6 * cloudRates.inputUsdPerMillion +
    cachedInputTokens / 1e6 * cloudRates.cachedInputUsdPerMillion +
    monthlyOutputTokens / 1e6 * cloudRates.outputUsdPerMillion;

  const cloudEconomics = {
    monthlyCost: { state: "known", amount: cloudMonthly, currency: "USD", confidence: "Official" } as KnownMoney,
    threeYearTco: { state: "known", amount: cloudMonthly * 36, currency: "USD", confidence: "Official" } as KnownMoney,
    costPerTask: { state: "known", amount: cloudMonthly / Math.max(1, monthlyTasks), currency: "USD", confidence: "Official" } as KnownMoney,
    systems: null,
    cloudShare: 1,
    localShare: 0,
  };

  const localEconomics = {
    monthlyCost: { state: "pending", reason: "PENDING_CAPEX" } as PendingMoney,
    threeYearTco: { state: "pending", reason: "PENDING_CAPEX" } as PendingMoney,
    costPerTask: { state: "pending", reason: "PENDING_CAPEX" } as PendingMoney,
    systems: screeningSystems,
    cloudShare: 0,
    localShare: 1,
  };

  const localShare = input.characteristics.privacy === "local_only"
    ? 1
    : Math.min(1, Math.max(0, input.advanced.hybridLocalShare));
  const hybridCloudSubtotal = cloudMonthly * (1 - localShare);
  const hybridEconomics = {
    monthlyCost: { state: "pending", reason: "PENDING_CAPEX", knownSubtotal: hybridCloudSubtotal } as PendingMoney,
    threeYearTco: { state: "pending", reason: "PENDING_CAPEX", knownSubtotal: hybridCloudSubtotal * 36 } as PendingMoney,
    costPerTask: { state: "pending", reason: "PENDING_CAPEX", knownSubtotal: hybridCloudSubtotal / Math.max(1, monthlyTasks) } as PendingMoney,
    systems: screeningSystems === null ? null : Math.max(1, Math.ceil(screeningSystems * localShare)),
    cloudShare: 1 - localShare,
    localShare,
  };

  const modelFit = qualityRank(model.capability) >= qualityRank(input.characteristics.quality);
  const hardLocalFit = contextFit && memoryFit;
  let recommendation: "cloud" | "local_candidate" | "hybrid_candidate" | "needs_configuration";
  if (!hardLocalFit && input.characteristics.privacy === "local_only") recommendation = "needs_configuration";
  else if (!hardLocalFit) recommendation = "cloud";
  else if (input.characteristics.privacy === "local_only") recommendation = "local_candidate";
  else if (input.characteristics.privacy === "sensitive") recommendation = "hybrid_candidate";
  else recommendation = "cloud";

  return {
    usage: {
      monthlyTasks,
      monthlyModelCalls,
      monthlyInputTokens,
      monthlyOutputTokens,
      monthlyTokens,
      peakConcurrency: input.workload.peakConcurrentUsers,
      averageInputTps,
      averageOutputTps,
      peakInputTps,
      peakOutputTps,
    },
    capacity: {
      modelFit,
      contextFit,
      memoryFit,
      weightsGiB,
      staticGiB,
      kvGiBPerSequence,
      usableGiBPerDevice,
      memoryConcurrencyPerSystem,
      screeningSystems,
      performanceState: "pending_benchmark" as const,
      benchmarkConfidence: "Estimated" as const,
      plannedSequenceTokens,
    },
    economics: {
      cloud: cloudEconomics,
      local: localEconomics,
      hybrid: hybridEconomics,
      breakEven: { state: "pending", reason: "CAPEX_NOT_PROVIDED" } as const,
    },
    recommendation,
  };
}

export function formatCompact(value: number) {
  if (value >= 1e9) return `${(value / 1e9).toFixed(value >= 10e9 ? 1 : 2)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(value >= 10e6 ? 1 : 2)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(value >= 10e3 ? 0 : 1)}K`;
  return Math.round(value).toLocaleString();
}

export function formatUsd(value: number, decimals = 0) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}
