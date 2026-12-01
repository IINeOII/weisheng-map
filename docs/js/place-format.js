/**
 * 地點資料格式（唯一來源）：建置程式寫出的精簡格式、App 讀進來的地點物件、格子怎麼切、確認日期多久算舊。
 *   寫：scripts/build-tiles.mjs（OpenStreetMap）、scripts/import-gov.mjs（政府開放資料、合作團體）用 encode()
 *   讀：docs/js/sources.js 用 decode()、cellsIn()；scripts/coverage.mjs 用 cellsIn()
 *   「多久算舊」：App 地點頁、check.mjs、匯入報告都用 STALE_DAYS、ageDays()
 * 這裡不碰網路、不碰畫面，Node 腳本可以直接載入（scripts/lib.mjs 的 loadBrowserScripts）。
 * 欄位的往返有測試（tests/data.spec.mjs「地點格式」）。
 *
 * App 裡的地點物件（畫面只認這個形狀）有三個來源，各自轉成同樣的欄位：
 *   decode() → source "osm"／"gov"／"partner"；sources.js 的 normalizeOwn() → source "own"（群眾回報、贊助，另有 item、priceTwd、sponsored）
 * @typedef {{ id: string, source: "osm"|"gov"|"partner"|"own", layer: string, category: string, name: string, lat: number, lng: number,
 *   address: string, opening: string, phone: string, website: string, conditions?: string, fee?: string, description?: string,
 *   lastVerified?: string, sources?: object[], partner?: string, osmUrl?: string }} Place
 */
(function () {
  // 精簡格式用一個字母當欄位名稱：格子檔小一點，慢網路、流量有限的手機比較快
  const KEYS = {
    ref: "i", lat: "a", lng: "o", category: "c", name: "n", opening: "h", address: "d",
    phone: "p", website: "w", fee: "f", description: "s", conditions: "e", sources: "g", verified: "v",
  };
  // 編號的第一個字母代表來源：n／w／r 是 OpenStreetMap 的 node／way／relation，g 是政府開放資料或合作團體
  const OSM_TYPES = { n: "node", w: "way", r: "relation" };
  const GOV = "g";

  const CELL = 0.1; // 格子大小（度）：約 11 公里見方，App 依畫面範圍載入碰到的格子
  const STALE_DAYS = 60; // 確認日期超過這麼多天，提醒「可能已經變動」；也是請合作團體重新確認的週期

  const osmRef = (type, id) => (Object.keys(OSM_TYPES).find((k) => OSM_TYPES[k] === type) || "n") + id;
  const govRef = (key) => GOV + key;

  /** 長欄位名稱 → 精簡格式；空白和沒有值的欄位不寫（省空間） */
  function encode(place) {
    const out = {};
    for (const [long, short] of Object.entries(KEYS)) {
      const v = place[long];
      if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) continue;
      out[short] = v;
    }
    return out;
  }

  /**
   * 精簡格式 → App 用的地點物件
   * index.gov.sources：政府資料與合作團體的出處（kind 是 partner 的是合作團體），地點頁要標示（CONSTRAINTS.md C14）
   */
  function decode(layerId, r, index) {
    const common = {
      layer: layerId, category: r.c, name: r.n || "", lat: r.a, lng: r.o,
      address: r.d || "", opening: r.h || "", phone: r.p || "", website: r.w || "",
    };
    if (r.i[0] === GOV) {
      const srcs = (r.g || []).map((id) => index && index.gov && index.gov.sources[id]).filter(Boolean);
      const partner = srcs.find((s) => s.kind === "partner");
      return Object.assign(common, {
        id: `gov:${r.i.slice(1)}`, source: partner ? "partner" : "gov", sources: srcs, partner: partner ? partner.name : "",
        lastVerified: r.v || "", conditions: r.e || "", fee: "", description: "",
      });
    }
    const type = OSM_TYPES[r.i[0]];
    const id = r.i.slice(1);
    return Object.assign(common, {
      id: `osm:${type}/${id}`, source: "osm", osmUrl: `https://www.openstreetmap.org/${type}/${id}`,
      fee: r.f || "", description: r.s || "",
    });
  }

  const cellKey = (lat, lng, cell = CELL) => `${Math.floor(lat / cell)}_${Math.floor(lng / cell)}`;

  /** 南、西、北、東範圍碰到的所有格子 */
  function cellsIn(s, w, n, e, cell = CELL) {
    const keys = [];
    for (let y = Math.floor(s / cell); y <= Math.floor(n / cell); y++)
      for (let x = Math.floor(w / cell); x <= Math.floor(e / cell); x++) keys.push(`${y}_${x}`);
    return keys;
  }

  /** 從某天到現在幾天；沒有日期或日期看不懂回傳 null */
  function ageDays(date, now = Date.now()) {
    if (!date) return null;
    const t = new Date(date).getTime();
    return isNaN(t) ? null : Math.floor((now - t) / 86400000);
  }
  const isStale = (age) => age != null && age > STALE_DAYS;

  window.PlaceFormat = { KEYS, CELL, STALE_DAYS, osmRef, govRef, encode, decode, cellKey, cellsIn, ageDays, isStale };
})();
