import { useState } from "react";
import { ChevronDown, Download, Leaf } from "lucide-react";
import { useChartEntry } from "./coast";
import { at, clock, download, fmt, renewableOutput, shortDate, Switch, type PanelProps } from "./power-ui";

type Point = { label: string; value: number; time: number; detail: string; forecast: boolean };
type Dot = Point & { x: number; y: number };

// Horizontal control points keep the interpolated line inside each pair of observations.
function line(points: Dot[]) {
  return points.map((p, i) => {
    if (!i) return "M" + p.x + " " + p.y;
    const prev = points[i-1];
    const dx = (p.x - prev.x) * .36;
    return "C" + [prev.x + dx, prev.y, p.x - dx, p.y, p.x, p.y].join(" ");
  }).join(" ");
}

function Graph({ points, load, suffix, focusIndex }: {
  points: Point[]; load: boolean; suffix: string; focusIndex: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const values = points.map(p => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const base = suffix === "MW" ? 10 : 1;
  const step = load ? (max-min < base * 50 ? 10 : 50) * base : 5;
  const floor = Math.floor((min - step * .5) / step) * step;
  const interval = Math.max(step, Math.ceil((max - floor + step * .3) / 4 / step) * step);
  const start = points[0].time;
  const end = points[points.length-1].time;
  const dots = points.map(p => ({ ...p,
    x: end === start ? 500 : (p.time - start) * 1000 / (end - start),
    y: 240 - (p.value - floor) * 60 / interval,
  }));
  const actual = dots.filter(p => !p.forecast);
  const predicted = dots.slice(Math.max(0, actual.length - 1));
  const chunks: Dot[][] = [];
  for (const point of actual) {
    const last = chunks.at(-1);
    if (!last || point.time - last[last.length - 1].time > (load ? 20 * 60_000 : 86_400_000)) chunks.push([point]);
    else last.push(point);
  }
  const focus = Math.min(hover ?? focusIndex, dots.length-1);
  const selected = dots[focus];
  const pos = (p: Dot) => ({left: p.x/10 + "%", top: p.y/2.4 + "%"});
  const value = (p: Dot) => p.value.toLocaleString("en-US", {
    minimumFractionDigits: load ? (suffix === "MW" ? 0 : 1) : 2,
    maximumFractionDigits: load ? 1 : 2,
  }) + (load ? " " : "") + suffix;
  const desc = (p: Dot) => p.label + (load ? " 用電 " : p.forecast ? " 預估 " : " 實績 ") + value(p);
  const inspect = (e: React.PointerEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - rect.left)/rect.width*1000;
        setHover(dots.reduce((best,p,i) => Math.abs(p.x-x) < Math.abs(dots[best].x-x) ? i : best, 0));
      };
  const labels = Math.min(points.length, load ? 5 : 8);
  const ticks = Array.from({length: labels}, (_,i) => {
    const ratio = labels === 1 ? .5 : i/(labels-1);
    const iso = new Date(start + ratio*(end-start) + 8*3600000).toISOString();
    return { left: ratio*100, label: load ? clock(iso) : shortDate(new Date(Math.round((start+ratio*(end-start))/86400000)*86400000).toISOString()) };
  });
  return (
    <div className={load ? "plot load-plot" : "plot"} role="slider" tabIndex={0} aria-label={load ? "用電量觀測值" : "每日備轉容量率"}
      aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={focus+1} aria-valuetext={desc(selected)}
      onKeyDown={e => {
        const actions: Record<string, number> = {
          ArrowLeft: focus-1, ArrowDown: focus-1, ArrowRight: focus+1, ArrowUp: focus+1, Home: 0, End: dots.length-1,
        };
        if (Object.hasOwn(actions, e.key)) {
          e.preventDefault();
          setHover(Math.min(dots.length-1, Math.max(0, actions[e.key])));
        }
        if (e.key === "Escape") setHover(null);
      }}
      onPointerMove={inspect} onPointerDown={inspect} onPointerCancel={() => setHover(null)}
      onPointerLeave={e => {if (e.pointerType === "mouse") setHover(null);}} onBlur={() => setHover(null)}>
      {[0,1,2,3,4].map(i =>
        <div key={i} className="gridline" style={{top: 25*i + "%"}}>
          <span>{floor + (4-i)*interval}{!load && "%"}</span>
        </div>)}
      <svg viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#018795" stopOpacity=".28" />
            <stop offset="1" stopColor="#018795" stopOpacity=".015" />
          </linearGradient>
        </defs>
        {chunks.map(chunk => <g key={chunk[0].time}>
          <path d={line(chunk) + "L" + chunk[chunk.length-1].x + " 240H" + chunk[0].x + "Z"} fill="url(#area)" />
          <path d={line(chunk)} className="curve" vectorEffect="non-scaling-stroke" />
        </g>)}
        {predicted.length > 1 && <path className="curve prediction" d={line(predicted)} vectorEffect="non-scaling-stroke" />}
      </svg>
      {dots.map((p,i) => <i key={p.time} className={"point" + (p.forecast ? " future" : "") +
        (i === focus ? " focus" : "") + (points.length > 32 ? " dense" : "")} style={{...pos(p), animationDelay: (p.x * .77) + "ms"}} />)}
      {ticks.map((tick,i) => <span className={"tick" + (i > 0 && i < labels - 1 && (labels === 8 ? ![2,5].includes(i) : i % 2) ? " minor" : "")} key={tick.left} style={{left: tick.left+"%"}}>{tick.label}</span>)}
      <div className="hairline" style={{left: selected.x/10 + "%"}} />
      <div className={"tip" + (hover !== null ? " expanded" : "") + (selected.y < (hover !== null ? 116 : 70) ? " below" : "")}
        style={{...pos(selected), left: "clamp(var(--tip-edge), " + selected.x/10 + "%, 100% - var(--tip-edge))"}}>
        {hover !== null && <span>{selected.label}　{load ? "用電量" : selected.forecast ? "預估" : "實績"}</span>}
        <strong>{value(selected)}</strong>
        {hover !== null && <span>{selected.detail}</span>}
      </div>
    </div>
  );
}

export function Trend({data, unit}: PanelProps) {
  const [mode, setMode] = useState("備轉容量率");
  const load = mode === "今日用電";
  const today = data.publishedAt.slice(0,10);
  const projection = [
    { date: today, reserve: data.forecastReserveCapacity, rate: data.forecastReserveRate,
      capacity: data.forecastMaxSupply, peak: data.forecastPeakLoad },
    ...data.outlook,
  ];
  const points = load ? data.history.map(p => ({
    time: Date.parse(p.time), value: p.load * (unit === "MW" ? 10 : 1), label: clock(p.time),
    detail: "使用率 " + p.utilization + "%", forecast: false,
  })) : [...data.daily.slice(-7), ...projection].map(p => ({
    label: shortDate(p.date), time: Date.parse(p.date), value: p.rate,
    detail: "備轉 " + fmt(p.reserve, unit) + " " + unit, forecast: p.date >= today,
  }));
  const save = () => download(mode + "-" + today, load ?
    [["台灣時間","用電量 (萬瓩)","使用率 (%)"], ...data.history.map(p => [p.time,p.load,p.utilization])] :
    [["日期","類型","備轉容量率 (%)","備轉容量 (萬瓩)","供電能力 (萬瓩)","尖峰用電 (萬瓩)"],
      ...data.daily.map(p => [p.date,"實績",p.rate,p.reserve,"",""]),
      ...projection.map(p => [p.date,"預估",p.rate,p.reserve,p.capacity,p.peak])]);
  const chart = useChartEntry();
  return <section ref={chart} className="panel trend" id="trend">
    <div className="section-head">
      <h2>電力趨勢</h2>
      <Switch label="切換趨勢" options={["備轉容量率","今日用電"]} selected={mode} select={setMode} />
    </div>
    <div className="legend curves">
      {load ? <span><i />{shortDate(today)} 用電量（{unit}）</span> :
        <><span><i />近 7 日實績</span><span><i />當日與未來預估</span></>}
    </div>
    <Graph key={mode} points={points} load={load} suffix={load ? unit : "%"}
      focusIndex={load ? points.length-1 : points.findIndex(p => p.forecast)} />
    <div className="chart-base">
      <button onClick={save} className="text-btn"><Download />下載 CSV</button>
      {load && <span>{points.length} 筆觀測，缺測時段不連線</span>}
      {!load && <details>
        <summary>一週預測明細<ChevronDown /></summary>
        <table><thead><tr><th>日期</th><th>供電能力</th><th>尖峰用電</th><th>備轉率</th></tr></thead>
          <tbody>{projection.map(p => <tr key={p.date}>
            <th>{shortDate(p.date)}</th><td>{fmt(p.capacity,unit)}</td><td>{fmt(p.peak,unit)}</td>
            <td>{p.rate.toFixed(2)}%</td></tr>)}</tbody>
        </table>
        <p className="caption">預估供電能力與尖峰用電單位為{unit}。</p>
      </details>}
    </div>
  </section>;
}

const colors: Record<string,string> = {
  gas: "#126aae", coal: "#324765", cogeneration: "#a585df", oil: "#e48456",
  solar: "#f6af39", wind: "#1caa89", hydro: "#4bb8ed", storage: "#e38cad",
  renewable: "#8bb74b", nuclear: "#7472ba", other: "#aebdd4",
};


export function Generation({data, unit}: PanelProps) {
  const [pinned, setPinned] = useState("");
  const [hover, setHover] = useState("");
  const active = hover || pinned;
  const {generation, totalGenerationMw: total} = data;
  const rest = generation.slice(4).reduce((sum, g) => sum + g.mw, 0);
  const slices = [
    ...generation.slice(0,4),
    ...(generation.length > 4 ? [{ key: "remainder", label: "其他", mw: rest, share: rest/total*100 }] : []),
  ];
  const selected = slices.find(s => s.key === active);
  const green = renewableOutput(data);
  const color = (key: string) => colors[key] ?? "#a6b7d1";
  const chart = useChartEntry();
  return <section ref={chart} className="panel generation" id="generation">
    <div className="section-head">
      <h2>發電結構</h2>
      <span className="source-time">{at(data.generationUpdatedAt)}</span>
    </div>
    <div className="mix">
      <div className="source-donut">
        <svg viewBox="0 0 120 120" aria-hidden="true">
          {slices.map((g, i) => {
            const offset = slices.slice(0,i).reduce((sum,s) => sum + s.mw,0)/total*100;
            const size = g.mw/total*100;
            const gap = Math.min(size*.15, .65);
            return <circle key={g.key} cx="60" cy="60" r="51" pathLength={100} fill="none"
              style={{animationDelay: offset * 9 + "ms", animationDuration: Math.max(50, size * 9) + "ms"}}
              stroke={color(g.key)} strokeWidth={g.key === active ? 16 : 13} strokeDasharray={(size-gap) + " " + (100-size+gap)}
              strokeDashoffset={-offset-gap/2} opacity={!selected || active === g.key ? 1 : .4}
              onPointerEnter={e => {if (e.pointerType === "mouse") setHover(g.key);}} onPointerLeave={() => setHover("")}
              onClick={() => { setPinned(pinned === g.key ? "" : g.key); setHover(""); }} />;
          })}
        </svg>
        <div className="ring-label">
          <span>{selected?.label ?? "總發電量"}</span>
          <strong>{fmt((selected?.mw ?? total)/10, unit)}</strong>
          <span>{unit}</span>
        </div>
      </div>
      <div className="mix-list" aria-label="選取發電來源">
        {slices.map(g => <button key={g.key} aria-pressed={pinned === g.key}
          onClick={() => { setPinned(pinned === g.key ? "" : g.key); setHover(""); }}
          onPointerEnter={e => { if (e.pointerType === "mouse") setHover(g.key); }}
          onPointerLeave={e => { if (e.pointerType === "mouse") setHover(""); }}
          onBlur={() => setHover("")}>
          <i style={{background:color(g.key)}} />{g.label}
          <b>{g.share.toFixed(1)}%</b>
        </button>)}
      </div>
    </div>
    <a className="green-share" href="/learn/renewables/" aria-label="了解台灣再生能源占比怎麼算"><Leaf size={17} />再生能源占比<b>{(green/total*100).toFixed(1)}%</b><ChevronDown className="side-chevron" size={16} /></a>
    <details className="all-sources">
      <summary>查看所有發電來源<ChevronDown /></summary>
      <table>
        <thead><tr><th>來源</th><th>發電量</th><th>占比</th><th>裝置容量</th></tr></thead>
        <tbody>{generation.map(g => <tr key={g.key}>
          <th><i style={{ background: color(g.key) }} />{g.label}</th>
          <td>{fmt(g.mw/10,unit)}</td><td>{g.share.toFixed(1)}%</td>
          <td>{fmt(g.capacityMw/10, unit)}</td>
        </tr>)}</tbody>
      </table>
      <p className="caption">單位為{unit}。包含儲能放電，未扣除充電負載。占比經四捨五入，總和可能不等於 100%。</p>
    </details>
  </section>;
}
