import { mkdir, readFile, writeFile } from "node:fs/promises";
import { origin, lessons, lessonPath } from "../app/lessons.mjs";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("static-export", String(Date.now()));
const { default: worker } = await import(workerUrl.href);
const data = JSON.parse(await readFile("public/data/power.json", "utf8"));
const routes = ["/", ...lessons.map(item => lessonPath(item.slug))];

for (const path of routes) {
  const request = new Request(origin + (path.slice(0,-1) || "/"), { headers: { accept: "text/html" } });
  const response = await worker.fetch(request,
    { ASSETS: { fetch: async () => new Response("Not found", {status:404}) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
  if (!response.ok) throw new Error("Render failed " + path + " HTTP " + response.status);
  const directory = "dist/client" + path;
  const markup = await response.text();
  if (!markup.includes('rel="canonical" href="' + origin + path + '"'))
    throw new Error("Missing or incorrect canonical URL for " + path);
  await mkdir(directory, {recursive:true});
  const html = path === "/" ? markup.replaceAll("/assets/", "./assets/") : markup;
  await writeFile(directory + "index.html", html, "utf8");
  console.log("Exported " + path + " (" + html.length + " chars)");
}

await writeFile("dist/client/404.html", '<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>找不到頁面｜台灣電力觀測站</title></head><body style="padding:8%;font:18px system-ui;color:#102f45"><h1>找不到這個頁面</h1><a href="/">返回台灣電力觀測站</a></body></html>');
await writeFile("dist/client/robots.txt", "User-agent: *\nAllow: /\nSitemap: " + origin + "/sitemap.xml\n");
const entries = routes.map(path => {
  const when = path === lessonPath("electricity") ? "" :
    path === lessonPath("regions") ? data.regions[0].time :
    [lessonPath("storage"), lessonPath("renewables")].includes(path) ? data.generationUpdatedAt : data.publishedAt;
  return "<url><loc>" + origin + path + "</loc>" + (when ? "<lastmod>" + when + "</lastmod>" : "") + "</url>";
});
await writeFile("dist/client/sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries.join("\n") + "\n</urlset>\n");
