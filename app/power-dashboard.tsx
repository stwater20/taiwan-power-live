"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BatteryCharging, ChevronDown, CloudOff, Download, Menu, RefreshCw, Share2, Waves, X,
} from "lucide-react";
import { Coast, useChartEntry } from "./coast";
import { Knowledge } from "./knowledge";
import { at, clock, download, fmt, StationBrand, Switch, type PanelProps, type Snapshot, type Unit } from "./power-ui";
import { Generation, Trend } from "./power-charts";

const links = [
  ["overview", "電力總覽"], ["trend", "電力趨勢"], ["generation", "發電結構"], ["regions", "區域供需"],
  ["storage", "儲能資訊"], ["learn", "電力教室"],
];

const indicators: Record<string, string> = {
  G: "供電充裕", Y: "供電吃緊", O: "供電警戒", R: "限電警戒", B: "限電準備",
};

function Header({ unit, setUnit, notify }: {
  unit: Unit; setUnit: (unit: Unit) => void; notify: (text: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: Event) => {
      if (!header.current?.contains(event.target as Node)) setExpanded(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
        opener.current?.focus();
      }
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const [active, setActive] = useState("overview");
  useEffect(() => {
    function track() {
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      const current = links.filter(([id]) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 146);
      const target = window.location.hash.slice(1);
      const last = current.at(-1)?.[0] ?? "overview";
      const top = (id: string) => document.getElementById(id)?.getBoundingClientRect().top;
      const onSameRow = current.some(([id]) => id === target) && top(target) === top(last);
      setActive(bottom ? "learn" : onSameRow ? target : last === "storage" && top(last) === top("regions") ? "regions" : last);
    }
    track();
    window.addEventListener("scroll", track, { passive: true });
    window.addEventListener("hashchange", track);
    return () => {
      window.removeEventListener("scroll", track);
      window.removeEventListener("hashchange", track);
    };
  }, []);

  async function share() {
    const url = "https://power.sectools.tw/" + window.location.hash;
    try {
      if (navigator.share) await navigator.share({ title: "台灣即時電力資訊", url });
      else {
        await navigator.clipboard.writeText(url);
        notify("已複製網站連結");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") window.prompt("複製分享連結", url);
    }
  }

  return <header className="mast" ref={header} data-expanded={expanded}>
    <div className="wrap header-inner">
      <StationBrand home onClick={() => setExpanded(false)} />
      <button type="button" className="menu-toggle" ref={opener} aria-expanded={expanded} aria-controls="menu"
        aria-label={expanded ? "關閉導覽" : "開啟導覽"} onClick={() => setExpanded(v => !v)}>
        {expanded ? <X /> : <Menu />}
      </button>
      <nav id="menu" aria-label="電力資訊導覽">
        {links.map(([id,label]) =>
          <a key={id} href={"#" + id} onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            setExpanded(false);
            window.requestAnimationFrame(() => {
              if (window.location.hash !== "#" + id) window.location.hash = id;
              else document.getElementById(id)?.scrollIntoView();
            });
            setActive(id);
          }} aria-current={active === id ? "location" : undefined}>{label}</a>
        )}
      </nav>
      <div className="actions">
        <Switch label="功率單位" options={["萬瓩","MW"]} selected={unit} select={s => setUnit(s as Unit)} />
        <button className="icon-btn" aria-label="分享網站" title="分享網站" onClick={() => {setExpanded(false); void share();}}><Share2 /></button>
      </div>
    </div>
  </header>;
}

function Overview({ data, unit, refresh, loading, delayed }: PanelProps & {
  refresh: () => void; loading: boolean; delayed: boolean;
}) {
  const { forecastIndicator: light, publishedAt: time } = data;
  const percent = data.currentUtilization;
  return <section id="overview" aria-labelledby="title">
    <div className="hero">
      <Coast />
      <div className="wrap readout">
        <div className="hero-title">
          <h1 id="title">台灣即時用電量</h1>
          {delayed ? <span className="signal delayed"><CloudOff size={17} />更新延遲</span> :
            <a href="#supply-info" onClick={() => document.getElementById("supply-info")?.setAttribute("open", "")}
              className={"signal status-" + light} title="查看尖峰供電燈號說明">
              <i />{indicators[light] ?? "燈號待確認"}</a>}
        </div>
        <div className="reading">{fmt(data.currentLoad,unit)}<span>{unit}</span></div>
        <div className="load-meter">
          <div className="meter-text">供電使用率 <b>{percent}%</b></div>
          <div className="scale" aria-hidden="true">
            <div style={{width: Math.min(percent, 100) + "%"}} />
          </div>
        </div>
        <div className="timestamp">
          <time dateTime={time}>台電更新 <span>{time.slice(0,10).replaceAll("-","/")}　{clock(time)}</span></time>
          <button onClick={refresh} disabled={loading} className="refresh" aria-label="重新整理資料" title="重新整理資料">
            <RefreshCw size={16} className={loading ? "spin" : ""} />
          </button>
        </div>
      </div>
    </div>
    <div className="wrap equation" aria-label="預估尖峰供需">
      <div className="forecast-heading"><h2>尖峰供需預估</h2><span>{data.peakHours}</span></div>
      <div className="operand">
        <span><span className="wide-word">預估</span>供電能力</span>
        <strong>{fmt(data.forecastMaxSupply, unit)}<small>{unit}</small></strong>
      </div>
      <span className="operator" aria-label="減">−</span>
      <div className="operand">
        <span><span className="wide-word">預估</span>尖峰用電</span>
        <strong>{fmt(data.forecastPeakLoad, unit)}<small>{unit}</small></strong>
      </div>
      <span className="operator" aria-label="等於">=</span>
      <div className="operand">
        <span><span className="wide-word">預估</span>備轉容量</span>
        <strong>{fmt(data.forecastReserveCapacity, unit)}<small>{unit}</small></strong>
      </div>
      <div className="reserve">
        <div className="operand">
          <span><span className="wide-word">預估</span>備轉容量率</span>
          <strong>{data.forecastReserveRate.toFixed(2)}<small>%</small></strong>
        </div>
        <p>尖峰時段<b>{data.peakHours}</b></p>
      </div>
    </div>
  </section>;
}

function Regions({data, unit}: PanelProps) {
  const [sort, setSort] = useState("地區");
  const chart = useChartEntry();
  const rows = [...data.regions];
  if (sort === "用電量") rows.sort((a,b) => b.consumption - a.consumption);
  if (sort === "發電量") rows.sort((a,b) => b.generation - a.generation);
  const max = Math.max(...rows.flatMap(r => [r.consumption, r.generation]), 1);
  const save = () => download("台灣區域供需-" + rows[0].time.slice(0,10), [
    ["時間", "區域", "用電量 (" + unit + ")", "發電量 (" + unit + ")", "差額 (" + unit + ")"],
    ...rows.map(row => [row.time, row.name, ...[row.consumption, row.generation, row.balance].map(n => +(n * (unit === "MW" ? 10 : 1)).toFixed(1))]),
  ]);
  return <section ref={chart} className="panel" id="regions">
    <div className="section-head">
      <h2>各區用電量與發電量</h2>
      <button className="icon-btn" onClick={save} title="下載區域供需 CSV" aria-label="下載區域供需 CSV"><Download /></button>
    </div>
    <div className="region-tools">
      <div className="legend"><span><i />用電量</span><span><i />發電量</span></div>
      <label>排序
        <select name="sort" value={sort} onChange={e => setSort(e.target.value)}>
          {["地區", "用電量", "發電量"].map(s => <option key={s}>{s}</option>)}
        </select><ChevronDown size={16} aria-hidden="true" />
      </label>
    </div>
    <div className="regions" key={sort}>
      {rows.map((row,i) => <div className="region" key={row.name} style={{ "--delay": i * 75 + "ms" } as React.CSSProperties}>
        <b>{row.name}</b>
        <div className="bars">
          {[row.consumption, row.generation].map((n, i) =>
            <div key={i}><span><i style={{width: 100 * n / max + "%"}} /></span>
              <span className="sr-only">{i ? "發電量" : "用電量"}</span>{fmt(n,unit)}</div>)}
        </div>
        <span className={row.balance >= 0 ? "positive" : "negative"}>
          <span className="sr-only">差額</span>{row.balance > 0 ? "+" : ""}{fmt(row.balance,unit)}
        </span>
      </div>)}
    </div>
    <p className="caption">{at(rows[0].time)}　{unit}　差額為發電減用電，區域間可互相調度。<a href="/learn/regions/">差額代表缺電嗎？</a></p>
  </section>;
}

function Storage({data, unit}: PanelProps) {
  const { outputMw, chargingMw, devices } = data.storage;
  const net = outputMw - chargingMw;
  const power = (n:number) => fmt(n/10, unit);
  return <section className="card panel storage" id="storage">
    <div className="section-head">
      <h2>儲能充放電</h2>
      <span className="source-time">{at(data.generationUpdatedAt)}</span>
    </div>
    <div className="storage-total">
      <div><span>{net > 0 ? "淨放電" : net < 0 ? "淨充電" : "淨出力"}</span>
        <strong>{power(Math.abs(net))} <small>{unit}</small></strong></div>
      <div><span>充電功率</span><strong>{power(chargingMw)}</strong></div>
      <div><span>放電功率</span><strong>{power(outputMw)}</strong></div>
    </div>
    <table>
      <thead><tr><th>類型</th><th>充電</th><th>放電</th><th>裝置容量</th></tr></thead>
      <tbody>{devices.map((device,i) => {
        const Icon = i === 0 ? BatteryCharging : Waves;
        return <tr key={device.label}>
          <th scope="row"><Icon size={17} />{device.label}</th>
          <td>{power(device.chargingMw)}</td><td>{power(device.outputMw)}</td>
          <td>{power(device.installedPowerMw)}</td>
        </tr>;
      })}</tbody>
    </table>
    <p className="caption">單位為{unit}。台電公布充放電功率與裝置容量，未提供剩餘電量或可用時數。<a href="/learn/storage/">抽蓄水力怎麼儲電？</a></p>
  </section>;
}

function Information() {
  return <section className="card panel faq" id="faq">
    <h2>常見問題</h2>
    <details id="supply-info">
      <summary>供電燈號和備轉容量率怎麼看？<ChevronDown /></summary>
      <p>燈號採用台電公布的當日尖峰預測。備轉容量是尖峰時可供調度的供電能力減去尖峰用電量，再除以尖峰用電量就得到備轉容量率。數值越高，代表供電餘裕越大。實際供電情況以台電最新公告為準。<a href="/learn/reserve/">看備轉容量率算例</a></p>
      <div className="lights">{Object.entries(indicators).map(([key,label]) =>
        <span className={"signal status-" + key} key={key}><i />{label}</span>)}</div>
    </details>
    <details>
      <summary>為什麼發電量和用電量不完全一樣？<ChevronDown /></summary>
      <p>發電結構加總各類機組的出力，包含儲能放電，未扣掉抽水和電池充電的用電。系統用電和區域資料也可能在不同時間發布。區域用電多於發電時，可以由其他區域支援。</p>
    </details>
    <details>
      <summary>萬瓩、MW 和一度電怎麼換算？<ChevronDown /></summary>
      <p>1 萬瓩等於 10 MW，表示某一時刻的功率。家用電費以電能計算，1 瓩持續使用 1 小時就是 1 度電。若以 1 萬瓩持續用電 1 小時，就是 1 萬度電。<a href="/learn/electricity/">試算家電耗電度數</a></p>
    </details>
    <details>
      <summary>資料從哪裡來？更新頻率多久？<ChevronDown /></summary>
      <p>本站由 SecTools.tw 製作，採用台電開放資料，時間均為台灣時間。系統、區域與機組資料每 10 分鐘排程擷取，實際更新可能延遲。每日實績與預測按台電發布時間更新，今日用電圖僅列出本站取得的觀測值。</p>
      <ul>{[
        ["162595","台灣電力公司今日系統供需狀況"], ["162596","今日區域別用電情況"],
        ["8931","各機組發電量即時資訊"], ["25850","每日尖峰備轉容量率"], ["33462","未來一週電力供需預測"],
      ].map(([id,label]) => <li key={id}><a href={"https://data.gov.tw/dataset/" + id}>{label}</a></li>)}</ul>
      <a href="https://data.gov.tw/license">政府資料開放授權條款第 1 版</a>
    </details>
  </section>;
}

export function PowerDashboard({initial}: {initial: Snapshot}) {
  const [data, setData] = useState(initial);
  const [unit, setUnit] = useState<Unit>("萬瓩");
  const [loading, setLoading] = useState(false);
  const [now, setNow] = useState(Date.parse(initial.fetchedAt));
  const [notice, setNotice] = useState("");
  const active = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const notify = useCallback((message: string) => {
    setNotice(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(""), 3000);
  }, []);
  const refresh = useCallback(async (manual = false) => {
    if (active.current) return;
    active.current = true;
    setLoading(manual);
    try {
      const response = await fetch("./data/power.json?t=" + Date.now(), { cache: "no-store", signal: AbortSignal.timeout(12000) });
      if (!response.ok) throw new Error();
      const next: Snapshot = await response.json();
      if (next.schema !== 2 || !next.regions?.length || !next.history?.length || !next.generation?.length ||
          !next.storage?.devices?.length || !next.outlook?.length || !next.daily?.length ||
          !Number.isFinite(Date.parse(next.publishedAt))) throw new Error();
      setData(previous => next.publishedAt >= previous.publishedAt && next.fetchedAt >= previous.fetchedAt ? next : previous);
      if (manual) notify("已檢查更新，網站資料時間 " + at(next.publishedAt));
    } catch {
      if (manual) notify("無法連線，請稍後再試。暫時顯示上次取得的資料");
    } finally {
      setNow(Date.now());
      setLoading(false);
      active.current = false;
    }
  }, [notify]);

  useEffect(() => {
    const onFocus = () => { if (!document.hidden) void refresh(); };
    const init = setTimeout(() => {
      setNow(Date.now());
      try { if (localStorage.getItem("power-unit") === "MW") setUnit("MW"); } catch {}
      onFocus();
    }, 0);
    const interval = setInterval(onFocus, 300_000);
    const tick = setInterval(() => setNow(Date.now()), 60_000);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearTimeout(init);
      clearTimeout(timer.current);
      clearInterval(interval);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [refresh]);
  const delayed = now - Date.parse(data.publishedAt) > 30 * 60_000;
  return <>
    <a className="skip" href="#main">跳到電力資訊</a>
    <Header unit={unit} setUnit={u => {
      setUnit(u);
      try { localStorage.setItem("power-unit",u); } catch {}
    }} notify={notify} />
    <main id="main">
      <Overview data={data} unit={unit} refresh={() => void refresh(true)} loading={loading} delayed={delayed} />
      <div className="wrap dashboard-grid">
        <Trend data={data} unit={unit} />
        <Generation data={data} unit={unit} />
        <Regions data={data} unit={unit} />
        <Storage data={data} unit={unit} />
      </div>
      <div className="wrap">
        <Knowledge />
        <Information />
      </div>
    </main>
    <footer className="wrap">
      <span>台灣電力觀測站　資料來源 <a href="https://www.taipower.com.tw/">台灣電力公司</a></span>
      <a href="https://sectools.tw/tools/">更多 SecTools.tw 工具</a>
    </footer>
    <div className={notice ? "notice visible" : "notice"} role="status" aria-live="polite">{notice}</div>
  </>;
}
