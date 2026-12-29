"use client";

import { useState } from "react";

const appliances = [
  { label: "電風扇", watts: 50, minutes: 480 },
  { label: "吹風機", watts: 1200, minutes: 10 },
  { label: "電鍋", watts: 800, minutes: 30 },
];

export function Calculator() {
  const [watts, setWatts] = useState("50");
  const [minutes, setMinutes] = useState("480");
  const valid = [+watts, +minutes].every(n => Number.isFinite(n) && n > 0) && +watts <= 100000 && +minutes <= 1440;
  const kwh = +watts * +minutes / 60000;
  const degrees = (value: number) => value < .001 ? "不到 0.001" : value.toLocaleString("zh-TW",{ maximumFractionDigits: 3 });
  return <div className="experiment">
    <h2>家電耗電試算</h2>
    <div className="presets">
      {appliances.map(preset => <button key={preset.label} type="button"
        aria-pressed={+watts === preset.watts && +minutes === preset.minutes}
        onClick={() => { setWatts(String(preset.watts)); setMinutes(String(preset.minutes)); }}>
        {preset.label}</button>)}
    </div>
    <div className="inputs">
      <label>平均功率（瓦）<input type="number" inputMode="decimal" min="0.01" max="100000" step="any"
        value={watts} onChange={e => setWatts(e.target.value)} /></label>
      <label>每天使用（分鐘）<input type="number" inputMode="decimal" min="0.01" max="1440" step="any"
        value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
    </div>
    <output aria-live="polite">{valid ? <>
      每天約 <b>{degrees(kwh)} 度</b>，30 天約 <b>{degrees(kwh*30)} 度</b>
    </> : "請輸入大於零的數字，功率上限 100,000 瓦，每天最多 1,440 分鐘。"}</output>
    <p>範例瓦數僅供試算。電器會隨運轉模式改變功率，請以實測平均功率估算。</p>
  </div>;
}
