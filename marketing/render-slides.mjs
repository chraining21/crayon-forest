// 把 slides.html 的每一張輸出成 1080x1350 PNG：node render-slides.mjs
import { chromium } from "../.tools/node_modules/playwright-core/index.mjs";
import { mkdirSync } from "node:fs";
import { pathToFileURL } from "node:url";

const dir = new URL("./", import.meta.url);
const out = new URL("./images/", dir);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const page = await browser.newPage({ viewport: { width: 1200, height: 1400 }, deviceScaleFactor: 1 });
await page.goto(new URL("./slides.html", dir).href, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const slides = await page.locator(".slide").all();
for (const [i, s] of slides.entries()) {
  const file = new URL(`./slide-${String(i + 1).padStart(2, "0")}.png`, out);
  await s.screenshot({ path: file.pathname.replace(/^\/([A-Z]:)/, "$1") });
  console.log("saved", i + 1);
}
await browser.close();
