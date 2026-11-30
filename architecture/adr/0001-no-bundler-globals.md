# ADR-0001：不用打包工具，網頁程式以全域變數依序載入

- 狀態：沿用（2026-11-30 補記）
- 背景：使用者多半是舊手機、流量有限；擁有者用 Windows、不是全職工程師；GitHub Pages 直接發佈 `docs/`，Capacitor 直接包 `docs/`。
- 決定：`docs/js/*.js` 用 IIFE 掛到 `window`，`index.html` 依序載入（config → native → icons → categories → place-format → sources → machines → app）。Node 腳本用 `scripts/lib.mjs` 的 `loadBrowserScripts()` 在 vm 載入同一份檔案，所以「不碰畫面」的規則（分類、格式、狀態機、設定）只寫一次。
- 代價：沒有 import 檢查，載入順序寫錯只會在執行時壞。由 check.mjs（語法、快取清單）和瀏覽器測試把關。
- 什麼時候重新考慮：app.js 需要拆成多個彼此獨立的模組、或要引入第三方套件時，再評估 `<script type="module">`（不需打包，但要確認最低 Android WebView 版本）。見 progress.md 待確認事項。
