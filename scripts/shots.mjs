// 畫面截圖：改視覺前後各跑一次，比較每個畫面狀態（DESIGN.md「改視覺的流程」）
// 用測試的假資料，不需要網路；底圖是空白圖磚（測試環境連不到 OSM）
// 用法：node scripts/shots.mjs 輸出資料夾   （先 npm install；會自己開本機伺服器）
import { chromium, devices } from "@playwright/test";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { root } from "./lib.mjs";
import { mockNetwork } from "../tests/fixtures/mock.mjs";

const out = path.resolve(process.argv[2] || "shots");
fs.mkdirSync(out, { recursive: true });
const PORT = 4174;
const server = spawn(process.execPath, [path.join(root, "node_modules/http-server/bin/http-server"), "docs", "-p", PORT, "-c-1", "--silent"], { cwd: root });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const base = `http://localhost:${PORT}/index.html`;

async function page(viewport) {
  const ctx = await browser.newContext({ ...viewport, geolocation: { latitude: 25.047, longitude: 121.517 }, permissions: ["geolocation"] });
  const p = await ctx.newPage();
  await mockNetwork(p, { gov: true });
  return p;
}
const ready = (p) => p.locator("#peek button").first().waitFor();
const shot = (p, name) => p.screenshot({ path: path.join(out, name + ".png") });

const STATES = [
  ["01-peek", async () => {}],
  ["02-list", async (p) => { await p.locator("#grab").click(); await p.waitForTimeout(300); }],
  ["03-detail-osm", async (p) => { await p.locator("#peek button").first().click(); await p.waitForTimeout(300); }],
  ["04-detail-partner", async (p) => {
    await p.evaluate(() => { const all = [...window.__app.state.places.free.values()]; const x = all.find((q) => q.source === "partner") || all.find((q) => q.source === "gov"); window.__app.showDetail(x); });
    await p.waitForTimeout(300);
  }],
  ["05-cheap-list", async (p) => { await p.locator('.switch [data-layer="cheap"]').click(); await p.waitForTimeout(500); await p.locator("#grab").click(); await p.waitForTimeout(300); }],
  ["06-menu", async (p) => { await p.locator("#menuBtn").click(); await p.waitForTimeout(200); }],
  ["07-about", async (p) => { await p.evaluate(() => window.__app.openModal("about")); await p.waitForTimeout(200); }],
  ["08-report-pick", async (p) => { await p.locator("#addBtn").click(); await p.waitForTimeout(300); }],
  ["09-report-form", async (p) => { await p.locator("#addBtn").click(); await p.locator("#pickOk").click(); await p.waitForTimeout(300); }],
];

for (const [label, vp] of [["phone", devices["Pixel 7"]], ["desktop", { viewport: { width: 1280, height: 800 } }]]) {
  for (const [name, act] of STATES) {
    const p = await page(vp);
    await p.goto(base);
    await ready(p);
    await act(p);
    await shot(p, `${label}-${name}`);
    await p.context().close();
  }
}
await browser.close();
server.kill();
console.log(`截圖 → ${out}`);
