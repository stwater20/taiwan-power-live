import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { powerMix, regionalData, publishTime, reserveSeries, observations, canReuseSnapshot } from "../scripts/power-data.mjs";

const unit = (type, name, mw, capacity = "0") =>
  ({ 機組類型: type, 機組名稱: name, "淨發電量(MW)": mw, "裝置容量(MW)": capacity });

test("註記的小計不重複計入，民營與台電先分別計算", () => {
  const data = powerMix([
    unit("風力", "站點", "30.0", "45"),
    unit("風力", "小計(註5)", "30.1(15.05%)", "45.0(50%)"),
    unit("燃氣", "A", "120"),
    unit("燃氣", "小計", "120"),
    unit("民營電廠-燃氣", "B", "49.9"),
  ]);
  assert.equal(data.totalGenerationMw, 200);
  assert.equal(data.generation[0].mw, 169.9);
  assert.equal(data.generation[1].capacityMw, 45);
  assert.equal(data.generation[1].mw, 30.1);
  assert.throws(() => powerMix([]));
});

test("電池與抽蓄分別記錄，充電負載不加入總發電", () => {
  const load = "儲能負載(Energy Storage System Load)</b>";
  const result = powerMix([
    unit("儲能", "明潭#1", "40", "267"),
    unit("儲能", "電池(註16)", "2", "20"),
    unit("儲能", "小計", "42", "287"),
    unit(load, "電池(註16)", "-20"), unit(load, "大觀二#1", "-21"),
    unit(load, "小計(註1)", "-41"),
  ]);
  assert.equal(result.totalGenerationMw,42);
  assert.equal(result.storage.chargingMw,41);
  assert.equal(result.storage.installedPowerMw,287);
  assert.equal(result.storage.devices[0].chargingMw,20);
  assert.equal(result.storage.devices[1].outputMw,40);
});

test("正確辨認台電發布日及重複觀測，跨日重設並拒絕回退", () => {
  const time = publishTime("115.12.31(四)23:50");
  assert.equal(time,"2026-12-31T23:50:00+08:00");
  const previous = { publishedAt:time, history:observations(null,time,100,60) };
  assert.deepEqual(observations(previous,time,101,61),[{time,load:101,utilization:61}]);
  assert.equal(observations(previous,"2027-01-01T00:00:00+08:00",90,50).length,1);
  assert.throws(() => observations(previous,"2026-12-31T23:40:00+08:00",95,60));
  assert.throws(() => publishTime("unknown"));
});

test("跨年保留實績，移除重複的當日預測", () => {
  const past = {daily:[{date:"2026-12-31",rate:12,reserve:290}]};
  const result = reserveSeries(past, "日期,容量,比率\n20270101,340,13",
    "日期,供電,尖峰,比率,備轉\n20270102,3000,2700,11.1,300\n20270103,3150,2800,12.5,350", "2027-01-02");
  assert.deepEqual(result.daily.map(d=>d.date),["2026-12-31","2027-01-01"]);
  assert.deepEqual(result.outlook.map(d=>d.date),["2027-01-03"]);
});

test("區域時間與差額，缺少區域時拒絕輸出", () => {
  const csv = "time,name,gen,load\n" + ["北部","中部","南部","東部"].map(name =>
    "20261229T103000,\uFEFF" + name + ",871.7,1070.3").join("\n");
  const rows = regionalData(csv);
  assert.equal(rows[0].name,"北部");
  assert.equal(rows[0].balance,-198.6);
  assert.equal(rows[0].time,"2026-12-29T10:30:00+08:00");
  assert.throws(() => regionalData("time,name"));
});

test("正式首頁已嵌入這次發布的數字與時間", async () => {
  const data = JSON.parse(await readFile("dist/client/data/power.json","utf8"));
  const html = await readFile("dist/client/index.html","utf8");
  const header = html.match(/<header.*?<\/header>/s)?.[0];
  assert.ok(header?.includes("台灣電力觀測站"));
  assert.doesNotMatch(header,/SecTools/i);
  assert.ok(html.includes(data.publishedAt));
  assert.ok(html.includes(data.currentLoad.toLocaleString("en-US",{minimumFractionDigits:1})));
  assert.ok(html.includes("台灣即時用電量"));
  assert.ok(html.includes("一週預測明細"));
  assert.ok(data.daily.length > 0 && data.outlook.length > 0);
  assert.equal(data.history.at(-1).time, data.publishedAt);
  assert.ok(Math.abs(data.generation.reduce((sum,g) => sum + g.share,0)-100)<1);
});

test("只有改版遇到連線逾時能沿用 30 分鐘內的完整資料，時間不變", async () => {
  const snapshot = JSON.parse(await readFile("public/data/power.json", "utf8"));
  const time = snapshot.publishedAt;
  const now = Date.parse(time) + 30 * 60_000;
  const timeout = {cause: {code: "UND_ERR_CONNECT_TIMEOUT"}};
  const current = {...snapshot, generationUpdatedAt: time, regions: snapshot.regions.map(r => ({...r,time}))};
  assert.ok(canReuseSnapshot(current,"push",timeout,now));
  assert.equal(current.publishedAt, time);
  assert.ok(!canReuseSnapshot(current,"push",timeout,now + 1));
  assert.ok(!canReuseSnapshot(current,"schedule",timeout,now));
  assert.ok(!canReuseSnapshot(current,"push",new SyntaxError("bad data"),now));
  assert.ok(!canReuseSnapshot({...current,regions:[]},"push",timeout,now));
  assert.ok(!canReuseSnapshot({...current,generationUpdatedAt:"invalid"},"push",timeout,now));
  assert.ok(!canReuseSnapshot(current,"push",timeout,Date.parse(time) - 1));
});
