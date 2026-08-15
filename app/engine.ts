import type { CloudOffering, ComputeProduct, ModelRecord, Quantization } from "./catalog";

export type CapacityEvidence = {
  prefillTokensPerSecond: number | null;
  decodeTokensPerSecond: number | null;
  concurrency: number | null;
  ttftP95Seconds: number | null;
};

export type LocalEconomicsInput = {
  plannedSystems: number;
  capexPerSystemUsd: number | null;
  amortizationYears: number | null;
  loadPowerWOverride: number | null;
  operatingHoursPerDay: number | null;
  powerUtilization: number | null;
  electricityUsdPerKwh: number | null;
  maintenanceUsdPerSystemPerYear: number | null;
  fullyLoadedEngineerUsdPerHour: number | null;
  extraReviewMinutesPerTaskLocalVsCloud: number;
};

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
  /** Optional only to preserve older saved scenarios. Missing evidence stays Pending. */
  capacityEvidence?: CapacityEvidence;
  /** User-entered hardware economics; an absent block never becomes a zero-cost fleet. */
  localEconomics?: LocalEconomicsInput;
};

export type KnownMoney = {
  state: "known";
  amount: number;
  currency: "USD";
  confidence: "Official" | "User provided" | "Estimated";
  knownSubtotal?: undefined;
};

export type PendingReason =
  | "PENDING_CAPEX"
  | "INVALID_CAPEX"
  | "PENDING_SYSTEM_COUNT"
  | "MISSING_POWER_DATA"
  | "MISSING_LOCAL_COST_ASSUMPTIONS"
  | "MISSING_HUMAN_COST";

export type PendingMoney = {
  state: "pending";
  reason: PendingReason;
  reasons: PendingReason[];
  knownSubtotal?: number;
  amount?: undefined;
  currency?: undefined;
  confidence?: undefined;
};

export type MoneyValue = KnownMoney | PendingMoney;

export type RequiredSystems =
  | {
    state: "known";
    value: number;
    memory: number;
    concurrency: number;
    prefill: number;
    decode: number;
    basis: "matched_benchmark" | "no_local_workload";
  }
  | {
    state: "pending";
    reason: "MISSING_MATCHED_BENCHMARK" | "BENCHMARK_MISSES_SLA" | "CONFIGURATION_DOES_NOT_FIT";
    lowerBound: number | null;
  };

export type DeploymentSizing = {
  memoryMinimumSystems: number | null;
  requiredSystems: RequiredSystems;
  plannedSystems: number | null;
  plannedMeetsMemoryMinimum: boolean;
  /** Number of additional systems required; null until requiredSystems is known. */
  capacityGap: number | null;
};

export type CostBreakdown = {
  upfrontCapex: MoneyValue;
  amortizedCapexMonthly: MoneyValue;
  electricityMonthly: MoneyValue;
  maintenanceMonthly: MoneyValue;
  incrementalHumanMonthly: MoneyValue;
  cloudMonthly: KnownMoney;
};

export type StrategyEconomics = {
  monthlyCost: MoneyValue;
  annualCost: MoneyValue;
  threeYearTco: MoneyValue;
  costPerTask: MoneyValue;
  systems: number | null;
  cloudShare: number;
  localShare: number;
  breakdown: CostBreakdown;
};

export type CalculationResult = ReturnType<typeof calculateScenario>;

const GIB = 1024 ** 3;

const emptyCapacityEvidence: CapacityEvidence = {
  prefillTokensPerSecond: null,
  decodeTokensPerSecond: null,
  concurrency: null,
  ttftP95Seconds: null,
};

const emptyLocalEconomics: LocalEconomicsInput = {
  plannedSystems: 1,
  capexPerSystemUsd: null,
  amortizationYears: null,
  loadPowerWOverride: null,
  operatingHoursPerDay: null,
  powerUtilization: null,
  electricityUsdPerKwh: null,
  maintenanceUsdPerSystemPerYear: null,
  fullyLoadedEngineerUsdPerHour: null,
  extraReviewMinutesPerTaskLocalVsCloud: 0,
};

function qualityRank(value: string) {
  return ({ basic: 1, balanced: 2, advanced: 3, frontier: 4 } as Record<string, number>)[value] ?? 1;
}

function isFinitePositive(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function isFiniteNonNegative(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function knownMoney(
  amount: number,
  confidence: KnownMoney["confidence"] = "Estimated",
): KnownMoney {
  return { state: "known", amount, currency: "USD", confidence };
}

function pendingMoney(reasons: PendingReason[], knownSubtotal?: number): PendingMoney {
  const uniqueReasons = Array.from(new Set(reasons));
  return {
    state: "pending",
    reason: uniqueReasons[0] ?? "MISSING_LOCAL_COST_ASSUMPTIONS",
    reasons: uniqueReasons.length ? uniqueReasons : ["MISSING_LOCAL_COST_ASSUMPTIONS"],
    ...(typeof knownSubtotal === "number" ? { knownSubtotal } : {}),
  };
}

function pendingCapexMoney(): PendingMoney {
  return { state: "pending", reason: "PENDING_CAPEX", reasons: ["PENDING_CAPEX"] };
}

function scaleMoney(value: MoneyValue, multiplier: number): MoneyValue {
  if (value.state === "known") return knownMoney(value.amount * multiplier, value.confidence);
  return pendingMoney(
    value.reasons,
    typeof value.knownSubtotal === "number" ? value.knownSubtotal * multiplier : undefined,
  );
}

function sumMoney(values: MoneyValue[], confidence: KnownMoney["confidence"] = "Estimated"): MoneyValue {
  const knownSubtotal = values.reduce(
    (sum, value) => sum + (value.state === "known" ? value.amount : value.knownSubtotal ?? 0),
    0,
  );
  const reasons = values.flatMap((value) => value.state === "pending" ? value.reasons : []);
  return reasons.length ? pendingMoney(reasons, knownSubtotal) : knownMoney(knownSubtotal, confidence);
}

function perTask(value: MoneyValue, monthlyTasks: number): MoneyValue {
  const divisor = Math.max(1, monthlyTasks);
  if (value.state === "known") return knownMoney(value.amount / divisor, value.confidence);
  return pendingMoney(
    value.reasons,
    typeof value.knownSubtotal === "number" ? value.knownSubtotal / divisor : undefined,
  );
}

function requiredSystemsPending(
  reason: Extract<RequiredSystems, { state: "pending" }>["reason"],
  lowerBound: number | null,
): RequiredSystems {
  return { state: "pending", reason, lowerBound };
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

  // Until model sharding is verified, each replica must fit on one physical GPU.
  // Additional GPUs in a system add replica slots, not pooled model memory.
  const memoryFit = staticGiB + kvGiBPerSequence <= usableGiBPerDevice;
  const slotsPerDevice = memoryFit
    ? Math.max(1, Math.floor((usableGiBPerDevice - staticGiB) / Math.max(kvGiBPerSequence, 0.01)))
    : 0;
  const memoryConcurrencyPerSystem = slotsPerDevice * product.gpuCount;

  const localShare = input.characteristics.privacy === "local_only"
    ? 1
    : Math.min(1, Math.max(0, input.advanced.hybridLocalShare));
  const capacityEvidence = input.capacityEvidence ?? emptyCapacityEvidence;
  const localEconomicsInput = input.localEconomics ?? emptyLocalEconomics;
  const plannedSystems = Number.isInteger(localEconomicsInput.plannedSystems) && localEconomicsInput.plannedSystems >= 1
    ? localEconomicsInput.plannedSystems
    : null;

  const evidencePrefillTps = isFinitePositive(capacityEvidence.prefillTokensPerSecond)
    ? capacityEvidence.prefillTokensPerSecond : null;
  const evidenceDecodeTps = isFinitePositive(capacityEvidence.decodeTokensPerSecond)
    ? capacityEvidence.decodeTokensPerSecond : null;
  const evidenceConcurrency = Number.isInteger(capacityEvidence.concurrency) && isFinitePositive(capacityEvidence.concurrency)
    ? capacityEvidence.concurrency : null;
  const evidenceTtftP95Seconds = isFiniteNonNegative(capacityEvidence.ttftP95Seconds)
    ? capacityEvidence.ttftP95Seconds : null;
  const evidenceComplete =
    evidencePrefillTps !== null &&
    evidenceDecodeTps !== null &&
    evidenceConcurrency !== null &&
    evidenceTtftP95Seconds !== null;
  const measuredDecodePerUser = evidenceComplete
    ? evidenceDecodeTps / evidenceConcurrency
    : null;
  const benchmarkMeetsSla = evidenceComplete &&
    evidenceTtftP95Seconds <= input.advanced.targetTTFTSeconds &&
    measuredDecodePerUser !== null && measuredDecodePerUser >= input.advanced.targetDecodeTpsPerUser;

  function sizeDeployment(share: number): DeploymentSizing {
    if (share <= 0) {
      return {
        memoryMinimumSystems: 0,
        requiredSystems: {
          state: "known",
          value: 0,
          memory: 0,
          concurrency: 0,
          prefill: 0,
          decode: 0,
          basis: "no_local_workload",
        },
        plannedSystems: 0,
        plannedMeetsMemoryMinimum: true,
        capacityGap: 0,
      };
    }

    const strategyPlannedSystems = plannedSystems;
    if (!contextFit || !memoryFit) {
      return {
        memoryMinimumSystems: null,
        requiredSystems: requiredSystemsPending("CONFIGURATION_DOES_NOT_FIT", null),
        plannedSystems: strategyPlannedSystems,
        plannedMeetsMemoryMinimum: false,
        capacityGap: null,
      };
    }

    const strategyPeakConcurrency = Math.max(1, Math.ceil(input.workload.peakConcurrentUsers * share));
    const memoryMinimumSystems = Math.max(1, Math.ceil(strategyPeakConcurrency / Math.max(1, memoryConcurrencyPerSystem)));
    const plannedMeetsMemoryMinimum = strategyPlannedSystems !== null && strategyPlannedSystems >= memoryMinimumSystems;

    if (!evidenceComplete) {
      return {
        memoryMinimumSystems,
        requiredSystems: requiredSystemsPending("MISSING_MATCHED_BENCHMARK", memoryMinimumSystems),
        plannedSystems: strategyPlannedSystems,
        plannedMeetsMemoryMinimum,
        capacityGap: null,
      };
    }

    if (!benchmarkMeetsSla) {
      return {
        memoryMinimumSystems,
        requiredSystems: requiredSystemsPending("BENCHMARK_MISSES_SLA", memoryMinimumSystems),
        plannedSystems: strategyPlannedSystems,
        plannedMeetsMemoryMinimum,
        capacityGap: null,
      };
    }

    const concurrencySystems = Math.max(1, Math.ceil(strategyPeakConcurrency / evidenceConcurrency));
    const prefillSystems = Math.max(1, Math.ceil(
      peakInputTps * share /
      (evidencePrefillTps * input.advanced.utilizationTarget),
    ));
    const decodeSystems = Math.max(1, Math.ceil(
      peakOutputTps * share /
      (evidenceDecodeTps * input.advanced.utilizationTarget),
    ));
    const requiredValue = Math.max(memoryMinimumSystems, concurrencySystems, prefillSystems, decodeSystems);
    const capacityGap = strategyPlannedSystems === null ? null : Math.max(0, requiredValue - strategyPlannedSystems);

    return {
      memoryMinimumSystems,
      requiredSystems: {
        state: "known",
        value: requiredValue,
        memory: memoryMinimumSystems,
        concurrency: concurrencySystems,
        prefill: prefillSystems,
        decode: decodeSystems,
        basis: "matched_benchmark",
      },
      plannedSystems: strategyPlannedSystems,
      plannedMeetsMemoryMinimum,
      capacityGap,
    };
  }

  const localSizing = sizeDeployment(1);
  const hybridSizing = sizeDeployment(localShare);
  const screeningSystems = localSizing.memoryMinimumSystems;
  const performanceState: "pass" | "fail" | "pending_benchmark" = !evidenceComplete
    ? "pending_benchmark"
    : benchmarkMeetsSla ? "pass" : "fail";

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

  const cloudMonthlyMoney = knownMoney(cloudMonthly, "Official");
  const zeroOfficialMoney = knownMoney(0, "Official");
  const cloudEconomics: StrategyEconomics = {
    monthlyCost: cloudMonthlyMoney,
    annualCost: scaleMoney(cloudMonthlyMoney, 12),
    threeYearTco: scaleMoney(cloudMonthlyMoney, 36),
    costPerTask: perTask(cloudMonthlyMoney, monthlyTasks),
    systems: null,
    cloudShare: 1,
    localShare: 0,
    breakdown: {
      upfrontCapex: zeroOfficialMoney,
      amortizedCapexMonthly: zeroOfficialMoney,
      electricityMonthly: zeroOfficialMoney,
      maintenanceMonthly: zeroOfficialMoney,
      incrementalHumanMonthly: zeroOfficialMoney,
      cloudMonthly: cloudMonthlyMoney,
    },
  };

  function buildLocalStrategy(
    share: number,
    sizing: DeploymentSizing,
  ): StrategyEconomics {
    const strategySystems = share <= 0 ? 0 : sizing.plannedSystems;
    const noLocalFleet = strategySystems === 0;
    const systemsReason: PendingReason[] = strategySystems === null ? ["PENDING_SYSTEM_COUNT"] : [];

    const capexValue = localEconomicsInput.capexPerSystemUsd;
    const capexReasons: PendingReason[] = capexValue === null || capexValue === undefined
      ? ["PENDING_CAPEX"]
      : isFinitePositive(capexValue) ? [] : ["INVALID_CAPEX"];
    const amortizationReasons: PendingReason[] = isFinitePositive(localEconomicsInput.amortizationYears)
      ? [] : ["MISSING_LOCAL_COST_ASSUMPTIONS"];

    const overrideProvided = localEconomicsInput.loadPowerWOverride !== null && localEconomicsInput.loadPowerWOverride !== undefined;
    const effectiveLoadPowerW = overrideProvided
      ? (isFinitePositive(localEconomicsInput.loadPowerWOverride) ? localEconomicsInput.loadPowerWOverride : null)
      : (isFinitePositive(product.loadPowerW) ? product.loadPowerW : null);
    const electricityAssumptionsKnown =
      effectiveLoadPowerW !== null &&
      isFinitePositive(localEconomicsInput.operatingHoursPerDay) &&
      localEconomicsInput.operatingHoursPerDay <= 24 &&
      isFinitePositive(localEconomicsInput.powerUtilization) &&
      localEconomicsInput.powerUtilization <= 1 &&
      isFiniteNonNegative(localEconomicsInput.electricityUsdPerKwh);
    const maintenanceKnown = isFiniteNonNegative(localEconomicsInput.maintenanceUsdPerSystemPerYear);
    const reviewMinutes = localEconomicsInput.extraReviewMinutesPerTaskLocalVsCloud;
    const reviewMinutesKnown = isFiniteNonNegative(reviewMinutes);
    const humanCostKnown = reviewMinutesKnown && (
      reviewMinutes === 0 || isFinitePositive(localEconomicsInput.fullyLoadedEngineerUsdPerHour)
    );

    let upfrontCapex: MoneyValue;
    let amortizedCapexMonthly: MoneyValue;
    let electricityMonthly: MoneyValue;
    let maintenanceMonthly: MoneyValue;

    if (noLocalFleet) {
      upfrontCapex = knownMoney(0, "User provided");
      amortizedCapexMonthly = knownMoney(0, "User provided");
      electricityMonthly = knownMoney(0, "Estimated");
      maintenanceMonthly = knownMoney(0, "User provided");
    } else {
      const fleetReasons = [...systemsReason, ...capexReasons];
      upfrontCapex = fleetReasons.length
        ? fleetReasons.length === 1 && fleetReasons[0] === "PENDING_CAPEX"
          ? pendingCapexMoney()
          : pendingMoney(fleetReasons)
        : knownMoney((strategySystems as number) * (capexValue as number), "User provided");
      const monthlyCapexReasons = [...fleetReasons, ...amortizationReasons];
      amortizedCapexMonthly = monthlyCapexReasons.length
        ? pendingMoney(monthlyCapexReasons)
        : knownMoney(
          (strategySystems as number) * (capexValue as number) /
          (12 * (localEconomicsInput.amortizationYears as number)),
          "User provided",
        );
      electricityMonthly = strategySystems === null
        ? pendingMoney(["PENDING_SYSTEM_COUNT"])
        : electricityAssumptionsKnown
          ? knownMoney(
            strategySystems * (effectiveLoadPowerW as number) / 1000 *
            (localEconomicsInput.powerUtilization as number) *
            (localEconomicsInput.operatingHoursPerDay as number) *
            input.workload.workingDaysPerMonth *
            (localEconomicsInput.electricityUsdPerKwh as number),
            "Estimated",
          )
          : pendingMoney([
            effectiveLoadPowerW === null ? "MISSING_POWER_DATA" : "MISSING_LOCAL_COST_ASSUMPTIONS",
          ]);
      maintenanceMonthly = strategySystems === null
        ? pendingMoney(["PENDING_SYSTEM_COUNT"])
        : maintenanceKnown
          ? knownMoney(
            strategySystems * (localEconomicsInput.maintenanceUsdPerSystemPerYear as number) / 12,
            "User provided",
          )
          : pendingMoney(["MISSING_LOCAL_COST_ASSUMPTIONS"]);
    }

    const incrementalHumanMonthly: MoneyValue = humanCostKnown
      ? knownMoney(
        reviewMinutes === 0
          ? 0
          : monthlyTasks * share * reviewMinutes / 60 *
            (localEconomicsInput.fullyLoadedEngineerUsdPerHour as number),
        "User provided",
      )
      : pendingMoney(["MISSING_HUMAN_COST"]);

    const cloudComponent = knownMoney(cloudMonthly * (1 - share), "Official");
    const monthlyCost = sumMoney([
      amortizedCapexMonthly,
      electricityMonthly,
      maintenanceMonthly,
      incrementalHumanMonthly,
      cloudComponent,
    ]);
    const annualCost = scaleMoney(monthlyCost, 12);
    // Three-year cash TCO counts the full acquisition once. It deliberately does
    // not multiply the monthly amortized CAPEX by 36.
    const threeYearTco = sumMoney([
      upfrontCapex,
      scaleMoney(electricityMonthly, 36),
      scaleMoney(maintenanceMonthly, 36),
      scaleMoney(incrementalHumanMonthly, 36),
      scaleMoney(cloudComponent, 36),
    ]);

    return {
      monthlyCost,
      annualCost,
      threeYearTco,
      costPerTask: perTask(monthlyCost, monthlyTasks),
      systems: strategySystems,
      cloudShare: 1 - share,
      localShare: share,
      breakdown: {
        upfrontCapex,
        amortizedCapexMonthly,
        electricityMonthly,
        maintenanceMonthly,
        incrementalHumanMonthly,
        cloudMonthly: cloudComponent,
      },
    };
  }

  const localEconomics = buildLocalStrategy(1, localSizing);
  const hybridEconomics = buildLocalStrategy(localShare, hybridSizing);

  const modelFit = qualityRank(model.capability) >= qualityRank(input.characteristics.quality);
  const hardLocalFit = modelFit && contextFit && memoryFit;
  const localCapacityQualified = localSizing.requiredSystems.state === "known" && localSizing.capacityGap === 0;
  const hybridCapacityQualified = hybridSizing.requiredSystems.state === "known" && hybridSizing.capacityGap === 0;
  let recommendation: "cloud" | "local_candidate" | "hybrid_candidate" | "needs_configuration" | "pending_capacity";
  if (!hardLocalFit && input.characteristics.privacy !== "cloud_ok") recommendation = "needs_configuration";
  else if (!hardLocalFit) recommendation = "cloud";
  else if (input.characteristics.privacy === "local_only") recommendation = localCapacityQualified ? "local_candidate" : "pending_capacity";
  else if (input.characteristics.privacy === "sensitive") recommendation = hybridCapacityQualified ? "hybrid_candidate" : "pending_capacity";
  else recommendation = "cloud";

  const breakEven = localEconomicsInput.capexPerSystemUsd === null || localEconomicsInput.capexPerSystemUsd === undefined
    ? { state: "pending", reason: "CAPEX_NOT_PROVIDED" } as const
    : !isFinitePositive(localEconomicsInput.capexPerSystemUsd)
      ? { state: "pending", reason: "INVALID_CAPEX" } as const
      : performanceState !== "pass"
        ? { state: "pending", reason: "BENCHMARK_NOT_PROVIDED" } as const
        : localSizing.capacityGap !== 0
          ? { state: "pending", reason: "PLANNED_CAPACITY_INSUFFICIENT" } as const
          : { state: "pending", reason: "STEPWISE_CAPACITY_MODEL_REQUIRED" } as const;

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
      sizing: {
        local: localSizing,
        hybrid: hybridSizing,
      },
      performanceState,
      // V1 capacity evidence is entered by the user, so completeness does not
      // upgrade its provenance to Measured. Catalog-backed benchmark records can
      // provide that distinction in a later schema revision.
      benchmarkConfidence: "Estimated" as const,
      measuredDecodePerUser,
      plannedSequenceTokens,
    },
    economics: {
      cloud: cloudEconomics,
      local: localEconomics,
      hybrid: hybridEconomics,
      breakEven,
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
