import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://power.sectools.tw"),
  title: "台灣電力即時｜即時用電量、發電量與備轉容量率",
  description:
    "一眼看懂台灣現在用了多少電、供電使用率與今日預估備轉容量率。資料每 10 分鐘自台電開放資料更新。",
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
    siteName: "台灣電力即時",
    title: "台灣電力即時｜用電量、發電量與備轉容量率",
    description: "現在用了多少電？今天供電穩不穩？每 10 分鐘更新。",
    url: "/",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "台灣電力即時｜用電量、發電量與備轉容量率",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "台灣電力即時｜用電量、發電量與備轉容量率",
    description: "現在用了多少電？今天供電穩不穩？每 10 分鐘更新。",
    images: ["/og.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#f4f5f3",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-TW">
      <body>{children}</body>
    </html>
  );
}
