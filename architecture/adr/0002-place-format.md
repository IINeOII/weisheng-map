# ADR-0002：地點資料格式只定義在 docs/js/place-format.js

- 狀態：採用（2026-11-30）
- 背景：格子檔的精簡格式（i/a/o/c…）由 build-tiles 和 import-gov 各自手寫、由 sources.js 解讀；格子計算寫了 3 份（build-tiles、sources、coverage）；「60 天算舊」寫了 4 份（app.js 兩處、check.mjs、匯入報告）。改一個欄位要記得改 3–4 個地方，漏改不會報錯，只會讓 App 顯示空白。
- 考慮過的做法：
  1. 只寫文件說明格式 → 沒有東西擋住漂移，否決。
  2. 用 JSON Schema 驗證輸出 → 能抓欄位錯，但寫入、讀取仍是兩份程式，否決。
  3. 一個共用的瀏覽器檔，建置端 `encode()`、讀取端 `decode()`，格子與天數也放在一起 → 採用。成本：多一個 2 KB 的腳本請求（已加入離線快取）。
- 決定：`PlaceFormat` 提供 `KEYS`、`encode`、`decode`、`osmRef`、`govRef`、`CELL`、`cellKey`、`cellsIn`、`STALE_DAYS`、`ageDays`、`isStale`。
- 驗證：改動前後用測試資料逐筆比對政府資料匯入結果、格子檔、App 讀出的地點物件、覆蓋率報告，全部相同（欄位順序不同，內容相同）。
- 防回歸：`tests/data.spec.mjs`「地點格式」往返測試；`check.mjs`「單一來源」擋下另外手寫的格式、格子計算、天數計算、圖層清單（已把舊程式放回去確認會失敗）。
- 刻意不合併：自有資料（Supabase／places.json）的 `normalizeOwn()` 留在 sources.js。它轉換的是另一個外部格式（有價格、贊助到期日），只是輸出同樣的地點物件形狀（`Place`，型別說明寫在 place-format.js）。
