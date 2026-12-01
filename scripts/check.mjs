#!/usr/bin/env node
/**
 * 靜態檢查：不用開瀏覽器，幾秒內抓出「會默默壞掉」的錯誤。
 * 每一項都對應過去真的發生過、或差點發生的問題（見 CLAUDE.md 覆盤）。
 * 用法：npm run check
 */
import vm from "node:vm";
import fs from "node:fs";
import { read, exists, p, loadBrowserScripts, ok, fail, warn, section, finish } from "./lib.mjs";
import { parseCsv, pickCoords } from "./gov-lib.mjs";
import { DATASETS } from "./gov-datasets.mjs";
import { lint } from "@google/design.md/linter";
import { ratio } from "./palette.mjs";

// 1. JavaScript 語法
section("JavaScript 語法");
for (const f of fs.readdirSync(p("docs/js")).filter((n) => n.endsWith(".js"))) {
  try { new vm.Script(read("docs/js/" + f), { filename: f }); ok(f); }
  catch (e) { fail(`${f}：${e.message}`); }
}

// 2. 圖示：程式裡用到的名稱都要存在，否則會顯示空白而不會報錯 [B5 類]
section("圖示名稱");
const w = loadBrowserScripts("docs/js/icons.js", "docs/js/categories.js", "docs/js/place-format.js");
const PF = w.PlaceFormat;
// 圖示不存在時 icon() 會回傳空的 <svg></svg>，所以看裡面有沒有內容
const probe = (name) => /<svg[^>]*>\s*<\w/.test(w.icon(name));
const used = new Set();
const grab = (text, re) => { for (const m of text.matchAll(re)) used.add(m[1]); };
for (const f of ["docs/js/app.js", "docs/js/native.js"]) grab(read(f), /\bic\(\s*"([a-z0-9-]+)"/g);
grab(read("docs/index.html"), /data-icon="([a-z0-9-]+)"/g);
for (const layer of Object.values(w.LAYERS)) { used.add(layer.icon); for (const c of layer.categories) used.add(c.icon); }
const missing = [...used].filter((n) => !probe(n));
missing.length ? fail("找不到這些圖示：" + missing.join("、")) : ok(`${used.size} 個圖示都存在`);
const nested = [...used].filter((n) => (w.icon(n).match(/<svg/g) || []).length > 1);
nested.length ? fail("這些圖示有巢狀的 <svg>，會吞掉後面的文字 [B5]：" + nested.join("、")) : ok("沒有巢狀 <svg>");

// 3. 離線快取清單：漏掉檔案會讓離線功能整個失效，而且不會有任何錯誤訊息
section("離線快取清單（sw.js）");
const sw = read("docs/sw.js");
const shell = JSON.parse("[" + sw.match(/const SHELL = \[([\s\S]*?)\];/)[1].replace(/,\s*$/, "") + "]");
const missingFiles = shell.filter((f) => f !== "./" && !exists("docs/" + f));
missingFiles.length ? fail("清單裡的檔案不存在：" + missingFiles.join("、")) : ok(`清單 ${shell.length} 個檔案都存在`);
const html = read("docs/index.html");
const local = [...html.matchAll(/(?:src|href)="((?!https?:|#|data:)[^"]+\.(?:js|css|webmanifest|svg|png))"/g)].map((m) => m[1]);
const notCached = local.filter((f) => !shell.includes(f));
notCached.length ? fail("index.html 用到但沒放進離線快取：" + notCached.join("、") + "（請加進 sw.js 的 SHELL，並把 VERSION 加一）") : ok("index.html 引用的檔案都在快取清單裡");

// 4. 資料檔格式
section("資料檔");
const validCats = Object.fromEntries(Object.entries(w.LAYERS).map(([id, l]) => [id, new Set(l.categories.map((c) => c.id))]));
for (const f of ["docs/data/places.json", "docs/data/chain-discounts.json", "docs/manifest.webmanifest", "capacitor.config.json"]) {
  try { JSON.parse(read(f)); ok(f + " 格式正確"); } catch (e) { fail(`${f}：${e.message}`); }
}
const places = JSON.parse(read("docs/data/places.json"));
places.forEach((x, i) => {
  const where = `places.json 第 ${i + 1} 筆（${x.name || "沒有名稱"}）`;
  if (!validCats[x.layer]) fail(`${where}：layer 必須是 free 或 cheap`);
  else if (!validCats[x.layer].has(x.category)) fail(`${where}：${x.layer} 圖層沒有「${x.category}」這個類別`);
  if (!(x.lat >= -90 && x.lat <= 90 && x.lng >= -180 && x.lng <= 180)) fail(`${where}：座標不合理`);
  if (x.status && !["pending", "approved", "rejected"].includes(x.status)) fail(`${where}：status 不正確`);
  if (x.sponsored && !x.sponsor_until) warn(`${where}：贊助沒有到期日`);
});
if (places.length) ok(`places.json ${places.length} 筆已檢查`);
const chains = JSON.parse(read("docs/data/chain-discounts.json"));
const age = PF.ageDays(chains.lastChecked);
age > 120 ? warn(`超商惜食時段已經 ${age} 天沒確認，請重新查證後更新 lastChecked`) : ok(`超商惜食時段 ${age} 天前確認`);

// 政府資料：資料集編號不重複、每個都有測試檔；人工座標要在台灣範圍內（填錯經緯度順序也會擋下）
const ids = DATASETS.map((d) => d.id);
new Set(ids).size === ids.length ? ok(`政府資料集 ${ids.length} 個，編號不重複`) : fail("gov-datasets.mjs 有重複的資料集編號");
const fixtureDirs = fs.readdirSync(p("tests/fixtures")).filter((d) => d.startsWith("gov"));
const noFixture = ids.filter((id) => !fixtureDirs.some((d) => ["csv", "json"].some((x) => exists(`tests/fixtures/${d}/${id}.${x}`))));
// 測試檔不是每個都必須有，但沒有的要知道（新增資料集的流程見 SOP.md）
noFixture.length ? warn(`這些政府資料集沒有測試檔（tests/fixtures/gov*）：${noFixture.join("、")}`) : ok("每個政府資料集都有測試檔");
const manual = parseCsv(read("sources/coords.csv"));
const badRows = manual.filter((r) => {
  const c = pickCoords({ 緯度: r["緯度"], 經度: r["經度"] });
  return !r["地址"] || !c || c[0] !== +r["緯度"];
});
badRows.length ? fail(`sources/coords.csv 有 ${badRows.length} 筆地址空白、座標不在台灣或經緯度順序寫反：${badRows.map((r) => r["地址"]).join("、")}`)
  : ok(`sources/coords.csv ${manual.length} 筆人工座標格式正確`);

// 字型預算：首頁連結的網頁字型加起來不能太大（B9：中文網頁字型 2.8 MB 拖慢整個首次載入）
{
  const FONT_BUDGET = 150 * 1024;
  let total = 0;
  for (const [, href] of read("docs/index.html").matchAll(/<link[^>]+href="(vendor\/fonts\/[^"]+\.css)"/g)) {
    const dir = href.replace(/[^/]+$/, "");
    for (const [, f] of read(`docs/${href}`).matchAll(/url\(\.?\/?([^)]+\.woff2?)\)/g)) total += fs.statSync(p(`docs/${dir}${f}`)).size;
  }
  total <= FONT_BUDGET ? ok(`首頁網頁字型共 ${Math.round(total / 1024)} KB（上限 ${FONT_BUDGET / 1024} KB）`)
    : fail(`首頁網頁字型共 ${Math.round(total / 1024)} KB，超過 ${FONT_BUDGET / 1024} KB：中文請用手機內建字型（CLAUDE.md B9）`);
}

// 合作團體資料（sources/partners.csv）：公開倉庫，不能有不公開的地址或備註；每列都要能上地圖；太久沒確認要提醒（天數見 place-format.js）
section("合作團體資料");
{
  const { readPartners, mapPartnerRow, leaks } = await import("./partners.mjs");
  const file = p("sources/partners.csv");
  if (!exists("sources/partners.csv")) ok("還沒有合作團體資料（sources/partners.csv）");
  else {
    const parsed = readPartners(file);
    parsed.problems.forEach((x) => fail(`sources/partners.csv：${x}`));
    leaks(parsed).forEach((x) => fail(`sources/partners.csv：${x}`));
    const bad = parsed.rows.map((r) => [r, mapPartnerRow(r)]).filter(([, m]) => !m.ok && m.why !== "地址不公開");
    bad.forEach(([r, m]) => fail(`sources/partners.csv「${r["地點名稱"] || "沒有名稱"}」：${m.why}`));
    const stale = {};
    for (const r of parsed.rows) {
      const m = mapPartnerRow(r);
      if (m.ok && PF.isStale(PF.ageDays(m.place.verified))) stale[m.place.org] = (stale[m.place.org] || 0) + 1;
    }
    Object.entries(stale).forEach(([org, n]) => warn(`${org} 有 ${n} 筆超過 ${PF.STALE_DAYS} 天沒確認：請聯絡團體確認後更新確認日期`));
    if (!bad.length && !parsed.problems.length) ok(`sources/partners.csv ${parsed.rows.length} 筆已檢查`);
  }
}

// 狀態機（docs/js/machines.js）：打錯的事件名稱在執行時只會「沒反應」，不會報錯，所以在這裡擋
section("狀態機");
{
  const { problems, docIsCurrent } = await import("./machines.mjs");
  const list = problems();
  list.length ? list.forEach(fail) : ok(`${Object.keys(loadBrowserScripts("docs/js/machines.js").MACHINES).length} 個狀態機：目標狀態都存在、都走得到、app.js 送的事件都有人處理`);
  docIsCurrent() ? ok("STATE_MACHINES.md 是最新的") : fail("STATE_MACHINES.md 不是最新的：執行 node scripts/machines.mjs 更新");
}

// 地點資料格式只定義在 docs/js/place-format.js：精簡格式、格子、確認日期的天數以前各寫了 3 份（架構紀錄 ADR-0002）
section("單一來源：地點格式、天數、格子、圖層");
{
  const RULES = [
    [/\b864e5\b|\b86400000\b/, "自己算天數：請用 PlaceFormat.ageDays()"],
    [/Math\.floor\([^)]*\/\s*(?:index\.)?cell\b/i, "自己算格子：請用 PlaceFormat.cellKey()／cellsIn()"],
    [/\ba:\s*[^,]+,\s*o:\s*[^,]+,\s*c:/, "手寫精簡格式：請用 PlaceFormat.encode()"],
    [/\.i\[0\]\s*===/, "自己解讀精簡格式的編號：請用 PlaceFormat.decode()"],
    [/\[\s*"free",\s*"cheap"\s*\]|free:\s*(?:new Map\(\)|\{\}),\s*cheap:/, "手寫圖層清單：請用 Object.keys(LAYERS)（圖層只定義在 categories.js）"],
  ];
  const files = [...fs.readdirSync(p("docs/js")).map((f) => "docs/js/" + f), ...fs.readdirSync(p("scripts")).map((f) => "scripts/" + f)]
    .filter((f) => /\.m?js$/.test(f) && !/place-format\.js$|check\.mjs$/.test(f));
  const hits = [];
  for (const f of files) read(f).split("\n").forEach((line, n) => {
    for (const [re, why] of RULES) if (re.test(line)) hits.push(`${f}:${n + 1} ${why}`);
  });
  hits.length ? hits.forEach(fail) : ok(`${files.length} 個檔案都用 place-format.js，沒有另外一份格式、天數、格子計算或圖層清單`);
}

// 5. CSS 防呆
section("CSS");
/\[hidden\]\s*\{\s*display:\s*none\s*!important/.test(read("docs/css/app.css"))
  ? ok("有 [hidden] 防護規則") : fail("app.css 少了 [hidden] { display: none !important; }，隱藏的對話框會擋住整個畫面 [B1]");

// 視覺設計：DESIGN.md 是數值的唯一來源，app.css 要一致；戶外看得清楚靠對比，所以每組顏色都量
section("設計（DESIGN.md）");
{
  const css = read("docs/css/app.css");
  const report = lint(read("DESIGN.md"));
  for (const f of report.findings) {
    if (f.severity === "error" || f.rule === "contrast-ratio") fail(`DESIGN.md ${f.path || ""}：${f.message}`);
    else if (f.severity === "warning") warn(`DESIGN.md ${f.path || ""}：${f.message}`);
  }
  // DESIGN.md 的數值 ↔ app.css 的 :root 變數（名稱：顏色同名，字級 --t-*，圓角 --r-*，尺寸 --*）
  const root = Object.fromEntries([...css.slice(0, css.indexOf("}")).matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const ds = report.designSystem;
  const expect = [];
  for (const [k, v] of ds.colors) if (k !== "primary") expect.push([k, v.hex]);
  for (const [k, v] of ds.typography) if (k.startsWith("t-")) expect.push([k, v.fontSize && `${v.fontSize.value}${v.fontSize.unit}`]);
  for (const [k, v] of ds.rounded) expect.push([`r-${k}`, `${v.value}${v.unit}`]);
  for (const [k, v] of ds.spacing) expect.push([k, `${v.value}${v.unit}`]);
  const norm = (x) => String(x || "").toLowerCase().replace(/^0\./, ".");
  const drift = expect.filter(([k, v]) => norm(root[k]) !== norm(v)).map(([k, v]) => `--${k}：DESIGN.md 是 ${v}，app.css 是 ${root[k] ?? "（沒有）"}`);
  const known = new Set(expect.map(([k]) => k));
  const extra = Object.entries(root).filter(([k, v]) => /^#[0-9a-f]{3,8}$/i.test(v) && !known.has(k)).map(([k]) => `--${k} 在 app.css 有，DESIGN.md 沒有`);
  [...drift, ...extra].length ? [...drift, ...extra].forEach(fail) : ok(`${expect.length} 個顏色、字級、圓角、尺寸和 app.css 一致`);
  // 不是文字的元件也要看得到：WCAG 1.4.11 要 ≥3:1
  const c = Object.fromEntries([...ds.colors].map(([k, v]) => [k, v.hex]));
  const ui = [["輸入框外框", c["line-strong"], c.paper], ["焦點框（白底）", c.navy, c.paper], ["焦點框（上方列）", c.amber, c.navy]];
  const weak = ui.filter(([, a, b]) => ratio(a, b) < 3);
  weak.length ? weak.forEach(([n, a, b]) => fail(`${n} ${a} 對 ${b} 只有 ${ratio(a, b).toFixed(2)}:1，要 ≥3`)) : ok("外框與焦點框對比都 ≥3:1");
  // 類別顏色：白色圖示在標誌上 ≥3:1；當文字用（ink，沒有就用 color）≥4.5:1
  const bad = [];
  for (const layer of Object.values(w.LAYERS)) for (const cat of layer.categories) {
    if (ratio("#FFFFFF", cat.color) < 3) bad.push(`${cat.label} 的標誌色 ${cat.color} 上放白色圖示只有 ${ratio("#FFFFFF", cat.color).toFixed(2)}:1，要 ≥3`);
    const ink = cat.ink || cat.color;
    if (ratio(ink, "#FFFFFF") < 4.5) bad.push(`${cat.label} 當文字的顏色 ${ink} 在白底只有 ${ratio(ink, "#FFFFFF").toFixed(2)}:1，要 ≥4.5（用 node scripts/palette.mjs ${cat.color} 產生 ink）`);
  }
  bad.length ? bad.forEach(fail) : ok("每個類別的標誌色和文字色對比都夠");
  // 從各設計技能的檢查表挑出能自動擋的
  const lines = css.split("\n");
  const rules = [
    [/font-size:\s*(\d+(?:\.\d+)?)px/, (m) => +m[1] < 12, "字太小：最小 12px（戶外、舊手機）"],
    [/border-(?:left|right):\s*\d+px\s+solid/, () => true, "單邊粗色條：改用整圈細框或淡色底（DESIGN.md Shapes）"],
    [/letter-spacing:\s*-?\d+(?:\.\d+)?px/, () => true, "字距用 px：改用 em"],
    [/line-height:\s*\d+(?:\.\d+)?(?:px|rem)/, () => true, "行高要用不帶單位的數字"],
  ];
  const hits = [];
  lines.forEach((line, i) => { for (const [re, bad, why] of rules) { const m = line.match(re); if (m && bad(m)) hits.push(`app.css:${i + 1} ${why}`); } });
  if (/user-scalable=no|maximum-scale/.test(read("docs/index.html"))) hits.push("index.html 禁止縮放：視力不好的人無法放大");
  hits.length ? hits.forEach(fail) : ok("沒有太小的字、單邊色條、px 字距行高，也沒有禁止縮放");
}

// 6. 原生專案與網頁的設定一致
section("App 設定");
const cap = JSON.parse(read("capacitor.config.json"));
if (exists("android/app/build.gradle")) {
  read("android/app/build.gradle").includes(`"${cap.appId}"`) ? ok("Android 套件 ID 一致") : fail("Android 的 applicationId 和 capacitor.config.json 不一致，請用 scripts/set-app-id.mjs 修改");
  /ACCESS_FINE_LOCATION/.test(read("android/app/src/main/AndroidManifest.xml")) ? ok("Android 有定位權限") : fail("AndroidManifest.xml 少了定位權限");
}
if (exists("ios/App/App/Info.plist")) {
  read("ios/App/App.xcodeproj/project.pbxproj").includes(`PRODUCT_BUNDLE_IDENTIFIER = ${cap.appId};`) ? ok("iOS Bundle ID 一致") : fail("iOS 的 Bundle ID 和 capacitor.config.json 不一致，請用 scripts/set-app-id.mjs 修改");
  /NSLocationWhenInUseUsageDescription/.test(read("ios/App/App/Info.plist")) ? ok("iOS 有定位權限說明") : fail("Info.plist 少了 NSLocationWhenInUseUsageDescription，上架會被退");
}

finish("靜態檢查");
