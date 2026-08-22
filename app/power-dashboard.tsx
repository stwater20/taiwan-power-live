"use client";

import { useEffect, useMemo, useState } from "react";

type HistoryPoint = { time: string; load: number; utilization: number };
type RegionData = {
  time: string;
  name: string;
  generation: number;
  consumption: number;
  balance: number;
};
type GenerationData = {
  key: string;
  label: string;
  color: string;
  mw: number;
  capacityMw: number;
  share: number;
};
type PowerData = {
  source: string;
  fetchedAt: string;
  publishTime: string;
  currentLoad: number;
  currentUtilization: number;
  estimatedCurrentCapacity: number;
  forecastMaxSupply: number;
  forecastPeakLoad: number;
  forecastReserveCapacity: number;
  forecastReserveRate: number;
  forecastIndicator: string;
  peakHours: string;
  yesterday: {
    date: string;
    peakLoad: number;
    reserveCapacity: number;
    reserveRate: number;
  };
  regions: RegionData[];
  generationUpdatedAt: string;
  totalGenerationMw: number;
  generation: GenerationData[];
  storage: {
    outputMw: number;
    chargingMw: number;
    installedPowerMw: number;
  };
  history: HistoryPoint[];
};

const fallbackData: PowerData = {
  source: "台灣電力公司今日系統供需狀況",
  fetchedAt: "2026-08-22T13:50:00.000Z",
  publishTime: "115.08.22(六)21:50",
  currentLoad: 3127.2,
  currentUtilization: 83,
  estimatedCurrentCapacity: 3767.7,
  forecastMaxSupply: 4117,
  forecastPeakLoad: 3354,
  forecastReserveCapacity: 763,
  forecastReserveRate: 22.75,
  forecastIndicator: "G",
  peakHours: "13:00–16:00",
  yesterday: { date: "115.08.21", peakLoad: 3892.4, reserveCapacity: 612.8, reserveRate: 15.74 },
  regions: [
    { time: "", name: "北部", generation: 1156.7, consumption: 1158.9, balance: -2.2 },
    { time: "", name: "中部", generation: 1041.3, consumption: 847.1, balance: 194.2 },
    { time: "", name: "南部", generation: 914.9, consumption: 1076.1, balance: -161.2 },
    { time: "", name: "東部", generation: 14.3, consumption: 45.1, balance: -30.8 },
  ],
  generationUpdatedAt: "2026-08-22T21:50:00",
  totalGenerationMw: 33244.1,
  generation: [
    { key: "gas", label: "燃氣", color: "#2e6d89", mw: 18264.4, capacityMw: 22308, share: 54.9 },
    { key: "coal", label: "燃煤", color: "#4a545b", mw: 7338.1, capacityMw: 11358.6, share: 22.1 },
    { key: "wind", label: "風力", color: "#55a59a", mw: 3947.4, capacityMw: 7700, share: 11.9 },
    { key: "hydro", label: "水力", color: "#4d8fc0", mw: 1141.7, capacityMw: 2115.7, share: 3.4 },
    { key: "storage", label: "儲能出力", color: "#d8753f", mw: 1106.1, capacityMw: 3450.5, share: 3.3 },
    { key: "cogeneration", label: "汽電共生", color: "#8a6f53", mw: 1064.7, capacityMw: 627.3, share: 3.2 },
    { key: "oil", label: "燃料油", color: "#b46f47", mw: 349.2, capacityMw: 1595.9, share: 1.1 },
    { key: "renewable", label: "其他再生能源", color: "#6d9a5e", mw: 34.3, capacityMw: 68, share: .1 },
    { key: "solar", label: "太陽能", color: "#e9a23b", mw: 0, capacityMw: 15328.3, share: 0 },
  ],
  storage: { outputMw: 1106.1, chargingMw: 0, installedPowerMw: 3450.5 },
  history: [],
};

function statusFor(data: PowerData) {
  if (data.forecastReserveCapacity < 50) return { label: "限電準備", tone: "black", note: "可用的備用供電非常少" };
  if (data.forecastReserveCapacity < 90) return { label: "限電警戒", tone: "red", note: "請留意台電最新公告" };
  if (data.forecastReserveRate <= 6) return { label: "供電警戒", tone: "orange", note: "備用供電偏低" };
  if (data.forecastReserveRate <= 10) return { label: "供電吃緊", tone: "yellow", note: "備用供電較少" };
  return { label: "供電充裕", tone: "green", note: "目前備用供電充足" };
}

function formatWan(value: number, unit: "wan" | "mw") {
  const displayed = unit === "wan" ? value : value * 10;
  return displayed.toLocaleString("zh-TW", {
    minimumFractionDigits: unit === "wan" ? 1 : 0,
    maximumFractionDigits: unit === "wan" ? 1 : 0,
  });
}

function formatMw(value: number, unit: "wan" | "mw") {
  return unit === "wan"
    ? (value / 10).toLocaleString("zh-TW", { minimumFractionDigits: 1, maximumFractionDigits: 1 })
    : Math.round(value).toLocaleString("zh-TW");
}

function timeOnly(value: string) {
  const match = value.match(/(\d{2}):(\d{2})/);
  return match ? `${match[1]}:${match[2]}` : "--:--";
}

export function PowerDashboard() {
  const [data, setData] = useState<PowerData>(fallbackData);
  const [unit, setUnit] = useState<"wan" | "mw">("wan");
  const [clock, setClock] = useState("--:--:--");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await fetch(`./data/power.json?t=${Date.now()}`, { cache: "no-store" });
        if (!response.ok) throw new Error("feed unavailable");
        setData((await response.json()) as PowerData);
      } catch {
        // Keep the last bundled snapshot on screen.
      } finally {
        setReady(true);
      }
    };
    void load();
    const refresh = window.setInterval(load, 5 * 60 * 1000);
    return () => window.clearInterval(refresh);
  }, []);

  useEffect(() => {
    const tick = () => setClock(new Intl.DateTimeFormat("zh-TW", {
      timeZone: "Asia/Taipei",
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    }).format(new Date()));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const status = statusFor(data);
  const unitLabel = unit === "wan" ? "萬瓩" : "MW";
  const maxRegional = Math.max(...data.regions.flatMap((item) => [item.generation, item.consumption]), 1);
  const peakDiff = data.forecastReserveRate - data.yesterday.reserveRate;
  const history = useMemo(() => {
    const max = Math.max(data.forecastPeakLoad, ...data.history.map((item) => item.load), 1);
    return data.history.slice(-144).map((item) => ({ ...item, height: Math.max(6, item.load / max * 100) }));
  }, [data]);

  return (
    <main className="site-page">
      <header className="topbar">
        <div className="topbar-inner">
          <a className="sectools-brand" href="https://sectools.tw" aria-label="返回 SecTools.tw">
            <span className="cloud-mark"><i /><i /><i /></span>
            <span><strong>SECTOOLS.TW</strong><small>SECURITY & USEFUL THINGS.</small></span>
          </a>
          <p>Empowering Your Cybersecurity, One Tool at a Time.</p>
          <nav aria-label="主要選單">
            <a href="https://sectools.tw/about">關於我們</a>
            <a href="#data-notes">資料說明</a>
            <a href="https://sectools.tw/tools">神奇無用工具集</a>
          </nav>
        </div>
      </header>

      <div className="live-strip">
        <div><span className="live-dot" /> 台電資料每 10 分鐘更新</div>
        <span>台北時間 {clock}</span>
      </div>

      <div className="page-wrap">
        <section className="hero-stage">
          <div className="hero-copy">
            <p className="breadcrumb">SecTools.tw / 即時工具 / Power</p>
            <h1><span>台灣即時</span><strong>電力資訊</strong></h1>
            <p>從此刻用電、區域供需到發電結構，<br />把台灣電網正在發生的事，整理成一眼就懂的畫面。</p>
            <div className="hero-controls">
              <div className="unit-toggle" aria-label="切換電力單位">
                <button className={unit === "wan" ? "active" : ""} onClick={() => setUnit("wan")} type="button">萬瓩</button>
                <button className={unit === "mw" ? "active" : ""} onClick={() => setUnit("mw")} type="button">MW</button>
              </div>
              <span><i /> LIVE · 每 10 分鐘更新</span>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-grid" aria-hidden="true" />
            <div className="hero-visual-head"><span>TAIWAN POWER GRID</span><small>{timeOnly(data.publishTime)} UPDATED</small></div>
            <div className="hero-reading">
              <div><small>目前用電</small><strong>{formatWan(data.currentLoad, unit)}</strong><span>{unitLabel}</span></div>
              <div className="hero-meter" style={{ "--load": `${Math.min(100, data.currentUtilization)}%` } as React.CSSProperties}>
                <div><span>LOAD</span><strong>{data.currentUtilization.toFixed(0)}<small>%</small></strong></div>
              </div>
            </div>
            <div className="hero-spectrum" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></div>
            <div className="hero-status"><span className={`status-pill ${status.tone}`}><i />{status.label}</span><p>預估備轉容量率 <strong>{data.forecastReserveRate.toFixed(2)}%</strong></p></div>
          </div>
        </section>

        <section className="dashboard-shell">
          <div className="power-spectrum" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /><i /></div>
          <div className="dashboard-heading">
            <div><span className="heading-icon">01</span><div><h2>台灣電力概況</h2><p>TAIWAN POWER SYSTEM · TODAY</p></div></div>
            <span className="updated-badge">更新於 {timeOnly(data.publishTime)}</span>
          </div>

          <div className="overview-grid">
            <article className="primary-card load-card">
              <div className="card-label"><span>目前用電量</span><small>CURRENT LOAD</small></div>
              <div className="big-reading"><strong>{formatWan(data.currentLoad, unit)}</strong><span>{unitLabel}</span></div>
              <div className="usage-bar"><span style={{ width: `${Math.min(100, data.currentUtilization)}%` }} /></div>
              <div className="bar-label"><span>供電使用率 {data.currentUtilization.toFixed(0)}%</span><span>估算能力 {formatWan(data.estimatedCurrentCapacity, unit)} {unitLabel}</span></div>
            </article>

            <article className={`primary-card reserve-card status-${status.tone}`}>
              <div className="card-label"><span>今日預估備轉容量率</span><small>OPERATING RESERVE</small></div>
              <div className="reserve-content">
                <div className="reserve-circle" style={{ "--reserve": `${Math.min(100, data.forecastReserveRate * 4)}%` } as React.CSSProperties}>
                  <strong>{data.forecastReserveRate.toFixed(2)}<small>%</small></strong>
                </div>
                <div className="status-copy"><span><i /> {status.label}</span><p>{status.note}</p><small>尖峰預估 {data.peakHours}</small></div>
              </div>
            </article>
          </div>

          <div className="quick-stats">
            <div><span>預估最高用電</span><strong>{formatWan(data.forecastPeakLoad, unit)}</strong><small>{unitLabel}</small></div>
            <div><span>最大供電能力</span><strong>{formatWan(data.forecastMaxSupply, unit)}</strong><small>{unitLabel}</small></div>
            <div><span>預估備轉容量</span><strong>{formatWan(data.forecastReserveCapacity, unit)}</strong><small>{unitLabel}</small></div>
            <div><span>較昨日備轉率</span><strong className={peakDiff >= 0 ? "positive" : "negative"}>{peakDiff >= 0 ? "+" : ""}{peakDiff.toFixed(2)}</strong><small>百分點</small></div>
          </div>
        </section>

        <section className="content-section">
          <div className="section-title"><span>02</span><div><h2>區域用電與發電</h2><p>北、中、南、東四區即時供需；區域用電已納入跨區電力潮流調整。</p></div></div>
          <div className="region-grid">
            {data.regions.map((region) => (
              <article className="region-card" key={region.name}>
                <span className="region-watermark" aria-hidden="true">{region.name.slice(0, 1)}</span>
                <div className="region-head"><h3>{region.name}</h3><span className={region.balance >= 0 ? "surplus" : "deficit"}>{region.balance >= 0 ? "發電有餘" : "跨區供電"}</span></div>
                <div className="region-row"><span>用電</span><div><i style={{ width: `${region.consumption / maxRegional * 100}%` }} /></div><strong>{formatWan(region.consumption, unit)}</strong></div>
                <div className="region-row generation"><span>發電</span><div><i style={{ width: `${region.generation / maxRegional * 100}%` }} /></div><strong>{formatWan(region.generation, unit)}</strong></div>
                <p>供需差 <b className={region.balance >= 0 ? "positive" : "negative"}>{region.balance >= 0 ? "+" : ""}{formatWan(region.balance, unit)} {unitLabel}</b></p>
              </article>
            ))}
          </div>
        </section>

        <section className="content-section generation-section">
          <div className="section-title"><span>03</span><div><h2>即時發電結構</h2><p>合併台電自有與外購電力，依能源種類整理目前淨發電量。</p></div></div>
          <div className="generation-layout">
            <article className="mix-card">
              <div className="mix-total"><span>目前列入統計的發電量</span><strong>{formatMw(data.totalGenerationMw, unit)} <small>{unitLabel}</small></strong></div>
              <div className="mix-stack" aria-label="各能源發電占比">
                {data.generation.filter((item) => item.share > 0).map((item) => <span key={item.key} title={`${item.label} ${item.share}%`} style={{ width: `${item.share}%`, background: item.color }} />)}
              </div>
              <div className="mix-list">
                {data.generation.map((item) => (
                  <div key={item.key}>
                    <i style={{ background: item.color }} />
                    <span>{item.label}</span>
                    <strong>{formatMw(item.mw, unit)} <small>{unitLabel}</small></strong>
                    <b>{item.share.toFixed(1)}%</b>
                  </div>
                ))}
              </div>
            </article>
            <article className="trend-card">
              <div className="card-label"><span>今日用電軌跡</span><small>10-MINUTE OBSERVATIONS</small></div>
              <div className="mini-chart">
                {history.length ? <div className="mini-bars">{history.map((point) => <i key={point.time} style={{ height: `${point.height}%` }} />)}</div> : <div className="empty-chart"><span>⌁</span><p>排程更新後開始累積今日曲線</p></div>}
              </div>
              <div className="chart-axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>
            </article>
          </div>
        </section>

        <section className="content-section">
          <div className="section-title"><span>04</span><div><h2>備轉與儲能</h2><p>「備轉容量」是尖峰時還能增加的供電；「儲能出力」是抽蓄水力與電池正在送出的電力。</p></div></div>
          <div className="storage-grid">
            <article><b>01</b><span>預估備轉容量</span><strong>{formatWan(data.forecastReserveCapacity, unit)} <small>{unitLabel}</small></strong><p>尖峰時仍可增加的供電能力</p></article>
            <article><b>02</b><span>儲能目前出力</span><strong>{formatMw(data.storage.outputMw, unit)} <small>{unitLabel}</small></strong><p>抽蓄水力與電池目前向電網送電</p></article>
            <article><b>03</b><span>儲能充電負載</span><strong>{formatMw(data.storage.chargingMw, unit)} <small>{unitLabel}</small></strong><p>儲能系統目前從電網取電充能</p></article>
            <article><b>04</b><span>儲能裝置功率</span><strong>{formatMw(data.storage.installedPowerMw, unit)} <small>{unitLabel}</small></strong><p>這是可充放電功率，不是剩餘電量</p></article>
          </div>
          <div className="info-note"><strong>為什麼沒有「還剩幾度電」？</strong><p>台電即時機組資料公開的是儲能系統的裝置功率、發電出力與充電負載，沒有公開所有儲能案場的即時剩餘電量（MWh／SOC），因此本站不自行推估。</p></div>
        </section>

        <section className="data-notes" id="data-notes">
          <h2>資料與計算說明</h2>
          <div><p><strong>使用率</strong>目前用電量 ÷ 即時估算供電能力。</p><p><strong>備轉容量率</strong>預估備轉容量 ÷ 預估尖峰用電量。</p><p><strong>區域供需</strong>發電依電廠位置，區域用電再按跨區電力潮流調整。</p></div>
        </section>
      </div>

      <footer className="site-footer">
        <div><strong>台灣電力即時</strong><span>一個 SecTools.tw 的免費即時工具</span></div>
        <p>資料來源：<a href="https://data.gov.tw/dataset/162595">台灣電力公司今日系統供需狀況</a>、<a href="https://data.gov.tw/dataset/162596">今日區域別用電情況</a>、<a href="https://data.gov.tw/dataset/8931">各機組發電量即時資訊</a></p>
        <span className={ready ? "feed-ready" : ""}>{ready ? "資料已連線" : "資料連線中"}</span>
      </footer>
    </main>
  );
}
