import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL("../public/" + path, import.meta.url), "utf8");
const html = await read("ai-sizing-tool.html");
const rules = await read("AI-Sizing-Tool-7x24-计算规则.md");
const source = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("\nmount();sync()"));

// Run the shipped functions up to the DOM mount, without network or persistent storage.
function estimate(lang, deviceId, quote) {
  const run = new Function("document", "location", "deviceId", "quote", source + `
    const {video, all, match, memory, price} = en ? mountEN() : mountCN()
    const d = devices.find(row => row.catalogId === deviceId)
    s.device = d.j
    const [scene, settings] = session37()
    setup38(plan37(d, scene, settings))
    if (quote) quoted[d.j] = [quote, 0].map(value => ({value, unit: "CNY"}))
    const q = price(23)
    const e = compareCosts(d.j, c, q, false, 23, 1024)
    return {d, q, e, calls:c.calls, fx:c.fx, count:names.length, systems:devices.length,
      share:localPct45, rules:exportRules39()}
  `);
  return run(
    { querySelector: () => ({}), addEventListener() {} },
    { protocol: "file:", pathname: "/ai-sizing-tool.html", search: "?lang=" + lang },
    deviceId, quote,
  );
}

test("7x24 hosted and offline pricing and rules agree", async () => {
  const snapshot = JSON.parse(await read("sizing-data.json"));
  assert.deepEqual(snapshot, JSON.parse(source.split("let db=")[1].split("\n")[0]));
  assert.deepEqual(snapshot.events, []);
  const { count, systems, rules: download } = estimate("zh", 10);
  assert.equal(count, 24);
  assert.equal(systems, 37);
  assert.equal(download, rules);
});

for (const lang of ["zh", "en"]) {
  test(lang + " P90 caps the local share by machine throughput and retains cloud costs", () => {
    const uma = estimate(lang, 10);
    const dual = estimate(lang, 20);
    const fx = lang === "en" ? dual.fx : 1;
    const unit = (419584 * (0.3 * 0.4 + 0.7 * 0.02) + 432 * 2.4) / 1e6;
    assert.equal(uma.d.mem, 96);
    assert.equal(dual.d.mem, 144);
    for (const row of [uma, dual]) {
      assert.equal(row.calls, 1081 * 3 * 30);
      assert.equal(row.share, 80);
      assert.equal(row.q.hit, 0.7);
      assert.equal(row.e.goal, 77832);
      assert.equal(row.e.local, Math.min(row.e.meter.cap, row.e.goal));
      assert.ok(Math.abs(row.q.cloud * fx - unit * row.calls) < 1e-6);
      assert.ok(Math.abs(row.e.overflow * fx - unit * (row.calls - row.e.local)) < 1e-6);
      assert.equal(row.e.back, undefined);
    }
    assert.equal(uma.e.local, 15227);
    assert.equal(dual.e.local, 77832);
  });
}

test("payback changes with local completions even when demand, API and model are identical", () => {
  const small = estimate("zh", 10, 40000);
  const large = estimate("zh", 20, 100000);
  assert.equal(small.q.cloud, large.q.cloud);
  assert.ok(small.e.cost < large.e.cost);
  assert.ok(small.e.back > 36 && large.e.back < 36);
  for (const row of [small, large]) {
    const {e, q, calls} = row;
    const unit = q.cloud / calls;
    assert.equal(e.minLocal, Math.ceil(e.cost / (unit * 36)));
    assert.ok(Math.abs(e.saved - (q.cloud - e.overflow)) < 1e-8);
    assert.ok(Math.abs(e.back - e.cost / (unit * e.local)) < 1e-8);
    assert.ok(Math.abs(e.delta - (36 * e.local * unit - e.cost)) < 0.01);
  }
});
