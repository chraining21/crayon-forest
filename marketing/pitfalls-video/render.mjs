// 產生踩坑短影音：node render.mjs
// 1. 依每段配音長度排時間軸 2. 逐格截圖餵給 ffmpeg 3. 混配音與音效 4. 合成 mp4
import { chromium } from "../../.tools/node_modules/playwright-core/index.mjs";
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";

const FFMPEG = "E:/ai-tools/ffmpeg.exe";
const FPS = 30;
const PAD = 0.7; // 每段配音後留的空白秒數
const VOICE_AT = 0.15; // 配音在每段開始後多久出聲
const here = fileURLToPath(new URL("./", import.meta.url));
const marketing = fileURLToPath(new URL("../", import.meta.url));

const wavSeconds = (file) => {
  const b = readFileSync(file);
  const byteRate = b.readUInt32LE(28);
  let i = 12;
  while (i < b.length) {
    const id = b.toString("ascii", i, i + 4), size = b.readUInt32LE(i + 4);
    if (id === "data") return size / byteRate;
    i += 8 + size;
  }
  throw new Error("no data chunk in " + file);
};

const scenes = JSON.parse(readFileSync(here + "scenes.json", "utf8")).map((s) => ({
  ...s,
  voice: wavSeconds(`${here}audio/v2/${s.id}.wav`),
}));
let t = 0;
for (const s of scenes) {
  s.start = t;
  s.dur = Math.max(s.type === "title" ? 2.2 : 2.6, VOICE_AT + s.voice + PAD);
  t += s.dur;
}
const total = t;
console.log("total seconds", total.toFixed(2));
writeFileSync(here + "timeline.json", JSON.stringify(scenes.map(({ id, start, dur }) => ({ id, start: +start.toFixed(2), dur: +dur.toFixed(2) })), null, 1));

// ---------- 畫面 ----------
const types = { ".html": "text/html; charset=utf-8", ".png": "image/png" };
const server = http.createServer(async (req, res) => {
  try {
    const p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\//, "");
    if (p.includes("..")) throw new Error();
    const body = await readFile(marketing + p);
    res.writeHead(200, { "Content-Type": types[extname(p)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));

const silent = `${here}out/video-silent.mp4`;
const enc = spawn(FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-",
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "18", silent], { stdio: ["pipe", "inherit", "inherit"] });

const browser = await chromium.launch({ executablePath: "C:/Program Files/Google/Chrome/Application/chrome.exe" });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.addInitScript((sc) => { window.__SCENES__ = sc; }, scenes);
await page.goto(`http://127.0.0.1:${server.address().port}/pitfalls-video/video.html`, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
const frames = Math.ceil(total * FPS);
for (let f = 0; f < frames; f++) {
  await page.evaluate((time) => window.renderFrame(time), f / FPS);
  const buf = await page.screenshot({ type: "jpeg", quality: 92 });
  if (!enc.stdin.write(buf)) await new Promise((ok) => enc.stdin.once("drain", ok));
  if (f % 300 === 0) console.log("frame", f, "/", frames);
}
enc.stdin.end();
await new Promise((ok, no) => enc.on("close", (c) => (c === 0 ? ok() : no(new Error("ffmpeg video " + c)))));
await browser.close();
server.close();

// ---------- 聲音：配音＋音效 ----------
const inputs = [], parts = [];
scenes.forEach((s) => {
  inputs.push(`${here}audio/v2/${s.id}.wav`);
  parts.push({ idx: inputs.length - 1, at: s.start + VOICE_AT, vol: 0.8, fade: s.voice });
  for (const [name, off] of s.sfx) {
    inputs.push(`${here}audio/sfx/${name}.wav`);
    parts.push({ idx: inputs.length - 1, at: s.start + off, vol: 1.6 });
  }
});
const filter = parts.map((p, i) => `[${p.idx}:a]aresample=48000,aformat=channel_layouts=mono,volume=${p.vol}${p.fade ? `,afade=t=in:d=0.03,afade=t=out:st=${Math.max(0, p.fade - 0.12).toFixed(2)}:d=0.12,apad=pad_dur=0.25` : ""},adelay=${Math.round(p.at * 1000)}[a${i}]`).join(";")
  + ";" + parts.map((_, i) => `[a${i}]`).join("") + `amix=inputs=${parts.length}:normalize=0,apad,atrim=0:${total.toFixed(3)},loudnorm=I=-16:TP=-1.5:LRA=11[mix]`;
writeFileSync(`${here}out/audio-filter.txt`, filter);
const final = `${here}out/pitfalls.mp4`;
const args = ["-hide_banner", "-loglevel", "error", "-y", "-i", silent];
inputs.forEach((f) => args.push("-i", f));
args.push("-/filter_complex", `${here}out/audio-filter.txt`, "-map", "0:v", "-map", "[mix]");
// 影片輸入是第 0 個，音訊輸入的編號要往後推一格
const shifted = filter.replace(/\[(\d+):a\]/g, (_, n) => `[${Number(n) + 1}:a]`);
writeFileSync(`${here}out/audio-filter.txt`, shifted);
args.push("-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest", "-movflags", "+faststart", final);
await new Promise((ok, no) => spawn(FFMPEG, args, { stdio: "inherit" }).on("close", (c) => (c === 0 ? ok() : no(new Error("ffmpeg mux " + c)))));
console.log("saved", final);
