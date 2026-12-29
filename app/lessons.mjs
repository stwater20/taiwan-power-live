export const origin = "https://power.sectools.tw";
export const siteName = "台灣電力觀測站";

export const lessons = [
  {
    slug: "reserve",
    mark: "Gauge",
    title: "備轉容量率怎麼算？",
    headline: "備轉容量率怎麼算？看懂台電供電燈號",
    description: "用台電當日尖峰預估實際算一次，分清楚供電使用率、備轉容量率與年度備用容量率。",
    section: "trend", back: "看備轉容量率趨勢",
    refs: [
      ["台電今日系統供需狀況", "https://data.gov.tw/dataset/162595"],
      ["台電每日尖峰備轉容量率", "https://data.gov.tw/dataset/25850"],
      ["立法院：備用容量與供電裕度", "https://www.ly.gov.tw/Pages/Detail.aspx?nodeid=43610&pid=191800"],
    ],
  },
  {
    slug: "electricity",
    mark: "PlugZap",
    title: "一度電可以用多久？",
    headline: "一度電可以用多久？瓦、瓩、MW 與度數換算",
    description: "用電風扇、吹風機和家電的瓦數試算耗電度數，了解帳單上的度和台灣即時用電量顯示的萬瓩有什麼差別。",
    section: "overview", back: "看台灣即時用電量",
    refs: [["台電月刊：一度電怎麼算", "https://service.taipower.com.tw/tpcjournal/TPMM/2023/732/files/basic-html/page44.html"]],
  },
  {
    slug: "regions",
    mark: "MapPin",
    title: "北部用電多，就會缺電嗎？",
    headline: "台灣哪一區用電最多？北中南東用電量與跨區供電",
    description: "比較北部、中部、南部、東部的用電量和發電量，理解電網如何調度，以及為什麼區域差額不能預測停電。",
    section: "regions", back: "比較四區發電與用電",
    refs: [["台電今日區域別用電情況與統計方式", "https://data.gov.tw/dataset/162596"]],
  },
  {
    slug: "renewables",
    mark: "Wind",
    title: "綠電占比為什麼一直變？",
    headline: "台灣再生能源占比怎麼看？太陽能、風力和水力發電",
    description: "用當下的機組出力解讀台灣發電結構，分辨太陽能、風力和水力的即時占比、裝置容量與全年發電量。",
    section: "generation", back: "看即時發電結構",
    refs: [["台電各機組發電量即時資訊", "https://data.gov.tw/dataset/8931"]],
  },
  {
    slug: "storage",
    mark: "Waves",
    title: "日月潭怎麼儲存電力？",
    headline: "日月潭怎麼儲存電力？抽蓄水力和電池的差別",
    description: "從日月潭和明潭水庫的高低差認識抽蓄水力，讀懂台灣儲能充放電功率、電量和可用時數。",
    section: "storage", back: "看儲能充放電",
    refs: [
      ["台電月刊：明潭抽蓄水力的運作", "https://service.taipower.com.tw/tpcjournal/TPMM/2023/723/files/basic-html/page11.html"],
      ["台電各機組發電量即時資訊", "https://data.gov.tw/dataset/8931"],
    ],
  },
];

/** @param {string} slug */
export const lessonPath = slug => "/learn/" + slug + "/";
