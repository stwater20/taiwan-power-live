import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { origin, lessons, lessonPath, siteName } from "../app/lessons.mjs";

const read = path => readFile(new URL("../dist/client" + path, import.meta.url), "utf8");
function graph(html) {
  const match = html.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/);
  assert.ok(match, "Missing JSON-LD");
  return JSON.parse(match[1])["@graph"];
}

test("繁中首頁與電力教室各用獨立網址，且可從靜態首頁和網站地圖找到", async () => {
  const home = await read("/index.html");
  const sitemap = await read("/sitemap.xml");
  const titles = new Set();
  const routes = ["/", ...lessons.map(l => lessonPath(l.slug))];
  assert.equal(graph(home).find(item => item["@type"] === "WebSite").name, siteName);
  assert.ok((await read("/robots.txt")).includes("Sitemap: " + origin + "/sitemap.xml"));
  assert.equal(sitemap.match(/<loc>/g).length, routes.length);
  for (const route of routes) {
    const html = await read(route + "index.html");
    const url = origin + route;
    assert.match(html, /<html lang="zh-Hant-TW"/);
    assert.match(html, /<meta property="og:locale" content="zh_TW"/);
    assert.ok(html.includes('<link rel="canonical" href="' + url + '"'), route);
    assert.ok(sitemap.includes("<loc>" + url + "</loc>"), route);
    const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
    assert.ok(title && !titles.has(title), route);
    titles.add(title);
    if (route === "/") continue;
    assert.ok(home.includes('href="' + route + '"'), route);
    const data = graph(html);
    const article = data.find(item => item["@type"] === "Article");
    assert.equal(article.url, url);
    assert.ok(title.includes(article.headline));
    assert.ok(data.some(item => item["@type"] === "BreadcrumbList"));
    assert.match(html, /<h2>參考資料<\/h2>/);
  }
  assert.match(await read("/404.html"), /name="robots" content="noindex"/);
});

test("首頁附可控制的風場插畫，家電試算在首次載入就可閱讀", async () => {
  const home = await read("/index.html");
  assert.ok(home.includes("coast-backdrop.webp"));
  assert.equal(home.match(/class="rotor"/g).length, 3);
  assert.match(home, /aria-label="暫停風場動畫"/);
  const article = await read(lessonPath("electricity") + "index.html");
  assert.match(article, /家電耗電試算/);
  assert.match(article, /30 天約/);
});
