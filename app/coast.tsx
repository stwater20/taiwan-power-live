import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

function Turbine({ x, y, scale, speed, turn }: {
  x: number; y: number; scale: number; speed: number; turn: number;
}) {
  return <g transform={"translate(" + x + " " + y + ") scale(" + scale + ")"}>
    <path d="M-6 7 L-15 292 Q-3 296 20 289 L10 7 Z" fill="url(#column)" stroke="#255476" strokeWidth="1.3" />
    <path d="M-5 -9 Q9 -13 37 1 L36 16 Q26 19 0 12Z" fill="url(#column)" stroke="#367295" strokeWidth="1.2" />
    <g transform={"rotate(" + turn + ")"}>
      <g className="rotor" style={{ animationDuration: speed + "s" }}>
        {[0,120,240].map(angle => <g key={angle} transform={"rotate(" + angle + ")"}>
          <path d="M-6 -5 C-6 -33 -10 -44 -7 -68 Q0 -119 10 -181 Q12 -184 13 -176 L12 -64 Q12 -37 5 -6Z"
            fill="url(#blade)" stroke="#3e7288" strokeWidth="1.1" />
          <path d="M-3 -53 Q-1 -105 11 -178 L3 -58Z" fill="#fffbdf" opacity=".8" />
        </g>)}
      </g>
    </g>
    <circle r="13" fill="url(#joint)" stroke="#42718f" strokeWidth="1.5" />
  </g>;
}

export function Coast() {
  const layer = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const element = layer.current;
    if (!element || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute("data-away", !entry.isIntersecting);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <>
    <div ref={layer} className="seascape" data-paused={paused} aria-hidden="true">
      <svg viewBox="0 0 2172 724" preserveAspectRatio="none" focusable="false">
        <defs>
          <linearGradient id="column">
            <stop stopColor="#fff3cf" /><stop offset=".38" stopColor="#fffde9" />
            <stop offset=".58" stopColor="#bbd7df" /><stop offset="1" stopColor="#6398b0" />
          </linearGradient>
          <linearGradient id="blade">
            <stop stopColor="#ffedc5" /><stop offset=".52" stopColor="#fffef1" />
            <stop offset=".8" stopColor="#e5f2fa" /><stop offset="1" stopColor="#88acbb" />
          </linearGradient>
          <radialGradient id="joint" cx=".35" cy=".24" r=".8">
            <stop stopColor="#fffef1"/><stop offset=".6" stopColor="#eceddb"/><stop offset="1" stopColor="#60849d"/>
          </radialGradient>
        </defs>
        <image href="/coast-backdrop.webp" width="2172" height="724" />
        <g className="sea-glints" stroke="#fff" strokeLinecap="round" strokeWidth="3">
          <path d="M510 634h29m70 32h36m70-53h22m-53 15h35m-11 58h53m-216 3h33m57-75h18"/>
          <path d="M542 614h22m51 26h42m55 22h34m-86 38h32m-238-34h46" />
        </g>
        <Turbine x={973} y={500} scale={.32} speed={11} turn={17} />
        <Turbine x={1143} y={446} scale={.5} speed={14} turn={-12} />
        <Turbine x={1414} y={305} scale={1} speed={17} turn={23} />
      </svg>
    </div>
    <button type="button" className="wind-control" aria-label={paused ? "播放風場動畫" : "暫停風場動畫"}
      title={paused ? "播放動畫" : "暫停動畫"} onClick={() => setPaused(current => !current)}>
      {paused ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}
    </button>
  </>;
}

// Play each chart's introduction once, when the reader actually reaches it.
// Unobserved, server-rendered and reduced-motion views always show the final values.
export function useChartEntry() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const node = root.current;
    if (!node || !("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      node.classList.add("entered");
      watch.disconnect();
    }, { threshold: .08 });
    watch.observe(node);
    return () => watch.disconnect();
  }, []);
  return root;
}
