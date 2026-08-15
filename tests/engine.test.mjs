import assert from "node:assert/strict";
import test from "node:test";

import { calculateScenario } from "../app/engine.ts";

const model = {
  id: "test-model-32b",
  family: "Test",
  name: "Test Model 32B",
  provider: "Test",
  modelType: "dense",
  parametersB: 32,
  activeParametersB: 32,
  contextWindowTokens: 131072,
  kvCacheBytesPerToken: 262144,
  capability: "advanced",
  quantizations: [],
  sourceId: "test-model-source",
  bridgeConfidence: "Measured",
};

const quantization = {
  id: "q4",
  label: "Q4",
  bitsPerParameter: 4,
  packingOverheadRatio: 0.05,
};

const product = {
  id: "test-system",
  name: "Test system",
  shortName: "Test system",
  gpu: "Test GPU",
  gpuCount: 1,
  memoryPerDeviceGiB: 72,
  supportsModelSharding: false,
  loadPowerW: 700,
  capex: { state: "not_provided", reason: "CAPEX_NOT_PROVIDED" },
  status: { en: "Test", zh: "测试" },
  sourceId: "test-system-source",
  bridgeConfidence: "Measured",
};

const cloud = {
  id: "test-cloud",
  name: "Test Cloud",
  provider: "Test Cloud",
  modelId: "test-cloud-model",
  region: "Global",
  serviceTier: "Standard",
  contextWindowTokens: 131072,
  inputUsdPerMillion: 2,
  cachedInputUsdPerMillion: 0.2,
  outputUsdPerMillion: 10,
  cacheLabel: { en: "Cached", zh: "缓存" },
  pricingNote: { en: "Test", zh: "测试" },
  sourceId: "test-cloud-source",
  lastVerified: "2026-08-15",
};

function makeInput() {
  return {
    workload: {
      teamSize: 10,
      tasksPerUserPerDay: 2,
      workingDaysPerMonth: 20,
      inputTokensPerTask: 1000,
      outputTokensPerTask: 100,
      peakConcurrentUsers: 8,
      tokenBasis: "per_task_total",
    },
    characteristics: {
      scenario: "test",
      requiredContextTokens: 32768,
      quality: "advanced",
      responsePriority: "balanced",
      privacy: "local_only",
    },
    advanced: {
      cloudCacheHitRate: 0,
      hybridLocalShare: 0.5,
      averageAgentTurns: 1,
      retryRate: 0,
      peakToAverageLoad: 4,
      activeHoursPerDay: 10,
      targetTTFTSeconds: 2,
      targetDecodeTpsPerUser: 20,
      utilizationTarget: 0.7,
      vramAllocationFraction: 0.9,
    },
    configuredContextTokens: 32768,
    capacityEvidence: {
      prefillTokensPerSecond: 10000,
      decodeTokensPerSecond: 400,
      concurrency: 8,
      ttftP95Seconds: 1,
    },
    localEconomics: {
      plannedSystems: 2,
      capexPerSystemUsd: 12000,
      amortizationYears: 3,
      loadPowerWOverride: null,
      operatingHoursPerDay: 10,
      powerUtilization: 0.6,
      electricityUsdPerKwh: 0.16,
      maintenanceUsdPerSystemPerYear: 1500,
      fullyLoadedEngineerUsdPerHour: 175,
      extraReviewMinutesPerTaskLocalVsCloud: 3,
    },
  };
}

function calculate(input = makeInput(), selectedProduct = product) {
  return calculateScenario(input, model, quantization, selectedProduct, cloud);
}

function assertClose(actual, expected, epsilon = 1e-8) {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} should be close to ${expected}`);
}

test("calculates a multi-system monthly, annual and three-year cash TCO", () => {
  const result = calculate();
  const { local } = result.economics;

  assert.equal(local.systems, 2);
  assert.equal(local.monthlyCost.state, "known");
  assert.equal(local.annualCost.state, "known");
  assert.equal(local.threeYearTco.state, "known");
  assert.equal(local.breakdown.electricityMonthly.state, "known");
  assert.equal(local.breakdown.maintenanceMonthly.state, "known");
  assert.equal(local.breakdown.incrementalHumanMonthly.state, "known");

  assertClose(local.breakdown.electricityMonthly.amount, 26.88);
  assertClose(local.breakdown.maintenanceMonthly.amount, 250);
  assertClose(local.breakdown.incrementalHumanMonthly.amount, 3500);
  assertClose(local.monthlyCost.amount, 4443.546666666667);
  assertClose(local.annualCost.amount, 53322.56);
  assertClose(local.threeYearTco.amount, 159967.68);
  assertClose(local.costPerTask.amount, 11.108866666666668);
});

test("never converts missing or zero CAPEX into a known zero total", () => {
  const missing = makeInput();
  missing.localEconomics.capexPerSystemUsd = null;
  const missingResult = calculate(missing).economics.local;
  assert.equal(missingResult.monthlyCost.state, "pending");
  assert.equal(missingResult.monthlyCost.reason, "PENDING_CAPEX");
  assert.equal(missingResult.monthlyCost.amount, undefined);
  assert.ok(missingResult.monthlyCost.knownSubtotal > 0);

  const zero = makeInput();
  zero.localEconomics.capexPerSystemUsd = 0;
  const zeroResult = calculate(zero).economics.local;
  assert.equal(zeroResult.monthlyCost.state, "pending");
  assert.ok(zeroResult.monthlyCost.reasons.includes("INVALID_CAPEX"));
  assert.equal(zeroResult.monthlyCost.amount, undefined);
});

test("keeps required systems pending without complete performance evidence", () => {
  const input = makeInput();
  input.capacityEvidence.prefillTokensPerSecond = null;
  const result = calculate(input);

  assert.equal(result.capacity.performanceState, "pending_benchmark");
  assert.equal(result.capacity.sizing.local.requiredSystems.state, "pending");
  assert.equal(result.capacity.sizing.local.requiredSystems.reason, "MISSING_MATCHED_BENCHMARK");
  assert.equal(result.capacity.sizing.local.memoryMinimumSystems, 2);
  assert.equal(result.economics.local.monthlyCost.state, "known");
  assert.equal(result.economics.breakEven.state, "pending");
  assert.equal(result.economics.breakEven.reason, "BENCHMARK_NOT_PROVIDED");
  assert.equal(result.recommendation, "pending_capacity");
});

test("preserves planned systems separately from the memory lower bound", () => {
  const below = makeInput();
  below.localEconomics.plannedSystems = 1;
  below.capacityEvidence = {
    prefillTokensPerSecond: null,
    decodeTokensPerSecond: null,
    concurrency: null,
    ttftP95Seconds: null,
  };
  const belowSizing = calculate(below).capacity.sizing.local;
  assert.equal(belowSizing.memoryMinimumSystems, 2);
  assert.equal(belowSizing.plannedSystems, 1);
  assert.equal(belowSizing.plannedMeetsMemoryMinimum, false);
  assert.equal(belowSizing.capacityGap, null);

  const above = structuredClone(below);
  above.localEconomics.plannedSystems = 4;
  const aboveSizing = calculate(above).capacity.sizing.local;
  assert.equal(aboveSizing.memoryMinimumSystems, 2);
  assert.equal(aboveSizing.plannedSystems, 4);
  assert.equal(aboveSizing.plannedMeetsMemoryMinimum, true);
  assert.equal(aboveSizing.capacityGap, null);
});

test("uses complete evidence for a performance-qualified required count", () => {
  const result = calculate();
  const sizing = result.capacity.sizing.local;

  assert.equal(result.capacity.performanceState, "pass");
  assert.equal(sizing.requiredSystems.state, "known");
  assert.equal(sizing.requiredSystems.value, 2);
  assert.equal(sizing.requiredSystems.memory, 2);
  assert.equal(sizing.capacityGap, 0);
  assert.equal(result.recommendation, "local_candidate");
});

test("does not recommend a local deployment when the model misses the quality requirement", () => {
  const input = makeInput();
  input.characteristics.quality = "frontier";
  const result = calculate(input);

  assert.equal(result.capacity.modelFit, false);
  assert.equal(result.capacity.contextFit, true);
  assert.equal(result.capacity.memoryFit, true);
  assert.equal(result.recommendation, "needs_configuration");
});

test("treats zero human review delta as known without an hourly rate and scales hybrid review cost", () => {
  const zeroReview = makeInput();
  zeroReview.localEconomics.extraReviewMinutesPerTaskLocalVsCloud = 0;
  zeroReview.localEconomics.fullyLoadedEngineerUsdPerHour = null;
  const zeroReviewResult = calculate(zeroReview);
  assert.equal(zeroReviewResult.economics.local.breakdown.incrementalHumanMonthly.state, "known");
  assert.equal(zeroReviewResult.economics.local.breakdown.incrementalHumanMonthly.amount, 0);

  const hybridInput = makeInput();
  hybridInput.characteristics.privacy = "sensitive";
  const hybridResult = calculate(hybridInput);
  assert.equal(hybridResult.economics.hybrid.breakdown.incrementalHumanMonthly.state, "known");
  assertClose(hybridResult.economics.hybrid.breakdown.incrementalHumanMonthly.amount, 1750);
  assertClose(hybridResult.economics.cloud.monthlyCost.amount, zeroReviewResult.economics.cloud.monthlyCost.amount);
});

test("allows a zero-local-share hybrid to use zero systems without inventing CAPEX", () => {
  const input = makeInput();
  input.characteristics.privacy = "cloud_ok";
  input.advanced.hybridLocalShare = 0;
  input.localEconomics.capexPerSystemUsd = null;
  input.localEconomics.amortizationYears = null;
  input.localEconomics.operatingHoursPerDay = null;
  input.localEconomics.powerUtilization = null;
  input.localEconomics.electricityUsdPerKwh = null;
  input.localEconomics.maintenanceUsdPerSystemPerYear = null;
  input.localEconomics.fullyLoadedEngineerUsdPerHour = null;
  input.localEconomics.extraReviewMinutesPerTaskLocalVsCloud = 0;
  const result = calculate(input);

  assert.equal(result.capacity.sizing.hybrid.memoryMinimumSystems, 0);
  assert.equal(result.capacity.sizing.hybrid.plannedSystems, 0);
  assert.equal(result.capacity.sizing.hybrid.requiredSystems.state, "known");
  assert.equal(result.capacity.sizing.hybrid.requiredSystems.value, 0);
  assert.equal(result.economics.hybrid.systems, 0);
  assert.equal(result.economics.hybrid.monthlyCost.state, "known");
  assertClose(result.economics.hybrid.monthlyCost.amount, result.economics.cloud.monthlyCost.amount);
});

test("keeps power-dependent totals pending until product or user power data exists", () => {
  const productWithoutPower = { ...product };
  delete productWithoutPower.loadPowerW;
  const missingPower = calculate(makeInput(), productWithoutPower).economics.local;
  assert.equal(missingPower.monthlyCost.state, "pending");
  assert.ok(missingPower.monthlyCost.reasons.includes("MISSING_POWER_DATA"));

  const withOverride = makeInput();
  withOverride.localEconomics.loadPowerWOverride = 700;
  const knownPower = calculate(withOverride, productWithoutPower).economics.local;
  assert.equal(knownPower.monthlyCost.state, "known");
});
