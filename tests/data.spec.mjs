/**
 * 資料管線測試：OSM 原始資料 → 抽取（extract-osm.py）→ 分類切格（build-tiles.mjs）
 * 分類規則只寫在 docs/js/categories.js，這裡確認邊界情況被正確收錄或排除。
 */
import { test, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { buildTiles } from "../scripts/build-tiles.mjs";
import { loadBrowserScripts } from "../scripts/lib.mjs";

const { cellKey } = loadBrowserScripts("docs/js/place-format.js").PlaceFormat;

test.describe("資料管線", () => {
  test.skip(({ isMobile }) => isMobile, "和畫面尺寸無關，只跑一次");

  const el = (id, tags, lat = 25.0478, lon = 121.517) => ({ type: "node", id, lat, lon, tags });
  const classify = async (els) => {
    const files = await buildTiles(els);
    const out = {};
    for (const [rel, list] of files) if (/^(free|cheap)\//.test(rel)) for (const r of list) out[r.i] = `${rel.split("/")[0]}:${r.c}`;
    return out;
  };

  test("該收的收、該排除的排除", async () => {
    const got = await classify([
      el(1, { amenity: "drinking_water" }),
      el(2, { amenity: "drinking_water", drinking_water: "no" }),
      el(3, { amenity: "toilets" }),
      el(4, { amenity: "toilets", access: "customers" }),
      el(5, { amenity: "toilets", access: "private" }),
      el(6, { amenity: "social_facility", social_facility: "soup_kitchen" }),
      el(7, { amenity: "social_facility", social_facility: "nursing_home" }),
      el(8, { amenity: "social_facility", social_facility: "outreach" }),
      el(9, { shop: "convenience", name: "7-ELEVEN 測試門市" }),
      el(10, { shop: "convenience", name: "路口雜貨店" }),
      el(11, { shop: "supermarket", brand: "全聯福利中心" }),
      el(12, { tourism: "hostel" }),
      el(13, { amenity: "bench" }),
      el(14, { cafe: "yes", "drinking_water:refill": "yes" }),
      // 婦女與家暴庇護：地點需要保密
      el(15, { amenity: "social_facility", social_facility: "shelter", "social_facility:for": "abused" }),
      el(16, { amenity: "social_facility", social_facility: "shelter", name: "測試婦女中途之家" }),
    ]);
    expect(got).toEqual({
      n1: "free:water", n3: "free:hygiene", n6: "free:food", n8: "free:social", n14: "free:water",
      n9: "cheap:rescue", n11: "cheap:rescue", n12: "cheap:stay",
    });
  });

  test("地點依座標放進正確的格子，索引記錄數量", async () => {
    const files = await buildTiles([el(1, { amenity: "drinking_water" }, 25.05, 121.51), el(2, { amenity: "drinking_water" }, 22.6, 120.3)]);
    const index = files.get("index.json");
    expect(index.cells.free).toEqual({ [cellKey(25.05, 121.51)]: 1, [cellKey(22.6, 120.3)]: 1 });
    expect(files.get("coverage.json").counts["台北車站"].free.water).toBe(1);
    expect(files.get("coverage.json").counts["高雄"].free.water).toBe(1);
  });

  test("從 OSM 檔案到格子檔的完整流程（需要 pip install osmium）", async () => {
    let hasOsmium = true;
    try { execFileSync("python3", ["-c", "import osmium"]); } catch { hasOsmium = false; }
    test.skip(!hasOsmium && !process.env.CI, "本機沒有安裝 pyosmium");
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wsm-"));
    execFileSync("python3", ["scripts/extract-osm.py", "tests/fixtures/sample.osm", path.join(dir, "c.ndjson"), path.join(dir, "lookup.ndjson")]);
    const lookup = fs.readFileSync(path.join(dir, "lookup.ndjson"), "utf8").trim().split("\n").map((l) => JSON.parse(l));
    expect(lookup.find((e) => e.id === 30)).toMatchObject({ name: "新北市板橋區公所", lat: 25.012 });
    expect(lookup.find((e) => e.id === 31)).toMatchObject({ addr: "延平南路207號" });
    expect(lookup.some((e) => e.id === 26)).toBe(false); // 公車站沒有名稱也沒有門牌
    execFileSync("node", ["scripts/build-tiles.mjs", path.join(dir, "c.ndjson"), path.join(dir, "out")]);
    const free = JSON.parse(fs.readFileSync(path.join(dir, "out/free", cellKey(25.048, 121.516) + ".json"), "utf8"));
    expect(free.map((r) => r.i).sort()).toEqual(["n1", "n2", "n3", "n5", "w4"]);
    const shelter = free.find((r) => r.i === "w4");
    expect(shelter.a).toBeCloseTo(25.049, 3); // 面取中心點
    expect(fs.readFileSync(path.join(dir, "out/LICENSE.txt"), "utf8")).toContain("ODbL");
  });

  // 精簡格式只定義在 docs/js/place-format.js：建置程式寫、App 讀，兩邊用同一份，欄位不會對不上
  test("地點格式：每個欄位寫進去讀得回來；空白欄位不寫；格子和日期的計算", () => {
    const PF = loadBrowserScripts("docs/js/place-format.js").PlaceFormat;
    const gov = {
      ref: PF.govRef("1-2"), lat: 25.01, lng: 121.5, category: "food", name: "食物銀行", opening: "週一", address: "某路1號",
      phone: "02", website: "https://x", conditions: "低收入戶", sources: ["p1"], verified: "2026-11-01",
    };
    const index = { gov: { sources: { p1: { name: "某協會", kind: "partner" } } } };
    const g = PF.decode("free", PF.encode(gov), index);
    expect(g).toMatchObject({ id: "gov:1-2", source: "partner", partner: "某協會", category: "food", name: "食物銀行", lat: 25.01, lng: 121.5,
      opening: "週一", address: "某路1號", phone: "02", website: "https://x", conditions: "低收入戶", lastVerified: "2026-11-01" });
    const osm = { ref: PF.osmRef("way", 7), lat: 25, lng: 121, category: "water", name: "", fee: "no", description: "d", phone: undefined };
    const r = PF.encode(osm);
    expect(Object.keys(r).sort()).toEqual(["a", "c", "f", "i", "o", "s"]); // 空白名稱、沒有的電話不寫
    expect(PF.decode("free", r, null)).toMatchObject({ id: "osm:way/7", source: "osm", osmUrl: "https://www.openstreetmap.org/way/7", fee: "no", description: "d", name: "" });
    // 每個長欄位都有自己的字母，不會兩個欄位擠在同一個字母
    expect(new Set(Object.values(PF.KEYS)).size).toBe(Object.keys(PF.KEYS).length);
    expect(PF.cellsIn(25.05, 121.45, 25.15, 121.55)).toContain(PF.cellKey(25.1, 121.5));
    expect(PF.cellsIn(25.05, 121.45, 25.15, 121.55)).toHaveLength(4);
    const day = 86400000, now = Date.parse("2026-11-30T12:00:00Z");
    expect(PF.ageDays("2026-11-30", now)).toBe(0);
    expect(PF.ageDays("", now)).toBeNull();
    expect(PF.ageDays("看不懂", now)).toBeNull();
    expect(PF.isStale(PF.ageDays(new Date(now - (PF.STALE_DAYS + 1) * day).toISOString(), now))).toBe(true);
    expect(PF.isStale(PF.ageDays(new Date(now - PF.STALE_DAYS * day).toISOString(), now))).toBe(false);
  });
});
