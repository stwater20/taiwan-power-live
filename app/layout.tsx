import type { Metadata, Viewport } from "next";
import "@fontsource/barlow/latin-400.css";
import "@fontsource/barlow/latin-500.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://power.sectools.tw"),
  title: "台灣電力觀測站｜即時用電量、發電量與備轉容量率",
  description:
    "查看台灣即時用電量、發電結構、供電燈號、區域供需與電池充放電，比較過去實績和未來一週備轉容量率。資料來源為台電開放資料。",
  keywords: [
    "台灣即時用電",
    "即時用電量",
    "備轉容量率",
    "台電備轉容量",
    "今天用電量",
  ],
  authors: [{ name: "SecTools.tw", url: "https://sectools.tw" }],
  alternates: { canonical: "/" },
  icons: {
    icon: "/icon.png",
    apple: "/icon.png",
  },
  openGraph: {
    type: "website",
    locale: "zh_TW",
    siteName: "台灣電力觀測站",
    title: "台灣電力觀測站｜用電量、發電量與備轉容量率",
    description: "查看台灣即時用電、發電結構與一週備轉容量率預測。",
    url: "/",
    images: [
      {
        url: "/coast.webp",
        width: 2172,
        height: 724,
        alt: "台灣電力觀測站｜用電量、發電量與備轉容量率",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "台灣電力觀測站｜用電量、發電量與備轉容量率",
    description: "查看台灣即時用電、發電結構與一週備轉容量率預測。",
    images: ["/coast.webp"],
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-TW">
      <head><link rel="preload" href="/coast.webp" as="image" /></head>
      <body>{children}</body>
    </html>
  );
}
