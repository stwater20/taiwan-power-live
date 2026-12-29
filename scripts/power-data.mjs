export function numeric(value) {
  const n = parseFloat(value);
  if (!Number.isFinite(n)) throw new Error("非預期的台電數值：" + value);
  return n;
}

const round = n => Number(n.toFixed(1));
const optional = value => Number.parseFloat(value) || 0;

function day(raw) {
  if (!/^\d{8}$/.test(raw)) throw new Error("無效的資料日期：" + raw);
  return raw.slice(0,4) + "-" + raw.slice(4,6) + "-" + raw.slice(6);
}

export function publishTime(raw) {
  const matched = raw.match(/^(\d{3})\.(\d\d)\.(\d\d)\(.+?\)\s*(\d\d:\d\d)$/);
  if (!matched) throw new Error("無效的台電發布時間：" + raw);
  const [, y, m, d, t] = matched;
  const iso = (1911 + Number(y)) + "-" + m + "-" + d + "T" + t + ":00+08:00";
  if (!Number.isFinite(Date.parse(iso))) throw new Error("日期格式錯誤");
  return iso;
}

function rows(csv) {
  return csv.replaceAll("\uFEFF", "").trim().split(/\r?\n/).slice(1)
    .filter(line => line.trim()).map(line => line.split(",").map(s => s.trim()));
}

export function regionalData(csv) {
  const result = rows(csv).map(([raw, name, output, load]) => {
    const time = day(raw.slice(0,8)) + "T" + raw.slice(9,11) + ":" + raw.slice(11,13) + ":00+08:00";
    if (!Number.isFinite(Date.parse(time))) throw new Error("區域資料時間格式錯誤");
    const generation = numeric(output);
    const consumption = numeric(load);
    return { time, name, generation, consumption, balance: round(generation - consumption) };
  });
  if (result.length !== 4 || new Set(result.map(r => r.name)).size !== 4) throw new Error("區域資料不完整");
  return result;
}

const categories = {
  "燃氣": ["gas", "燃氣"], "燃煤": ["coal", "燃煤"], "汽電共生": ["cogeneration", "汽電共生"],
  "燃料油": ["oil", "燃料油"], "太陽能": ["solar", "太陽能"], "風力": ["wind", "風力"],
  "水力": ["hydro", "水力"], "儲能": ["storage", "儲能放電"], "核能": ["nuclear", "核能"],
  "其它再生能源": ["renewable", "其他再生能源"],
};

export function powerMix(units) {
  const groups = new Map();
  const types = ["電池", "抽蓄水力"].map(label => ({ label, outputMw: 0, chargingMw: 0, installedPowerMw: 0 }));
  for (const row of units) {
    const type = row["機組類型"].trim();
    const name = row["機組名稱"].trim();
    const net = row["淨發電量(MW)"];
    const capacity = row["裝置容量(MW)"];
    const subtotal = name.startsWith("小計");
    const device = types[name.includes("電池") ? 0 : 1];
    if (type.includes("儲能負載")) {
      if (!subtotal) device.chargingMw += Math.abs(optional(net));
      continue;
    }
    if (type === "儲能" && !subtotal) {
      device.installedPowerMw += optional(capacity);
      device.outputMw += Math.max(0, optional(net));
    }
    // Use the published subtotal once per generator type, before merging public/private plants.
    if (!groups.has(type)) groups.set(type, { mw: 0, capacityMw: 0 });
    const group = groups.get(type);
    if (subtotal) {
      group.total = { mw: numeric(net), capacityMw: numeric(capacity) };
    } else {
      group.mw += optional(net);
      group.capacityMw += optional(capacity);
    }
  }
  const totals = new Map();
  for (const [type, group] of groups) {
    const [key, label] = categories[type.replace(/^民營電廠-/, "")] ?? ["other", "其他發電"];
    const entry = totals.get(key) ?? { key, label, mw: 0, capacityMw: 0 };
    const source = group.total ?? group;
    entry.mw = round(entry.mw + Math.max(0, source.mw));
    entry.capacityMw = round(entry.capacityMw + source.capacityMw);
    totals.set(key, entry);
  }
  const totalGenerationMw = round([...totals.values()].reduce((sum, entry) => sum + entry.mw, 0));
  if (!totalGenerationMw) throw new Error("缺少機組發電量");
  const generation = [...totals.values()].map(g => ({ ...g, share: round(g.mw / totalGenerationMw * 100) }))
    .sort((a, b) => b.mw - a.mw);
  const devices = types.map(d => ({ label: d.label, chargingMw: round(d.chargingMw),
    outputMw: round(d.outputMw), installedPowerMw: round(d.installedPowerMw) }));
  const storage = {
    devices,
    outputMw: round(devices[0].outputMw + devices[1].outputMw),
    chargingMw: round(devices[0].chargingMw + devices[1].chargingMw),
    installedPowerMw: round(devices[0].installedPowerMw + devices[1].installedPowerMw),
  };
  return { totalGenerationMw, generation, storage };
}

export function reserveSeries(old, actualCsv, outlookCsv, today) {
  const actual = new Map(old?.daily?.map(d => [d.date, d]) ?? []);
  for (const [stamp, reserve, rate] of rows(actualCsv)) {
    const date = day(stamp);
    if (date < today) actual.set(date, { date, reserve: numeric(reserve), rate: numeric(rate) });
  }
  const daily = [...actual.values()].filter(d => d.date < today)
    .sort((a,b) => a.date.localeCompare(b.date)).slice(-30);
  const outlook = rows(outlookCsv).map(([stamp, capacity, peak, rate, reserve]) => ({
    date: day(stamp), capacity: numeric(capacity), peak: numeric(peak),
    rate: numeric(rate), reserve: numeric(reserve),
  })).filter(d => d.date > today).sort((a,b) => a.date.localeCompare(b.date)).slice(0,7);
  if (!daily.length || !outlook.length) throw new Error("缺少尖峰備轉資料");
  return { daily, outlook };
}

export function observations(previous, publishedAt, load, utilization) {
  if (Date.parse(previous?.publishedAt) > Date.parse(publishedAt)) throw new Error("拒絕以較舊的台電資料覆寫網站");
  const recent = (previous?.history ?? []).filter(point =>
    point.time.startsWith(publishedAt.slice(0,10)) && point.time < publishedAt);
  return [...recent.slice(-143), { time: publishedAt, load, utilization }];
}

// Deploy code changes despite a transient runner timeout, never a parsing error or a failed scheduled refresh.
export function canReuseSnapshot(snapshot, event, error, now = Date.now()) {
  const timeout = error?.cause?.code === "UND_ERR_CONNECT_TIMEOUT" || error?.name === "TimeoutError";
  if (event !== "push" || !timeout || snapshot?.schema !== 2 || snapshot?.regions?.length !== 4 ||
      snapshot.history?.at(-1)?.time !== snapshot.publishedAt || !(snapshot.currentLoad > 0) ||
      !(snapshot.totalGenerationMw > 0) || !snapshot.daily?.length || !snapshot.outlook?.length) return false;
  return [snapshot.publishedAt, snapshot.generationUpdatedAt, ...snapshot.regions.map(area => area.time)]
    .every(time => {
      const age = now - Date.parse(time);
      return age >= 0 && age <= 30 * 60_000;
    });
}
