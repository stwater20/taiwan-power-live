# 台灣電力觀測站

[power.sectools.tw](https://power.sectools.tw/) 是以台電開放資料製作的繁體中文電力查詢工具。提供用電、供電燈號、備轉預估、發電來源、區域比較、儲能充放電、趨勢圖與 CSV。另有五篇電力教室文章與家電耗電試算，建置時同步輸出靜態文章與 sitemap。

## 資料

取用台灣電力公司[系統供需](https://data.gov.tw/dataset/162595)、[區域別用電](https://data.gov.tw/dataset/162596)、[各機組發電量](https://data.gov.tw/dataset/8931)、[每日尖峰備轉容量](https://data.gov.tw/dataset/25850) 及[未來一週預測](https://data.gov.tw/dataset/33462)。適用[政府資料開放授權條款第 1 版](https://data.gov.tw/license)。

依台電發布時間（UTC+8）去重觀測。個別類型有官方小計時只採小計，再合併民營與台電同類型的電源。總發電量未扣儲能充電；儲能功率不能用來推算剩餘電量。用電圖缺測超過 20 分鐘時不連線。每日備轉實績保留最近 30 筆，首頁顯示 7 筆，CSV 可取得全部保留值。

## 本機

使用 Node.js 22.13 以上。依序執行 `npm ci`、`npm run update-data` 及 `npm run dev`。執行 `npm test` 會建置靜態站、檢查資料整理和實際 HTML，輸出至 `dist/client`。另可執行 `npm run lint` 及 `npx tsc --noEmit --incremental false`。

## 發布

Cloudflare 將 power 以 DNS only CNAME 指向 stwater20.github.io，GitHub Pages 使用 GitHub Actions 部署。推送 main、手動觸發，或每小時第 6、16、26、36、46、56 分鐘排程執行。GitHub 的排程可能延遲或略過，網站以台電時間標示，超過 30 分鐘會提示延遲。公開專案長期無活動時請確認 Actions 仍啟用。

更新失敗時保留已上線版本。僅推送改版遇到台電連線逾時，且最新快照的系統、發電與四區資料皆在 30 分鐘內時，才可沿用原快照繼續測試與發布；保留原始時間並在 Actions 標示警告。快取與專案內的快照分開還原，擇新延續。跨日後第一次成功排程將通過測試的快照寫回 public/data/power.json 作為下次的還原基準。只有該獨立備份工作能寫入儲存庫。若分支保護禁止寫入，不影響已完成的 Pages 部署。

[風場插畫與製作紀錄](docs/coast-art.md)
