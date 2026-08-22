import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const SOURCE_URL =
  "https://service.taipower.com.tw/data/opendata/apply/file/d006020/001.json";
const REGION_URL =
  "https://service.taipower.com.tw/data/opendata/apply/file/d006019/001.csv";
const GENERATION_URL =
  "https://service.taipower.com.tw/data/opendata/apply/file/d006001/001.json";
const OUTPUT = resolve("public/data/power.json");

function number(value) {
  const parsed = Number.parseFloat(String(value ?? ""));
  if (!Number.isFinite(parsed)) throw new Error(`Invalid numeric value: ${value}`);
  return parsed;
}

function taipeiDay(date) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

async function previousHistory() {
  try {
    const previous = JSON.parse(await readFile(OUTPUT, "utf8"));
    return Array.isArray(previous.history) ? previous.history : [];
  } catch {
    return [];
  }
}

async function fetchFeed(url, label) {
  let latestError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          accept: "application/json,text/csv;q=0.9,*/*;q=0.8",
          "user-agent": "taiwan-power-live/1.0 (+https://power.sectools.tw)",
        },
      });
      if (!response.ok) throw new Error(`${label} returned HTTP ${response.status}`);
      return response;
    } catch (error) {
      latestError = error;
      if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, attempt * 2000));
    }
  }
  throw latestError;
}

let response;
let regionResponse;
let generationResponse;
try {
  [response, regionResponse, generationResponse] = await Promise.all([
    fetchFeed(SOURCE_URL, "Taipower system feed"),
    fetchFeed(REGION_URL, "Taipower regional feed"),
    fetchFeed(GENERATION_URL, "Taipower generation feed"),
  ]);
} catch (error) {
  try {
    const bundled = JSON.parse(await readFile(OUTPUT, "utf8"));
    if (!bundled.currentLoad || !Array.isArray(bundled.generation)) throw new Error("Invalid bundled snapshot");
    console.warn(`Taipower is temporarily unreachable; deploying the latest bundled snapshot. ${error}`);
    process.exit(0);
  } catch {
    throw error;
  }
}

const payload = await response.json();
const regionCsv = (await regionResponse.text()).replace(/^\uFEFF/, "");
const generationPayload = JSON.parse(
  (await generationResponse.text()).replace(/^\uFEFF/, ""),
);
if (payload.success !== "true" || !Array.isArray(payload.records)) {
  throw new Error("Unexpected Taipower response format");
}
if (!Array.isArray(generationPayload.aaData)) {
  throw new Error("Unexpected Taipower generation response format");
}

const current = payload.records.find((item) => "curr_load" in item);
const forecast = payload.records.find((item) => "fore_maxi_sply_capacity" in item);
const yesterday = payload.records.find((item) => "yday_date" in item);

if (!current || !forecast || !yesterday) {
  throw new Error("Taipower response is missing required records");
}

const regions = regionCsv
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => {
    const [time, rawName, generation, consumption] = line.split(",");
    return {
      time,
      name: rawName.replace(/^\uFEFF/, ""),
      generation: number(generation),
      consumption: number(consumption),
      balance: Number((number(generation) - number(consumption)).toFixed(1)),
    };
  });

const categoryMeta = {
  gas: { label: "燃氣", color: "#2e6d89" },
  coal: { label: "燃煤", color: "#4a545b" },
  cogeneration: { label: "汽電共生", color: "#8a6f53" },
  oil: { label: "燃料油", color: "#b46f47" },
  solar: { label: "太陽能", color: "#e9a23b" },
  wind: { label: "風力", color: "#55a59a" },
  hydro: { label: "水力", color: "#4d8fc0" },
  storage: { label: "儲能出力", color: "#d8753f" },
  renewable: { label: "其他再生能源", color: "#6d9a5e" },
};

function categoryKey(type) {
  if (type === "燃氣" || type === "民營電廠-燃氣") return "gas";
  if (type === "燃煤" || type === "民營電廠-燃煤") return "coal";
  if (type === "汽電共生") return "cogeneration";
  if (type === "燃料油") return "oil";
  if (type === "太陽能") return "solar";
  if (type === "風力") return "wind";
  if (type === "水力") return "hydro";
  if (type === "儲能") return "storage";
  if (type === "其它再生能源") return "renewable";
  return null;
}

const generationTotals = Object.fromEntries(
  Object.keys(categoryMeta).map((key) => [key, { mw: 0, capacityMw: 0 }]),
);
let storageLoadMw = 0;

for (const row of generationPayload.aaData) {
  if (row["機組名稱"] === "小計") continue;
  const type = String(row["機組類型"] ?? "");
  const output = Number.parseFloat(String(row["淨發電量(MW)"] ?? ""));
  const capacity = Number.parseFloat(String(row["裝置容量(MW)"] ?? ""));

  if (type.includes("儲能負載")) {
    if (Number.isFinite(output)) storageLoadMw += Math.abs(output);
    continue;
  }

  const key = categoryKey(type);
  if (!key) continue;
  if (Number.isFinite(output) && output > 0) generationTotals[key].mw += output;
  if (Number.isFinite(capacity) && capacity > 0) {
    generationTotals[key].capacityMw += capacity;
  }
}

const totalGenerationMw = Object.values(generationTotals).reduce(
  (sum, item) => sum + item.mw,
  0,
);
const generation = Object.entries(categoryMeta)
  .map(([key, meta]) => ({
    key,
    ...meta,
    mw: Number(generationTotals[key].mw.toFixed(1)),
    capacityMw: Number(generationTotals[key].capacityMw.toFixed(1)),
    share: Number(
      ((generationTotals[key].mw / Math.max(totalGenerationMw, 1)) * 100).toFixed(1),
    ),
  }))
  .sort((a, b) => b.mw - a.mw);

const now = new Date();
const currentLoad = number(current.curr_load);
const currentUtilization = number(current.curr_util_rate);
const today = taipeiDay(now);
const history = (await previousHistory())
  .filter((point) => point?.time && taipeiDay(new Date(point.time)) === today)
  .slice(-143);

const last = history.at(-1);
if (!last || Math.abs(new Date(last.time).getTime() - now.getTime()) > 5 * 60 * 1000) {
  history.push({
    time: now.toISOString(),
    load: currentLoad,
    utilization: currentUtilization,
  });
}

const normalized = {
  source: "台灣電力公司今日系統供需狀況",
  sources: [SOURCE_URL, REGION_URL, GENERATION_URL],
  fetchedAt: now.toISOString(),
  publishTime: String(forecast.publish_time ?? ""),
  currentLoad,
  currentUtilization,
  estimatedCurrentCapacity: Number(
    (currentLoad / Math.max(currentUtilization / 100, 0.01)).toFixed(1),
  ),
  forecastMaxSupply: number(forecast.fore_maxi_sply_capacity),
  forecastPeakLoad: number(forecast.fore_peak_dema_load),
  forecastReserveCapacity: number(forecast.fore_peak_resv_capacity),
  forecastReserveRate: number(forecast.fore_peak_resv_rate),
  forecastIndicator: String(forecast.fore_peak_resv_indicator ?? ""),
  peakHours: String(forecast.fore_peak_hour_range ?? "").replace("-", "–"),
  yesterday: {
    date: String(yesterday.yday_date ?? ""),
    peakLoad: number(yesterday.yday_peak_dema_load),
    reserveCapacity: number(yesterday.yday_peak_resv_capacity),
    reserveRate: number(yesterday.yday_peak_resv_rate),
  },
  regions,
  generationUpdatedAt: generationPayload.DateTime,
  totalGenerationMw: Number(totalGenerationMw.toFixed(1)),
  generation,
  storage: {
    outputMw: Number(generationTotals.storage.mw.toFixed(1)),
    chargingMw: Number(storageLoadMw.toFixed(1)),
    installedPowerMw: Number(generationTotals.storage.capacityMw.toFixed(1)),
  },
  history,
};

await mkdir(dirname(OUTPUT), { recursive: true });
await writeFile(OUTPUT, `${JSON.stringify(normalized, null, 2)}\n`, "utf8");
console.log(
  `Updated ${OUTPUT}: ${currentLoad} 萬瓩, reserve ${normalized.forecastReserveRate}%`,
);
