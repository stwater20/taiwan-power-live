import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the finished power dashboard", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html[^>]*lang="zh-Hant-TW"/i);
  assert.match(html, /台灣電力即時/);
  assert.match(html, /台灣即時/);
  assert.match(html, /電力資訊/);
  assert.match(html, /備轉容量率/);
  assert.match(html, /台灣電力公司今日系統供需狀況/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/i);
});

test("ships a normalized Taipower snapshot", async () => {
  const raw = await readFile(new URL("../public/data/power.json", import.meta.url), "utf8");
  const data = JSON.parse(raw);

  assert.equal(data.source, "台灣電力公司今日系統供需狀況");
  assert.ok(data.currentLoad > 0);
  assert.ok(data.currentUtilization > 0 && data.currentUtilization <= 100);
  assert.ok(data.forecastReserveRate >= 0);
  assert.ok(Array.isArray(data.history));
});

test("exports a GitHub Pages entry document", async () => {
  const html = await readFile(new URL("../dist/client/index.html", import.meta.url), "utf8");
  assert.match(html, /台灣電力即時/);
  assert.match(html, /\.\/assets\//);
  assert.doesNotMatch(html, /import\("\/assets\//);
});
