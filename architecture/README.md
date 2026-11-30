# 架構地圖

給要改程式的人（包括 Claude）：先看這頁知道「每件事在哪裡決定」，再動手。
進度與待辦在 [`progress.md`](progress.md)，重大決定的理由在 [`adr/`](adr/)。

## 一張圖看懂

```
                 每週建置（GitHub Actions build-data / pages）
Geofabrik 台灣.pbf ─ extract-osm.py ─┐
政府開放資料（gov-datasets.mjs）─────┼─ import-gov.mjs ─┐
合作團體（sources/partners.csv）─────┘                  ├─ build-tiles.mjs ─→ docs/data/osm/{index,coverage}.json
                                                        │                     docs/data/osm/{free,cheap}/格子.json
categories.js（分類）  place-format.js（格式、格子）────┘

                 使用者打開網頁或 App（docs/，Capacitor 包成 App）
config → native → icons → categories → place-format → sources → machines → app
                                                       │
            Supabase 或 data/places.json（群眾回報、贊助）┘
```

腳本和網頁共用 `docs/js/` 裡的「不碰畫面」檔案：Node 用 `scripts/lib.mjs` 的 `loadBrowserScripts()` 在 vm 裡載入（[ADR-0001](adr/0001-no-bundler-globals.md)）。

## 每件事在哪裡決定（單一來源）

| 事情 | 唯一來源 | 誰在用 | 怎麼擋住第二份 |
|---|---|---|---|
| 圖層、類別、OSM 分類規則、是否可放廣告的圖層 | `docs/js/categories.js` | build-tiles、coverage、partners、app | check.mjs「單一來源」擋手寫圖層清單 |
| 會讓人受傷的名稱（婦女、家暴庇護） | `categories.js` 的 `SENSITIVE_NAME` | OSM 分類、gov-datasets | gov／data 測試 |
| 精簡格式、格子大小與計算、確認日期多久算舊 | `docs/js/place-format.js` | build-tiles、import-gov、sources、coverage、check、app | check.mjs「單一來源」；格式往返測試（[ADR-0002](adr/0002-place-format.md)） |
| 能不能放廣告 | `app.js` 的 `adsAllowed()` | 地點清單 | App 模式測試（C3） |
| 顏色、字級、圓角、按鈕大小、動畫（含理由） | `DESIGN.md`（Google DESIGN.md 格式） | `app.css` 的 `:root` 變數 | check.mjs「設計」：比對數值、量對比、擋太小的字與單邊色條；按鈕大小測試 |
| App 與網頁的差異 | `docs/js/native.js` | app.js 只問 `Native.isApp`／`platform` | CLAUDE.md 規則 10 |
| 畫面狀態（面板、載入、定位） | `docs/js/machines.js` | app.js 只送事件 | check.mjs 狀態機檢查；`STATE_MACHINES.md` 自動產生 |
| 離線快取清單 | `docs/sw.js` 的 SHELL | Service Worker | check.mjs 比對 index.html |
| 政府資料集與對應規則 | `scripts/gov-datasets.mjs` | import-gov、probe-gov | 每個資料集要有測試檔（check 提醒） |
| 合作資源表欄位 | `scripts/partners.mjs` | add-partners、import-gov、check | partners 測試；check 擋不公開地址（C23） |
| 預設區域範圍 | `scripts/areas.mjs` | build-tiles、coverage | — |
| 套件 ID | `capacitor.config.json`，改用 `set-app-id.mjs` | Android、iOS | check.mjs 比對 |
| 外部限制 | `CONSTRAINTS.md` | 全部 | release-check.mjs |

## 狀態由誰擁有

| 狀態 | 擁有者 | 說明 |
|---|---|---|
| 目前圖層、已載入地點、使用者位置、篩選 | `app.js` 的 `state` | 只有 app.js 改 |
| 面板／載入／定位 | `machines.js` 的三個狀態機 | 寫在 `<body data-sheet/data-load/data-locate>`，測試和代理可讀 |
| 地點格子快取 | `sources.js`（記憶體＋localStorage） | 依 `index.generatedAt` 區分版本 |
| 網址 `#free`／`#cheap`／`#support`／`#partner`／`#about` | `app.js` 的 `setLayer` 與 `LINKABLE_MODALS` | 回報、意見回饋不能從網址開 |

## 已知偏離與處理狀態

見 [`progress.md`](progress.md) 的任務池；已處理的有提交紀錄和防回歸檢查。
