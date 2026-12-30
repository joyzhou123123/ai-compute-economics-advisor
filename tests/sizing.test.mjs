import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const html = await readFile(new URL("../public/ai-sizing-tool.html", import.meta.url), "utf8");
const snapshot = JSON.parse(await readFile(new URL("../public/sizing-data.json", import.meta.url), "utf8"));
const devices = JSON.parse(html.split("devices=")[1].split(", profiles=")[0]);

test("sizing preserves GPU variants without status suffixes", () => {
  assert.equal(devices.length, 37);
  assert.equal(new Set(devices.map(d => d.model + "/" + d.card)).size, 37);
  const tower = devices.filter(d => d.model === "ThinkCentre X Tower");
  assert.equal(tower.length, 8);
  assert.ok(tower.some(d => d.card === "RTX 5090 32GB"));
  assert.ok(tower.some(d => d.card === "双 RTX PRO 5000 72GB" && d.mem === 144));
  for (const d of devices) {
    assert.equal("owner" in d || "note" in d || "change" in d, false);
    assert.doesNotMatch(d.card, / · /);
  }
});

test("sizing includes the system requirements and public prices only", () => {
  assert.match(html, /concurrencyOptions=Array\.from\(\{length:128\},\(_,i\)=>i\+1\)/);
  const baseline = html.split("function baseline(){")[1].split("</div>")[0];
  for (const v of ["Intel U5/CU5", "AMD Ryzen AI Max 300 Series", "AI Fusion 2.0", "32 GB"]) assert.ok(baseline.includes(v));
  assert.ok(snapshot.fx.value > 0);
  assert.deepEqual(snapshot.events, []);
  assert.deepEqual(Object.keys(snapshot.sources).sort(),
    ["ali", "deepseek", "glm", "google", "hy", "ltx", "minimax", "or", "tinker"]);
});

test("family grouping keeps configuration IDs stable and UI indices aligned", () => {
  assert.deepEqual(devices.map(d => d.catalogId), [
    1, 2, 3, 4, 5, 6, 7, 8,
    13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28,
    9, 10, 36, 11, 12, 34, 35, 29, 33, 31, 30, 32, 37
  ]);
  devices.forEach((d, index) => assert.equal(d.j, index));
  assert.match(html, /id:d\.catalogId/);
  assert.deepEqual([...new Set(devices.map(d => d.model))], [
    "ThinkCentre X Tower", "ThinkCentre X Tower Gen 2", "ThinkCentre X Ultra",
    "ThinkCentre neo50t Gen7", "TSK-G4", "TSK-G5", "M90a Pro Gen7 (AIO)",
    "M90q Gen7", "M90s Gen7", "M90t Gen7", "Yoga Mini Ultra", "YangTian T490INS"
  ]);
});

test("catalog keeps approved system names and GPU pairings", () => {
  const cards = model => devices.filter(d => d.model === model).map(d => d.card);
  assert.equal(new Set(devices.map(d => d.model)).size, 12);
  for (const model of ["TSK-G4", "TSK-G5"]) {
    assert.deepEqual(cards(model), ["RTX 5060 Ti 16GB", "Radeon RX 9060 XT 16GB"]);
  }
  assert.deepEqual(cards("ThinkCentre X Tower Gen 2"), [
    ...cards("ThinkCentre X Tower"),
    ...["Radeon AI PRO R9700 32GB", "Intel CRI LX 96GB", "Intel CRI HX 128GB", "行云 PB100 224GB"]
      .flatMap(name => [name, "双 " + name]),
  ]);
  assert.deepEqual(cards("ThinkCentre X Ultra"), [
    "总计 192GB，可分配 160GB 给 GPU",
    "总计 128GB，可分配 96GB 给 GPU",
  ]);
  assert.deepEqual(cards("Yoga Mini Ultra"), ["总计 128GB，可分配 96GB 给 GPU"]);
  assert.doesNotMatch(html, /Desktop [AB]|Reference workstation|容量示例|statusSuffix/);
});

test("catalog exports filtered records and keeps concurrency separate from minimum hardware", () => {
  assert.match(html, /filteredDevices\(catalogFilter\)\.map\(exportRow\)/);
  assert.match(html, /id="exportFormat"/);
  assert.match(html, /id="exportCatalog"/);
  const baseline = html.split("function baseline(){")[1].split("</div>")[0];
  assert.doesNotMatch(baseline, /并发|Concurrent|concurrencyOptions/);
  assert.match(html, /<details><summary>.*Cost formulas/);
});

test("release identifies the package version and ships only the published pricing sources", async () => {
  const pkg = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(html.includes(`<small class="version">v${pkg.version}</small>`));
  const embedded = JSON.parse(html.split("let db=")[1].split("\n")[0]);
  assert.deepEqual(Object.keys(embedded.sources).sort(), Object.keys(snapshot.sources).sort());
  assert.deepEqual(embedded.events, []);
  assert.doesNotMatch(html, /lenovomm\.com|cloud-aigc-test|18339|\/Users\//i);
});

test("both sizing directions support quotes and keep minimum specs out of details", () => {
  const script = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>"));
  assert.doesNotThrow(() => new Function(script));
  const detailViews = script.split("function proof(i,j=s.device){").slice(1);
  assert.equal(detailViews.length, 2);
  for (const view of detailViews) {
    const body = view.split("\n}")[0];
    assert.ok(body.includes("breakdown(i)"));
    assert.ok(body.includes("economy(i,d)"));
    assert.ok(!body.includes("baseline()"));
  }
  assert.equal(script.split('for="hq${k}"').length - 1, 2);
  assert.match(script, /function quoteTable\(\)/);
  assert.match(script, /function printCompare\(\)/);
  assert.match(script, /function quickQuote\(el,k\)/);
});

// Exercise the actual bilingual calculator without mounting the DOM or syncing online.
function calculator(lang, extra = "") {
  const source = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("\nmount();sync()"));
  const document = { querySelector: () => ({}), addEventListener() {} };
  return new Function("document", "location", source + `
    const api = en ? mountEN() : mountCN();
    const { options, video, memory, match, price, evaluateQuote, all } = api;
    return { ...api, c, s, quoted, customerRates, scenarios37, plan37, setup38, contextSteps,
      books, activeVendor, fastRow, fastRows, speed42, compareCosts, goal45, demand45,
      rankTargets(ids, j = null) {
        rev = false;
        dashPin = j;
        return rankedTargets(ids);
      },
      invoice(value) {
        fast = false;
        actualBill = {value, unit: "CNY"};
      }
    };
  `)(document, { protocol: "file:", search: "?lang=" + lang + extra });
}

for (const lang of ["zh", "en"]) {
  test(lang + " full sizing ranks profiled models by minimum VRAM or largest fit on a pinned system", () => {
    const { rankTargets, all, s, match } = calculator(lang);
    const ultra = devices.find(d => d.model === "ThinkCentre X Ultra" && d.mem === 160);
    assert.deepEqual(rankTargets(all).slice(0, 3), [15, 6, 5]);
    assert.deepEqual(rankTargets(all, ultra.j).slice(0, 3), [7, 11, 23]);
    assert.equal(new Set(rankTargets(all, ultra.j)).size, 24);
    s.ctx = 256;
    assert.equal(new Set(rankTargets(all, s.device)).size, 24);
    const ranked = rankTargets(all, s.device);
    const fits = all.filter(i => !match(i, devices[s.device]).reason);
    assert.ok(fits.length > 0 && fits.length < all.length);
    assert.deepEqual(new Set(ranked.slice(0, fits.length)), new Set(fits));
  });

  test(lang + " no unverified historical or ambiguous rate is charged by default", () => {
    const { price, customerRates } = calculator(lang);
    assert.equal(price(22).cloud, undefined);
    assert.ok(price(22).reason);
    customerRates.set(22, { custom: true, p: [1, 2], currency: "CNY" });
    assert.equal(price(22).r.custom, true);
    assert.ok(price(22).cloud > 0);
    assert.ok(price(12).reason);
  });

  test(lang + " each 8-hour workload scales to 30 days once and leaves overrides intact", () => {
    const { scenarios37, plan37, s } = calculator(lang);
    assert.equal(scenarios37.length, 27);
    for (const scenario of scenarios37) {
      const plan = (scale, actual = null) => plan37(devices[s.device], scenario, { scale, actual });
      const daily = scenario.period === "day" ? scenario.base : 3 * scenario.base;
      assert.equal(plan(1).calls, 30 * daily);
      assert.equal(plan(3).calls, plan(1).calls * 3);
      assert.equal(plan(3, 200).calls, 200);
      assert.equal(plan(0).valid, false);
    }
  });

  test(lang + " quick model selection checks model window and available GPU memory", () => {
    const { fastRows, fastRow, contextSteps, s, scenarios37, setup38, plan37 } = calculator(lang);
    assert.deepEqual(contextSteps, [128, 256, 512, 1024]);
    assert.equal(new Set(fastRows().map(row => row.i)).size, 24);
    const scenario = scenarios37.find(x => x.key === "code1024wp90");
    setup38(plan37(devices[s.device], scenario));
    const rows = fastRows();
    assert.deepEqual(rows.filter(row => row.fit).map(row => row.i), [23]);
    assert.equal(fastRow(23).m.need, 45);
    assert.equal(fastRow(23).ctx, 1024);
    assert.equal(fastRow(5).fit, false);
    assert.equal(fastRow(24).fit, false);
    assert.ok(fastRow(24).q.cloud > 0);
  });

  test(lang + " cloud overflow, duration, and actual monthly bill follow local throughput", () => {
    const { c, s, setup38, plan37, scenarios37, quoted, fastRow, compareCosts, price, invoice, speed42 } = calculator(lang);
    const d = devices[s.device];
    setup38(plan37(d, scenarios37.find(x => x.key === "code1024wp90")));
    assert.equal(fastRow(23).e.delta, undefined);
    const fx = lang === "en" ? c.fx : 1;
    quoted[d.j] = [36000, 100].map(value => ({value, unit: "CNY"}));
    const before = fastRow(23).e;
    assert.equal(before.local, 15227);
    assert.ok(before.back > c.months);
    assert.ok(Math.abs(before.total - before.cloud + before.saved * c.months - before.cost) < 1e-6);
    invoice(2500);
    const calc = () => compareCosts(d.j, c, price(23), false, 23, 1024);
    assert.ok(Math.abs(calc().avoided * fx - 2500 * 15227 / 97290) < 1e-6);
    speed42.set(before.meter.id, 120);
    assert.equal(calc().local, 77832);
    assert.ok(Math.abs(calc().overflow * fx - 500) < 1e-6);
    assert.ok(Math.abs(calc().back - 36000 / 1900) < 1e-6);
    speed42.set(before.meter.id, 0);
    assert.equal(calc().back, Infinity);
  });

  test(lang + " provider selection overrides one model and restores prior pricing", () => {
    const { price, c, books, activeVendor, customerRates } = calculator(lang);
    const scale = lang === "en" ? c.fx : 1;
    Object.assign(c, { calls: 7560, input: 67892, output: 528, hits: 85.7 });
    customerRates.set(5, { custom: true, currency: "CNY", p: [1.8, 10.8, null] });
    assert.ok(Math.abs(price(5).cloud * scale - 966.98448) < 1e-6);
    const other = price(6).cloud;
    const base = { custom: true, currency: "CNY", p: [1, 4, null] };
    customerRates.set(5, base);
    const manual = price(5).cloud;
    books.set(5, [{ ...base, id: 1, vendor: "A", p: [1, 4, 0] },
      { ...base, id: 2, vendor: "B", p: [2, 8, 0] }]);
    activeVendor.set(5, 1);
    const a = price(5).cloud;
    assert.ok(Math.abs(a * scale - 7560 * (67892 * 0.3 + 528 * 4) / 1e6) < 1e-6);
    activeVendor.set(5, 2);
    assert.equal(price(5).cloud, a * 2);
    assert.equal(price(6).cloud, other);
    activeVendor.delete(5);
    assert.equal(price(5).cloud, manual);
  });

  test(lang + " customer rates respect currency, missing cache price and local thresholds", () => {
    const { price, fastRow, c, s, quoted, customerRates, speed42, goal45, demand45 } = calculator(lang);
    const prior = price(5).cloud;
    const rate = lang === "en" ? c.fx : 1;
    customerRates.set(7, { custom: true, p: [2, 10, null], currency: "CNY" });
    quoted[s.device] = [20000, 130].map(value => ({ value, unit: "CNY" }));
    assert.equal(price(5).cloud, prior);
    assert.ok(Math.abs(price(7).cloud * rate - 3500) < 1e-7);
    const pending = fastRow(7).e;
    assert.equal(pending.delta, undefined);
    assert.equal(pending.known, false);
    speed42.set(pending.meter.id, 200);
    const e = fastRow(7).e;
    assert.ok(Math.abs(e.delta * rate - 76120) < 0.04);
    assert.equal(Math.ceil(e.back * 10) / 10, 7.5);
    assert.ok(goal45(e.threshold) >= e.minLocal);
    assert.ok(goal45(e.threshold - 1) < e.minLocal);
    assert.equal(demand45(e.minLocal), e.threshold);
    customerRates.get(7).p[2] = 0;
    assert.ok(Math.abs(price(7).cloud * rate - 2100) < 1e-7);
  });
}
