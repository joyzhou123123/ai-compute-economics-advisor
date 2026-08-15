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
  assert.match(html, /Sources/);
  assert.doesNotMatch(html, /codex-preview|SkeletonPreview|Your site is taking shape/);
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
  assert.match(page, /reason-details/);
  assert.match(page, /sensitivity-details/);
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
