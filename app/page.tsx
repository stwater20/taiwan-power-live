import { PowerDashboard } from "./power-dashboard";
import snapshot from "../public/data/power.json";

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "台灣電力觀測站",
    alternateName: "台灣電力即時資訊",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    inLanguage: "zh-Hant-TW",
    description: "台灣即時用電量、區域供需、能源占比、儲能充放電與未來一週備轉容量預測。",
    url: "https://power.sectools.tw",
    isAccessibleForFree: true,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <PowerDashboard initial={snapshot} />
    </>
  );
}
