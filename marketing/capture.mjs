// 截取介紹素材用的畫面：node capture.mjs（前台示範模式要先在 3210 跑起來）
import { chromium } from "../.tools/node_modules/playwright-core/index.mjs";
import { mkdirSync } from "node:fs";

const BASE = "http://localhost:3210";
const OUT = new URL("./shots/", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
});

async function phone(theme = "crayon") {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await ctx.addInitScript((t) => localStorage.setItem("crayon-forest-theme", t), theme);
  return ctx.newPage();
}

async function shot(page, name) {
  await page.waitForTimeout(600);
  await page.screenshot({ path: OUT + name + ".png" });
  console.log("saved", name);
}

// 首頁三種風格
for (const t of ["crayon", "storybook", "kraft"]) {
  const p = await phone(t);
  await p.goto(BASE + "/", { waitUntil: "networkidle" });
  await shot(p, `home-${t}`);
  if (t === "crayon") {
    await p.locator("#courses").scrollIntoViewIfNeeded();
    await p.evaluate(() => window.scrollBy(0, -70));
    await shot(p, "courses");
  }
  await p.context().close();
}

// 報名流程
{
  const p = await phone();
  await p.goto(BASE + "/enroll?course=c3", { waitUntil: "networkidle" });
  await p.getByRole("radio", { name: "9 歲" }).click();
  await p.getByLabel("孩子的名字或暱稱").fill("可可");
  await p.getByRole("button", { name: "下一步：選課程" }).click();
  await p.getByText("整期材料包").click();
  await p.getByText("兄弟姊妹一起報名").click();
  await p.getByText("方案", { exact: true }).scrollIntoViewIfNeeded();
  await p.evaluate(() => window.scrollBy(0, -90));
  await shot(p, "enroll-plan");
  await p.getByRole("button", { name: "下一步：聯絡資料" }).click();
  await p.getByLabel("家長姓名").fill("王小姐");
  await p.getByLabel("手機號碼").fill("0912-345-678");
  await p.getByRole("button", { name: "下一步：確認" }).click();
  await p.getByText("我已了解退費規則").click();
  await p.locator(".receipt").scrollIntoViewIfNeeded();
  await p.evaluate(() => window.scrollBy(0, -160));
  await shot(p, "enroll-receipt");
  await p.getByRole("button", { name: /前往付款/ }).click();
  await shot(p, "enroll-gateway");
  await p.getByRole("button", { name: "付款成功" }).click();
  await shot(p, "enroll-done");
  await p.context().close();
}

// 後台（桌機）
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(BASE + "/admin", { waitUntil: "networkidle" });
  await shot(p, "admin-enrollments");
  await p.goto(BASE + "/admin/courses", { waitUntil: "networkidle" });
  await shot(p, "admin-courses");
  await p.locator(".admin-item", { hasText: "水彩小旅行" }).getByRole("button", { name: /編輯/ }).click();
  await shot(p, "admin-course-edit");
  await ctx.close();
}

await browser.close();
