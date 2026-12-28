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
  assert.match(html, /concurrencyOptions=\[1,2,3,4\]/);
  const baseline = html.split("function baseline(){")[1].split("</div>")[0];
  for (const v of ["Intel U5/CU5", "AMD Ryzen AI Max 300 Series", "AI Fusion 2.0", "32 GB"]) assert.ok(baseline.includes(v));
  assert.ok(snapshot.fx.value > 0);
  assert.deepEqual(snapshot.events, []);
  assert.deepEqual(Object.keys(snapshot.sources).sort(),
    ["ali", "d14", "d70", "fal", "ltx", "or", "orn", "q14", "q32"]);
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
  const script = html.split("<script>")[1].split("</script>")[0];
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
  assert.match(script, /function tryQuotes\(redraw=true\)/);
});

// Exercise the actual bilingual calculator without mounting the DOM or syncing online.
function calculator(lang, extra = "") {
  const source = html.split("<script>")[1].split("\nmount();sync()")[0];
  const document = { querySelector: () => ({}), addEventListener() {} };
  return new Function("document", "location", source + `
    const api = en ? mountEN() : mountCN();
    const { options, video, memory, match, price, evaluateQuote, all } = api;
    return { ...api, c, s, quoted, customerRates, roleDefaults, monthlyCalls, scenarios,
      books, activeVendor, fastRow, fastRows, frequency, levelSource,
      rankTargets(ids, j = null) {
        rev = false;
        dashPin = j;
        return rankedTargets(ids);
      },
      allowHistorical(i) {
        const row = options(i).find(x => x.referenceOnly);
        confirmedRates.set(i, rateKey(row));
      }
    };
  `)(document, { protocol: "file:", search: "?lang=" + lang + extra });
}

for (const lang of ["zh", "en"]) {
  test(lang + " full sizing ranks profiled models by minimum VRAM or largest fit on a pinned system", () => {
    const { rankTargets, all, s } = calculator(lang);
    const ultra = devices.find(d => d.model === "ThinkCentre X Ultra" && d.mem === 160);
    assert.deepEqual(rankTargets(all).slice(0, 3), [15, 5, 22]);
    assert.deepEqual(rankTargets(all, ultra.j).slice(0, 3), [5, 22, 15]);
    assert.equal(new Set(rankTargets(all, ultra.j)).size, 22);
    s.ctx = 256;
    assert.equal(rankTargets(all, s.device)[0], 5);
  });

  test(lang + " historical Ornith prices only apply after opt-in", () => {
    const { price, allowHistorical, customerRates } = calculator(lang);
    assert.equal(price(22).cloud, null);
    assert.equal(price(22).r.referenceOnly, true);
    assert.equal(new URL(price(22).r.url).hostname, "models.dev");
    allowHistorical(22);
    assert.ok(price(22).cloud > 0);
    customerRates.set(22, { custom: true, p: [1, 2], currency: "CNY" });
    assert.equal(price(22).r.custom, true);
  });

  test(lang + " daily estimates start with one person and scale by team size", () => {
    const { roleDefaults, monthlyCalls, scenarios, frequency, levelSource } = calculator(lang);
    for (let k = 0; k < 8; k++) {
      const w = roleDefaults(k);
      assert.equal(w.people, 1);
      assert.equal(monthlyCalls({ ...w, people: 3 }), monthlyCalls(w) * 3);
    }
    assert.equal(monthlyCalls(roleDefaults(1)), 300);
    assert.match(scenarios()[6][0], lang === "zh" ? /重度使用/ : /Heavy usage/);
    assert.doesNotMatch(scenarios()[6][0], /P75/);
    assert.match(scenarios()[6][4], /P75/);
    const coding = roleDefaults(5);
    assert.deepEqual([0, 1, 2].map(level =>
      monthlyCalls({ ...coding, units: frequency(5, level) })), [1630, 3260, 7560]);
    assert.match(levelSource(5, 0), /假设|Assumed/);
    assert.match(levelSource(5, 2), /P75/);
    assert.equal(monthlyCalls(roleDefaults(6)), 7560);
    assert.equal(monthlyCalls({ ...roleDefaults(6), days: 30 }), 11340);
    assert.equal(monthlyCalls({ ...roleDefaults(5), days: 30 }), 4890);
  });

  test(lang + " quick sizing ranks all models independently of price and selected models", () => {
    const { memory, fastRows, fastRow, s, ready } = calculator(lang);
    assert.deepEqual([s.fusion, s.util, s.ctx, s.bits, s.con], [1, 95, 128, 4, 1]);
    assert.deepEqual(ready, [5, 15, 22]);
    const rows = fastRows();
    assert.equal(new Set(rows.map(r => r.i)).size, 22);
    assert.deepEqual(rows.filter(r => r.fit).map(r => r.i), [7, 11, 5, 22, 2, 6, 15, 10]);
    assert.deepEqual(rows.slice(0, 3).map(r => r.m.need), [71, 62, 25]);
    assert.equal(rows[0].inferred, true);
    assert.equal(rows[2].inferred, false);
    assert.ok(memory(7).reason);
    assert.equal(memory(5).need, 25);
    for (const i of [1, 3, 4, 8, 9, 12, 13, 14, 18, 19, 20]) {
      assert.equal(fastRow(i).valid, false);
      assert.ok(fastRow(i).e.block);
    }
    s.ctx = 256;
    assert.equal(fastRow(5).m.need, 37);
    for (const i of [2, 10, 11]) assert.equal(fastRow(i).valid, false);
    Object.assign(s, { ctx: 128, bits: 8 });
    assert.equal(fastRows()[0].i, 5);
    Object.assign(s, { bits: 4, con: 4 });
    assert.equal(fastRow(7).fit, false);
    assert.equal(fastRows()[0].i, 5);
  });

  test(lang + " shared sample includes remaining cloud fees and shows payback beyond the term", () => {
    assert.equal(calculator(lang).fastRow(7).e.delta, undefined);
    const { fastRow, c, pay } = calculator(lang, "&sample=1");
    const rate = lang === "en" ? 6.67 : 1;
    const near = (value, cny) => assert.ok(Math.abs(value * rate - cny) < 1e-6);
    assert.equal(c.calls, 11340);
    const { q, e } = fastRow(7);
    near(q.cloud, 632.082528);
    near(e.cloud, 22754.971008);
    near(e.remaining, 4550.9942016);
    near(e.total, 59230.9942016);
    assert.equal(e.delta, lang === "en" ? -5468.67 : -36476.02);
    assert.match(pay(e), /133[.]1/);
    assert.equal(e.threshold, 34063);
    c.local = 100;
    const local = fastRow(7).e;
    assert.equal(local.remaining, 0);
    near(local.total, 54680);
    assert.match(pay(local), /99[.]6/);
    assert.equal(local.threshold, 27250);
    c.local = 0;
    const cloud = fastRow(7).e;
    assert.equal(cloud.back, Infinity);
    assert.equal(cloud.remaining, cloud.cloud);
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
    assert.ok(Math.abs(a * scale - 7560 * (67892 * 0.143 + 528 * 4) / 1e6) < 1e-6);
    activeVendor.set(5, 2);
    assert.equal(price(5).cloud, a * 2);
    assert.equal(price(6).cloud, other);
    activeVendor.delete(5);
    assert.equal(price(5).cloud, manual);
  });

  test(lang + " customer rates follow the model, currency, cache and break-even formulas", () => {
    const { price, fastRow, economy, c, s, quoted, customerRates } = calculator(lang);
    const prior = price(5).cloud;
    const rate = lang === "en" ? c.fx : 1;
    customerRates.set(7, { custom: true, p: [2, 10, null], currency: "CNY" });
    quoted[s.device] = [20000, 130].map(value => ({ value, unit: "CNY" }));
    assert.equal(price(5).cloud, prior);
    assert.ok(Math.abs(price(7).cloud * rate - 3500) < 1e-7);
    assert.ok(economy(7).block);
    const e = fastRow(7).e;
    assert.ok(Math.abs(e.delta * rate - 76120) < 0.04);
    assert.equal(Math.ceil(e.back * 10) / 10, 7.5);
    c.hits = 100;
    assert.ok(Math.abs(price(7).cloud * rate - 3500) < 1e-7);
    customerRates.get(7).p[2] = 0;
    assert.ok(Math.abs(price(7).cloud * rate - 1500) < 1e-7);
  });
}
