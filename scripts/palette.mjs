// 幫新類別或新顏色找「當文字用也夠清楚」的同色系深色（categories.js 的 ink、DESIGN.md 的顏色）
// 用 Adobe Leonardo（@adobe/leonardo-contrast-colors）依對比度產生，色相不變，只調明度
// 用法：node scripts/palette.mjs "#E4572E" ["#1C7ED6" …]
import { Theme, Color, BackgroundColor, contrast } from "@adobe/leonardo-contrast-colors";

const TARGET = 5; // 白底 4.5:1 是 WCAG AA 一般文字；多留一點，戶外陽光下比較清楚
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const ratio = (fg, bg) => Math.abs(contrast(rgb(fg), rgb(bg)));

export function inkFor(hex, target = TARGET) {
  // Leonardo 1.1.0 內部自己用了舊參數名，會一直印 colorspace 已棄用；不是我們的問題，先略過這則
  const warn = console.warn;
  console.warn = (...a) => (String(a[0]).includes("colorspace") ? undefined : warn(...a));
  try {
    const paper = new BackgroundColor({ name: "paper", colorKeys: ["#ffffff"], ratios: [1] });
    const ink = new Color({ name: "ink", colorKeys: [hex], colorSpace: "OKLCH", ratios: [target] });
    return new Theme({ colors: [paper, ink], backgroundColor: paper, lightness: 100 }).contrastColorPairs.ink100.toUpperCase();
  } finally { console.warn = warn; }
}

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, "/").split("/").pop())) {
  const colors = process.argv.slice(2);
  if (!colors.length) { console.log('用法：node scripts/palette.mjs "#E4572E"'); process.exit(1); }
  for (const c of colors) {
    const own = ratio(c, "#FFFFFF");
    const line = `${c}：白底對比 ${own.toFixed(2)}，白色圖示放在上面 ${own >= 3 ? "可以" : "不夠（要 ≥3）"}`;
    console.log(own >= 4.5 ? `${line}；當文字也夠，不需要 ink` : `${line}；當文字用請加 ink: "${inkFor(c)}"（${ratio(inkFor(c), "#FFFFFF").toFixed(2)}）`);
  }
}
