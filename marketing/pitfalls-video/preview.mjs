// 抽幾格看畫面：node preview.mjs 1.5 10 20 ...
import { chromium } from "../../.tools/node_modules/playwright-core/index.mjs";
import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL("./", import.meta.url)), marketing = fileURLToPath(new URL("../", import.meta.url));
const wav = (f) => { const b = readFileSync(f); let i = 12; while (i < b.length) { const id = b.toString("ascii", i, i + 4), s = b.readUInt32LE(i + 4); if (id === "data") return s / b.readUInt32LE(28); i += 8 + s; } };
let t = 0;
const scenes = JSON.parse(readFileSync(here + "scenes.json", "utf8")).map((s) => { const v = wav(`${here}audio/v2/${s.id}.wav`); const d = Math.max(s.type === "title" ? 2.2 : 2.6, 0.15 + v + 0.7); const o = { ...s, start: t, dur: d }; t += d; return o; });
const server = http.createServer(async (q, r) => { try { const p = decodeURIComponent(new URL(q.url, "http://x").pathname).slice(1); const b = await readFile(marketing + p); r.writeHead(200, { "Content-Type": extname(p) === ".html" ? "text/html; charset=utf-8" : "image/png" }); r.end(b); } catch { r.writeHead(404).end(); } });
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const b = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await p.addInitScript((sc) => { window.__SCENES__ = sc; }, scenes);
await p.goto(`http://127.0.0.1:${server.address().port}/pitfalls-video/video.html`, { waitUntil: "networkidle" });
await p.evaluate(() => document.fonts.ready);
for (const id of process.argv.slice(2)) {
  const sc = scenes.find((s) => s.id === id);
  const time = sc.start + sc.dur - 0.3;
  await p.evaluate((x) => window.renderFrame(x), time);
  await p.screenshot({ path: `${here}out/prev-${id}.png`, scale: "css" });
}
console.log("total", t.toFixed(1));
await b.close(); server.close();
