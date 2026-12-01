---
version: alpha
name: 維生地圖
description: 台灣街頭指標風格的資源地圖。給手頭緊的人和社工、志工，在戶外、用舊手機、流量有限時也看得清楚、按得到。
colors:
  primary: "{colors.navy}"
  navy: "#1B2A41"
  navy-2: "#2C3E5C"
  navy-muted: "#B9C3D3"
  jade: "#0B7A5C"
  jade-tint: "#E2F3EC"
  amber: "#F2B705"
  amber-deep: "#8A6400"
  amber-tint: "#FFF4CC"
  mist: "#EEF1F4"
  line: "#D6DCE4"
  line-strong: "#8993A1"
  muted: "#5B6779"
  paper: "#FFFFFF"
  danger: "#C92A2A"
typography:
  t-xs:
    fontFamily: system-ui
    fontSize: 0.8125rem
    fontWeight: 700
    lineHeight: 1.5
  t-sm:
    fontFamily: system-ui
    fontSize: 0.9375rem
    lineHeight: 1.5
  t-md:
    fontFamily: system-ui
    fontSize: 1.0625rem
    lineHeight: 1.5
  t-lg:
    fontFamily: system-ui
    fontSize: 1.3125rem
    fontWeight: 800
    lineHeight: 1.25
  t-xl:
    fontFamily: system-ui
    fontSize: 1.75rem
    fontWeight: 800
    lineHeight: 1.2
  distance:
    fontFamily: Barlow Condensed
    fontSize: 2.75rem
    fontWeight: 700
    lineHeight: 1
rounded:
  sign: 10px
  sheet: 22px
spacing:
  peek-h: 104px
  chips-h: 52px
  top-h: 64px
components:
  route-free-button:
    backgroundColor: "{colors.jade}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sign}"
    height: 52px
  route-cheap-button:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sign}"
    height: 52px
  quiet-button:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sign}"
    height: 52px
  top-bar:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.paper}"
    height: 64px
  top-bar-idle-tab:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.navy-muted}"
  body-text:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    typography: "{typography.t-md}"
  secondary-text:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.muted}"
    typography: "{typography.t-sm}"
  secondary-text-on-mist:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.muted}"
  secondary-text-on-tint:
    backgroundColor: "{colors.jade-tint}"
    textColor: "{colors.muted}"
  cheap-text-link:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.amber-deep}"
  free-text-link:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.jade}"
  stale-warning:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.danger}"
  deal-times:
    backgroundColor: "{colors.jade-tint}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sign}"
  sponsored-tag:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.navy}"
  sponsored-plate:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.amber}"
  house-promo:
    backgroundColor: "{colors.amber-tint}"
    textColor: "{colors.navy}"
  bottom-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sheet}"
  input-field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy}"
    rounded: "{rounded.sign}"
  divider:
    backgroundColor: "{colors.line}"
  chip-row:
    backgroundColor: "{colors.paper}"
    height: 52px
  peek:
    height: "{spacing.peek-h}"
  top-bar-height:
    height: "{spacing.top-h}"
  chips-height:
    height: "{spacing.chips-h}"
  map-border:
    backgroundColor: "{colors.navy-2}"
  input-border:
    backgroundColor: "{colors.line-strong}"
---

# 維生地圖 DESIGN.md

數值的唯一來源是上面的區塊；`docs/css/app.css` 的 `:root` 變數要和它一模一樣，`npm run check` 會比對，也會量每一組文字與底色的對比。類別顏色（食物、飲水……）在 `docs/js/categories.js`，同樣由 check 量對比。

## Overview

**這是一個工作用的畫面（impeccable 的 Operate 模式）**：使用者是來找東西的，不是來看設計的。設計要做到的是「一眼看懂、一按就中、太陽底下也看得清」。

- **概念**：台灣街頭的指標與路線標誌。上方藍黑色像路牌底，兩個圖層是兩條路線色：免費資源是綠（jade），平價好物是號誌黃（amber）。上方列下緣的色帶告訴使用者現在在哪一張地圖。
- **招牌元素**：收合時的「最近地點指標牌」：左邊類別色帶、大字店名、右邊大號距離數字，像路口的方向指標。這是整個介面最重要的一塊，任何改動都要先在這裡看效果。
- **使用情境決定一切**：戶外強光、舊的中低階 Android、流量有限、單手操作、可能很累或很急。所以：淺色介面、高對比、大字距離、大按鈕、沒有網頁字型（中文用手機內建字型，B9）、動畫極少。

## Colors

- **navy（#1B2A41）**：文字和上方列。白底上 14:1。
- **navy-muted（#B9C3D3）**：藍黑底上的次要文字（沒選到的圖層、推廣位說明）。
- **jade（#0B7A5C）／amber（#F2B705）**：兩條路線色，只用在「目前圖層」「主要按鈕」「選取狀態」，不拿來裝飾。amber 太淺，當文字一律用 **amber-deep（#8A6400）**，在 amber 上的字用 navy。
- **muted（#5B6779）**：次要文字。白底 5.7:1、mist 底 5.1:1。
- **line（#D6DCE4）**：只當分隔線。**line-strong（#8993A1）**：輸入框、選項框等「要靠邊框才認得出來」的元件（白底 3.1:1，WCAG 1.4.11）。
- **焦點框**：白底上用 navy，藍黑色上方列裡用 amber。號誌黃在白底只有 1.8:1，鍵盤或切換裝置的使用者會看不到。
- **類別顏色**（categories.js）：`color` 是標誌底色，上面放白色圖示，要 ≥3:1；當文字用（「食物」「飲水」小標）時用 `ink`。白底不到 4.5:1 的類別才需要 `ink`，用 `node scripts/palette.mjs 色碼` 依對比度產生（Adobe Leonardo，色相不變只調明度）。
- 使用者在系統開啟「提高對比」時，muted 和分隔線自動加深。

## Typography

- **中文用手機內建字型**（PingFang TC、Noto Sans TC、微軟正黑體）。網頁中文字型要下載約 2.8 MB，會拖住地圖（B9）。check 有 150 KB 字型預算。
- **數字用 Barlow Condensed**（約 20 KB）：距離是決定「要不要走過去」的關鍵資訊，用窄體大字。清單右邊的距離欄和類別數量開等寬數字（tabular-nums）讓位數對齊；單獨的大距離數字保留原本比例，才像路牌。
- 字級比例約 1.25，從 13px 到 28px 五級。**最小 12px**（check 會擋），輸入框至少 16px（避免 iOS 自動放大）。
- 標題 `text-wrap: balance`、段落 `text-wrap: pretty`：中文長句不會在最後一行只剩一個字。

## Layout

- 手機：上方列（64px）＋類別列（52px）固定，地圖佔滿中間，下方面板從底部拉起。桌機（≥900px）面板浮在左下。
- 浮動按鈕的位置由 ResizeObserver 量面板高度決定，不寫死（B6）。
- 高度一律先寫 `vh` 再寫 `dvh`：手機瀏覽器網址列伸縮時，面板和對話框不會被切掉；舊瀏覽器不認得 dvh 時退回 vh。
- 類別列可以左右滑，右邊有淡出提示還有更多。

## Elevation & Depth

- 只有三層：地圖（底）、浮動元件（面板、按鈕、提示）、對話框（加半透明藍黑遮罩）。
- 陰影一律帶向下位移和柔和模糊，顏色用 navy 的透明度，不用純黑。

## Shapes

- 標誌牌圓角 10px（sign），面板與對話框 22px（sheet）。地點標記是圓角方牌加下方尖角，像路邊的指示牌。
- 卡片、資訊框用整圈細框或淡色底，不用「一邊粗色條」（impeccable 的禁用清單）。指標牌左邊的類別色帶是獨立元素，是招牌，不是框線。

## Motion & Micro-interaction

- **按下就有回饋**：按鈕、類別、浮動按鈕按下時縮到 97%（120ms）。舊手機反應慢，這讓人知道「有按到」，不會連按。
- **展開才有動畫**：清單、詳細資料、對話框打開時從下方淡入（160–200ms）。狀態切換以外不做任何動畫，不做進場秀。
- 懸停效果只在有滑鼠的裝置（`@media (hover: hover)`），手機上不會「黏住」。
- 系統設定「減少動態效果」時，所有轉場和動畫都關掉。

## Voice & Content Strategy

- 用使用者的話：「走路導航」「回到附近」「收合」，不用「詳細資訊」「返回」這種系統語言。
- 錯誤和空狀態說清楚原因和下一步（載入中、載入失敗、這附近真的沒有，三種不同說法，B11）。
- 不出現 JSON、程式術語；不用驚嘆號催促；免費資源不出現任何廣告字眼。

## Components

- **路線按鈕**（route-free-button／route-cheap-button）：主要動作，一個畫面只有一個，高 52px。
- **次要按鈕**（quiet-button）：mist 底。
- **類別篩選**：高 40px，可點範圍上下延伸到 52px，左右剛好接到隔壁不重疊。按下的類別有類別色邊框與淡底，沒按下的圖示變灰（顏色以外還有第二個提示）。
- **輸入框**：line-strong 邊框、17px 字，聚焦時邊框變路線色加外光圈。
- **贊助**：藍黑底黃字的標誌加「贊助」標籤，永遠和一般地點分得出來，只出現在平價圖層。

## Do's and Don'ts

- **Do**：改顏色先跑 `npm run check`（量對比）；改版面先跑 `node scripts/shots.mjs 前`、改完 `node scripts/shots.mjs 後`，逐張比較九個畫面狀態。
- **Do**：每個可點的東西至少 44×44px（類別列例外：40px 加延伸可點範圍）。
- **Don't**：用網頁字型、漸層文字、玻璃模糊、裝飾用動畫、emoji 當圖示（一律用 Lucide 圖示）。
- **Don't**：用顏色當唯一的區別（選取狀態要有邊框、圖示或文字）。
- **Don't**：在免費資源圖層放任何廣告或推廣（CLAUDE.md）。
- **Don't**：引入 Tailwind、React 元件庫或動畫套件。這個專案不用打包工具（architecture/adr/0001），每多 1 KB 都是舊手機使用者的等待時間。
