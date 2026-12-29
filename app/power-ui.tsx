import type snapshot from "../public/data/power.json";

export type Snapshot = typeof snapshot;
export type Unit = "萬瓩" | "MW";
export type PanelProps = { data: Snapshot; unit: Unit };

export function fmt(wan: number, unit: Unit) {
  const digits = unit === "萬瓩" ? 1 : 0;
  return (wan * (unit === "MW" ? 10 : 1)).toLocaleString("en-US", {
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  });
}

export const shortDate = (iso: string) => iso.slice(5, 10).replace("-", "/");
export const clock = (iso: string) => iso.slice(11, 16);
export const at = (iso: string) => shortDate(iso) + " " + clock(iso);

export function Switch({ label, options, selected, select }: {
  label: string; options: string[]; selected: string; select: (option: string) => void;
}) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {options.map(option => (
        <button key={option} aria-pressed={option === selected} onClick={() => select(option)}>
          {option}
        </button>
      ))}
    </div>
  );
}

export function download(name: string, rows: (number | string)[][]) {
  const csv = rows.map(row => row.map(field => '"' + String(field).replaceAll('"', '""') + '"').join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name + ".csv";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
