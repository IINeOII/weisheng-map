# ADR-0004：介面美化採用哪些開源設計技能與工具

- 狀態：採用（2026-12-01）
- 背景：要讓介面更好用、更好看，評估了 20 個開源專案。限制：不用打包工具（ADR-0001）、舊手機與慢網路、戶外強光、字型預算 150 KB（B9）、使用者是來找資源的（工作型畫面，不是行銷頁）。

## 採用

| 專案 | 用在哪裡 | 為什麼 |
|---|---|---|
| [google-labs-code/design.md](https://github.com/google-labs-code/design.md) | 根目錄 `DESIGN.md`；`check.mjs` 用它的 `lint()` | 設計數值有機器讀得懂的唯一來源，內建對比檢查；代理（Claude）改畫面前讀它就知道規則 |
| [adobe/leonardo](https://github.com/adobe/leonardo) | `scripts/palette.mjs`、`check.mjs` 的對比計算 | 依「要達到的對比度」產生顏色，色相不變只調明度。修正了 4 個類別當文字時不到 4.5:1 的問題 |
| [jakubkrehel/skills](https://github.com/jakubkrehel/skills) 的 better-accessibility／typography／colors／layout／ui／motion | 逐條對照 app.css；能自動擋的寫進 `check.mjs` | 每條規則都有「怎麼偵測、怎麼修」的對照表，最容易變成自動檢查 |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) 的 Operate 模式與 craft-floor | DESIGN.md 的定位與禁用清單 | 明確區分工作型畫面與行銷頁：熟悉、穩定優先，不加裝飾 |
| [emilkowalski/skills](https://github.com/emilkowalski/skills)、jakubkrehel better-motion | 按下縮 97%、展開淡入 160ms、只在滑鼠裝置加懸停 | 「看到的頻率決定要不要動」：常按的東西只給即時回饋，不做表演 |
| [lucide-icons/lucide](https://github.com/lucide-icons/lucide) | 已經在用（`icons.js`） | 一致的線條粗細 |
| [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp)、[ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) | 改用專案已有的 Playwright：`scripts/shots.mjs` 截 9 個畫面狀態 | 同樣能力，不必多裝東西；截圖用假資料，CI 也能跑 |

## 不採用

| 專案 | 原因 |
|---|---|
| tailwindcss、shadcn-ui、magicui、meta/astryx | 需要打包工具或 React；多出的 JS／CSS 會拖慢舊手機（ADR-0001） |
| Leonxlnx/taste-skill | 針對公司官網、行銷頁（照片、進場動畫），和工作型畫面方向相反 |
| nextlevelbuilder/ui-ux-pro-max-skill | 規則和上面重疊；風格與配色資料庫偏向一般產品，這裡已有明確的街頭指標風格 |
| VoltAgent/awesome-design-md | 其他品牌的 DESIGN.md 範例，只參考格式 |
| excalidraw、tldraw | 白板工具，不是介面元件；畫架構圖時可以用 |
| danielgatis/rembg | 去背工具；介面沒有照片 |
| anthropics/skills 的 frontend-design | 偏向新作品的美感方向；這裡是在既有設計上改善 |
| impeccable 的偵測程式 | 要下載並執行未經審查的二進位檔，在工作環境被擋；改用它的文字規則 |

## 這一輪的改動

- 對比：4 個類別文字色、焦點框（1.8 → 14:1）、輸入框外框（1.4 → 3.1:1）
- 可點範圍：選單按鈕 32 → 48px 寬（被圖層切換擠窄）、拉把 22 → 30px、類別按鈕可點範圍延伸
- 字：最小 12px、清單距離欄數字等寬、中文標題與段落換行（balance／pretty）
- 版面：dvh（網址列伸縮時不被切）、捲動不帶動背後地圖、類別列右邊淡出提示可滑
- 互動：按下回饋、展開淡入、只在滑鼠裝置懸停、提高對比模式、App 內地址與電話可長按複製
- 防回歸：check.mjs「設計」區段、按鈕大小測試（反向驗證過）
