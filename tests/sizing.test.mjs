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
  for (const v of ["U5", "CU5", "64 GB", "32 GB"]) assert.ok(html.includes(v));
  assert.ok(snapshot.fx.value > 0);
  assert.deepEqual(snapshot.events, []);
  assert.deepEqual(Object.keys(snapshot.sources).sort(),
    ["ali", "d14", "d70", "fal", "ltx", "or", "orn", "q14", "q32"]);
});
