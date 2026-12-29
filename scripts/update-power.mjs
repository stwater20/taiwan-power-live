import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { numeric, publishTime, powerMix, regionalData, reserveSeries, observations, canReuseSnapshot } from "./power-data.mjs";

const base = "https://service.taipower.com.tw/data/opendata/apply/file/";
const sources = ["d006020/001.json", "d006019/001.csv", "d006001/001.json", "d006002/001.csv", "d006007/001.csv"]
  .map(path => base + path);
const output = resolve("public/data/power.json");

async function fetchFeed(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(18000),
        headers: { "user-agent": "taiwan-power-live/2.0 (+https://power.sectools.tw)" },
      });
      if (!response.ok) throw new Error(url + " HTTP " + response.status);
      const text = (await response.text()).replace(/^\uFEFF/, "");
      if (!text.trim() || text.trimStart().startsWith("<")) throw new Error("Empty Taipower feed: " + url);
      return url.endsWith(".json") ? JSON.parse(text) : text;
    } catch (error) {
      if (attempt >= 3) throw error;
      await new Promise(resolve => setTimeout(resolve, attempt * 2000));
    }
  }
}

const snapshots = await Promise.all([output, ".power-cache/power.json"].map(async path => {
  try {
    const saved = JSON.parse(await readFile(path, "utf8"));
    return saved.schema === 2 ? saved : null;
  } catch { return null; }
}));
const previous = snapshots.filter(Boolean).sort((a,b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))[0];

let feeds;
try {
  feeds = await Promise.all(sources.map(fetchFeed));
} catch (error) {
  if (!canReuseSnapshot(previous, process.env.GITHUB_EVENT_NAME, error)) throw error;
  console.warn("::warning::台電連線逾時，本次改版沿用最近資料，台電發布時間 " + previous.publishedAt);
  await writeFile(output, JSON.stringify(previous, null, 2) + "\n");
}

if (feeds) await saveObservations(feeds);

async function saveObservations([system, areas, units, actual, outlook]) {
  const current = system.records.find(row => "curr_load" in row);
  const forecast = system.records.find(row => "fore_maxi_sply_capacity" in row);
  const yesterday = system.records.find(row => "yday_date" in row);
  const publishedAt = publishTime(forecast.publish_time);
  const currentLoad = numeric(current.curr_load);
  const currentUtilization = numeric(current.curr_util_rate);

  const regions = regionalData(areas);
  const generationUpdatedAt = units.DateTime + "+08:00";
  if (!Number.isFinite(Date.parse(generationUpdatedAt))) throw new Error("缺少機組資料時間");

  const normalized = {
    schema: 2,
    source: "台灣電力公司今日系統供需狀況",
    sources,
    fetchedAt: new Date().toISOString(),
    publishedAt,
    currentLoad,
    currentUtilization,
    forecastMaxSupply: numeric(forecast.fore_maxi_sply_capacity),
    forecastPeakLoad: numeric(forecast.fore_peak_dema_load),
    forecastReserveCapacity: numeric(forecast.fore_peak_resv_capacity),
    forecastReserveRate: numeric(forecast.fore_peak_resv_rate),
    forecastIndicator: forecast.fore_peak_resv_indicator,
    peakHours: forecast.fore_peak_hour_range.replace("-", "–"),
    yesterday: {
      peakLoad: numeric(yesterday.yday_peak_dema_load),
      reserveCapacity: numeric(yesterday.yday_peak_resv_capacity),
      reserveRate: numeric(yesterday.yday_peak_resv_rate),
    },
    regions,
    generationUpdatedAt,
    ...powerMix(units.aaData),
    ...reserveSeries(previous, actual, outlook, publishedAt.slice(0,10)),
    history: observations(previous, publishedAt, currentLoad, currentUtilization),
  };

  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(normalized, null, 2) + "\n");
  console.log(publishedAt, currentLoad, "萬瓩，預估備轉容量率", normalized.forecastReserveRate + "%");
}
