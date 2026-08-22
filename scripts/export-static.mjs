import { copyFile, readFile, writeFile } from "node:fs/promises";

const workerUrl = new URL("../dist/server/index.js", import.meta.url);
workerUrl.searchParams.set("static-export", `${Date.now()}`);
const { default: worker } = await import(workerUrl.href);

const response = await worker.fetch(
  new Request("https://power.sectools.tw/", {
    headers: { accept: "text/html" },
  }),
  { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
  { waitUntil() {}, passThroughOnException() {} },
);

if (!response.ok) {
  throw new Error(`Static render returned HTTP ${response.status}`);
}

const html = (await response.text())
  .replaceAll('="/assets/', '="./assets/')
  .replaceAll("='\/assets/", "='./assets/");

await writeFile("dist/client/index.html", html, "utf8");
await copyFile("dist/client/index.html", "dist/client/404.html");
await writeFile(
  "dist/client/robots.txt",
  "User-agent: *\nAllow: /\nSitemap: https://power.sectools.tw/sitemap.xml\n",
  "utf8",
);
await writeFile(
  "dist/client/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://power.sectools.tw/</loc><changefreq>hourly</changefreq><priority>1.0</priority></url></urlset>\n',
  "utf8",
);

const output = await readFile("dist/client/index.html", "utf8");
console.log(`Exported GitHub Pages entry (${output.length.toLocaleString()} bytes)`);
