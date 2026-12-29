import snapshot from "../public/data/power.json";
import { PowerDashboard } from "./power-dashboard";
import { origin, siteName } from "./lessons.mjs";
import { homeDescription, homeTitle, JsonLd, metadataFor, publisher, taiwan } from "./seo";

export const metadata = metadataFor("/", homeTitle, homeDescription);

export default function Home() {
  const url = origin + "/";
  const site = { "@id": url + "#website" };
  return <>
    <link rel="preload" href="/coast-backdrop.webp" as="image" />
    <JsonLd items={[
      { ...site, "@type": "WebSite", name: siteName, alternateName: "台灣電力即時資訊",
        url, inLanguage: "zh-Hant-TW", publisher },
      { "@type": "WebPage", "@id": url + "#page", isPartOf: site, url, name: homeTitle,
        inLanguage: "zh-Hant-TW", spatialCoverage: taiwan, description: homeDescription,
        dateModified: snapshot.publishedAt, mainEntity: { "@id": url + "#dashboard" } },
      { "@type": "WebApplication", "@id": url + "#dashboard", name: siteName,
        applicationCategory: "UtilitiesApplication", operatingSystem: "Web", areaServed: taiwan,
        inLanguage: "zh-Hant-TW", description: homeDescription, url, isAccessibleForFree: true,
        isBasedOn: ["162595","162596","8931","25850","33462"].map(id => "https://data.gov.tw/dataset/" + id) },
    ]}/>
    <PowerDashboard initial={snapshot} />
  </>;
}
