import type { Metadata } from "next";
import { origin, siteName } from "./lessons.mjs";

export const homeTitle = "台灣即時用電量、台電供電燈號與備轉容量率";
export const homeDescription = "查詢台灣今日用電量、尖峰時段、供電燈號與一週備轉容量率預測。比較北部、中部、南部、東部的用電與發電，查看太陽能、風力發電占比及電池、抽蓄水力充放電。資料來自台電。";

export function metadataFor(path: string, heading: string, description: string): Metadata {
  const title = heading + "｜" + siteName;
  const url = origin + path;
  const image = origin + "/coast.webp";
  return {
    title, description,
    alternates: { canonical: url },
    openGraph: {
      title, description, url, siteName,
      type: path === "/" ? "website" : "article",
      locale: "zh_TW",
      images: [{ url: image, width: 2172, height: 724, alt: "台灣海岸的風力發電機和輸電鐵塔" }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
export const publisher = { "@type": "Organization", name: "SecTools.tw", url: "https://sectools.tw/" };
export const taiwan = { "@type": "Place", name: "台灣" };

export function JsonLd({ items }: {items: object[]}) {
  const json = JSON.stringify({"@context": "https://schema.org", "@graph": items}).replaceAll("<", "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{__html: json}} />;
}
