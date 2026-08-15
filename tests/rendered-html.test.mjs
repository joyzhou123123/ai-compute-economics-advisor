import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the economics advisor", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>AI Compute Economics Advisor<\/title>/i);
  assert.match(html, /Plan the economics of your AI workload/);
  assert.match(html, /Workload &amp; assumptions/);
  assert.match(html, /Not provided/);
  assert.match(html, /Pending CAPEX/);
  assert.match(html, /GPT-5\.6 Luna/);
  assert.match(html, /16K/);
  assert.match(html, /tasks \/ month/);
  assert.match(html, /Decision summary/);
  assert.match(html, /Cloud \/ Local \/ Hybrid comparison/);
  assert.match(html, /Local fleet &amp; economics/);
  assert.match(html, /Planned systems/);
  assert.match(html, /Memory capacity minimum/);
  assert.match(html, /Human factor/);
  assert.match(html, /Sources/);
  assert.doesNotMatch(html, /codex-preview|SkeletonPreview|Your site is taking shape/);
});

test("renders an accessible Cloud, Local, and Hybrid comparison table", async () => {
  const response = await render();
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /<section class="comparison-workspace" id="economics" aria-labelledby="decision-summary-title">/);
  assert.match(html, /<h2 id="decision-summary-title">Decision summary<\/h2>/);
  assert.match(html, /role="region" aria-label="Cloud \/ Local \/ Hybrid comparison"/);
  assert.match(html, /<table class="tco-table">/);
  assert.match(html, /<th scope="col">Metric<\/th>/);
  assert.match(html, /<th scope="col" class="cloud-column">/);
  assert.match(html, /<th scope="col" class="local-column">/);
  assert.match(html, /<th scope="col" class="hybrid-column">/);
  assert.match(html, /<th scope="row">Monthly cost<\/th>/);
  assert.match(html, /<th scope="row">Annual run-rate<\/th>/);
  assert.match(html, /<th scope="row">3-year TCO<\/th>/);
  assert.match(html, /Pending CAPEX/);
});

test("keeps the input rail on document scroll and renders searchable long selectors", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.equal((html.match(/aria-haspopup="listbox"/g) ?? []).length, 3);
  assert.match(html, /aria-expanded="false"/);

  const [page, styles] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);
  assert.match(page, /function SearchableSelectField/);
  assert.match(page, /searchCloudOptions: "Search provider, model or API model ID"/);
  assert.match(page, /searchCloudOptions: "搜索云厂商、模型或 API 模型 ID"/);
  assert.match(page, /aria-activedescendant/);
  const railBlock = styles.match(/\.input-rail\s*{([^}]+)}/)?.[1] ?? "";
  assert.match(railBlock, /position:\s*static/);
  assert.doesNotMatch(railBlock, /max-height|overflow-y|overscroll-behavior/);
});

test("keeps CAPEX and provenance guardrails in source", async () => {
  const [catalog, engine, page, packageJson] = await Promise.all([
    readFile(new URL("../app/catalog.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/engine.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.match(catalog, /state: "not_provided"/);
  assert.match(catalog, /reason: "CAPEX_NOT_PROVIDED"/);
  assert.match(catalog, /id: "qwen3\.8-27b"/);
  assert.match(catalog, /id: "qwen3\.6-35b-a3b"/);
  assert.match(catalog, /id: "xai-grok-4\.6"/);
  assert.match(catalog, /id: "openai-gpt-5\.6-sol"/);
  assert.match(catalog, /id: "openai-gpt-5\.6-terra"/);
  assert.match(catalog, /id: "openai-gpt-5\.6-luna"/);
  assert.match(catalog, /id: "anthropic-claude-fable-5"/);
  assert.match(catalog, /id: "anthropic-claude-opus-5"/);
  assert.match(catalog, /id: "anthropic-claude-sonnet-5"/);
  assert.match(catalog, /id: "x-tower-5060ti-16-2x"/);
  assert.match(catalog, /id: "x-tower-pro5000-48-1x"/);
  assert.match(engine, /state: "pending", reason: "PENDING_CAPEX"/);
  assert.match(engine, /monthlyModelCalls/);
  assert.match(engine, /kvGiBPerSequence/);
  assert.match(engine, /hybridLocalShare/);
  assert.match(engine, /useLongContextRate/);
  assert.match(page, /benchmarkWarning/);
  assert.match(page, /cloud-rate-grid/);
  assert.match(page, /clampConfiguredContext/);
  assert.match(page, /scenarioPresets/);
  assert.match(page, /const contextOptions = \[16384, 32768, 65536, 131072, 262144, 524288, 1048576\]/);
  assert.match(page, /comparisonSummary: "Decision summary"/);
  assert.match(page, /comparisonSummary: "决策汇总"/);
  assert.match(page, /tcoComparison: "Cloud \/ Local \/ Hybrid comparison"/);
  assert.match(page, /tcoComparison: "Cloud \/ Local \/ Hybrid 对比"/);
  assert.match(page, /plannedSystems: "Planned systems"/);
  assert.match(page, /plannedSystems: "计划部署系统数"/);
  assert.match(page, /requiredSystems: "Required systems"/);
  assert.match(page, /requiredSystems: "最低所需系统"/);
  assert.match(page, /hardwareEconomics: "Local fleet & economics"/);
  assert.match(page, /hardwareEconomics: "本地集群与经济假设"/);
  assert.match(page, /humanFactor: "Human factor"/);
  assert.match(page, /humanFactor: "人力因素"/);
  assert.match(page, /<table className="tco-table">/);
  assert.match(page, /<th scope="col">/);
  assert.match(page, /<th scope="row">/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);

  await assert.rejects(access(new URL("../app/_sites-preview/SkeletonPreview.tsx", import.meta.url)));
  await assert.rejects(access(new URL("../app/_sites-preview/preview.css", import.meta.url)));
});

test("serves the separate catalog maintenance workspace", async () => {
  const response = await render("/maintenance");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /Catalog maintenance/i);
  assert.match(html, /Validate/i);
  const templateUrl = new URL("../public/data-templates/catalog-import-template.json", import.meta.url);
  await access(templateUrl);
  const template = JSON.parse(await readFile(templateUrl, "utf8"));
  for (const key of ["models", "gpus", "products", "benchmarks", "cloudPricing", "sources", "scenarioPresets"]) {
    assert.ok(Array.isArray(template[key]), `${key} must be an array`);
  }
});
