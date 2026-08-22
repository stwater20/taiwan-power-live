# 台灣電力即時

「台灣電力即時」把台電每 10 分鐘更新的資料，整理成易讀的即時用電、區域供需、發電來源、備轉容量與儲能資訊。

## 資料來源

- 台灣電力公司今日系統供需狀況
- 台灣電力公司今日區域別用電情況
- 台灣電力公司各機組發電量即時資訊
- 政府資料開放授權條款第 1 版
- 原始資料：https://data.gov.tw/dataset/162595、https://data.gov.tw/dataset/162596、https://data.gov.tw/dataset/8931

## 本機開發

```bash
npm ci
npm run update-data
npm run dev
```

正式驗證：

```bash
npm run lint
npm test
```

## GitHub Pages

`.github/workflows/deploy-pages.yml` 會在推送到 `main`、手動執行，以及每 10 分鐘排程時：

1. 取回台電最新資料。
2. 延續當日觀測資料，建立用電軌跡。
3. 建置網站並部署到 GitHub Pages。

正式網域預設為 `power.sectools.tw`。DNS 的 CNAME 需指向 `stwater20.github.io`。
