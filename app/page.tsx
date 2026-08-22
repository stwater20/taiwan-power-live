import { PowerDashboard } from "./power-dashboard";

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "台灣電力即時",
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Web",
    inLanguage: "zh-Hant-TW",
    description: "每 10 分鐘更新台灣即時用電量、使用率與備轉容量率。",
    url: "https://power.sectools.tw",
    isAccessibleForFree: true,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <PowerDashboard />
    </>
  );
}
