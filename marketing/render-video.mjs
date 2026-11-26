// 產生介紹影片：node render-video.mjs（要先跑 render-slides.mjs 產生 images/）
import { chromium } from "../.tools/node_modules/playwright-core/index.mjs";
import { writeFileSync } from "node:fs";
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";

// 用本機小伺服器提供檔案，canvas 才不會因為 file:// 被當成跨來源而不能錄
const root = fileURLToPath(new URL("./", import.meta.url));
const types = { ".html": "text/html; charset=utf-8", ".png": "image/png" };
const server = http.createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\//, "");
    if (p.includes("..")) throw new Error("bad path");
    const body = await readFile(root + p);
    res.writeHead(200, { "Content-Type": types[extname(p)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const port = server.address().port;

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  args: ["--autoplay-policy=no-user-gesture-required"],
});
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });
await page.goto(`http://127.0.0.1:${port}/video.html`);
const b64 = await page.evaluate(() => window.makeVideo());
writeFileSync(root + "intro-video.webm", Buffer.from(b64, "base64"));
console.log("saved intro-video.webm", Math.round(b64.length * 0.75 / 1024), "KB");
await browser.close();
server.close();
