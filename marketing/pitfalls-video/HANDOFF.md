# 踩坑短影音交接（2026-12-02）

給下一個接手的對話：先讀這份，再讀 `SCRIPT-v3.md`、`BRIEF.md`。不用回頭看舊對話。

## 現況
- 用 `/video-flow` 做 Threads 短影音，主題是「蠟筆森林」串綠界、LINE 踩的 4 個坑（素材在 `E:\crayon-forest\PITFALLS.md`）
- 已經輸出過兩版，都**不採用**：`out/pitfalls.mp4`（v1，VoiceStudio 大陸腔）、`out/pitfalls-v2.mp4`（v2，雅婷配音）
- **`SCRIPT-v3.md` 是最新腳本，等 Mimi 確認**，還沒照它做任何畫面

## Mimi 的回饋（v3 要做到）
- 畫面大字只放重點，細節交給字幕
- 字幕＝旁白原文、不加標點
- 素材不要太陽春：改用 Fluent Emoji 3D（microsoft/fluentui-emoji，MIT），**用之前先確認授權與 CDN 路徑**
- 動畫要先寫細、先給關鍵畫面截圖確認，**不要直接整支輸出**（很耗額度）
- 配音：雅婷（Windows 內建台灣中文）。VoiceStudio 沒有台灣腔，提示詞也不接受「台灣口音」；要台灣腔只能用 Mimi 自己的聲音複製
- 第 9 段：50 封信塞進信箱，只抽一封去繳費；第 15 段要提到 .gitignore

## 下一步
1. Mimi 確認 SCRIPT-v3
2. 只做 2～3 個關鍵畫面的截圖（建議第 1、8～9、15 段），給 Mimi 確認風格
3. 確認後才整支輸出；輸出完跑檢查（安全區、字幕、音量）
4. Threads 文案在 `CAPTION.md`，影片改了要同步更新

## 檔案與工具
| 檔案 | 用途 |
|---|---|
| `scenes.json` | 每段的大字、旁白、音效時間（目前是 v2 內容，要照 v3 改） |
| `video.html` | 畫面：每段一個 build（建畫面）＋ anim（依時間動），`renderFrame(t)` 畫某一刻 |
| `render.mjs` | 整支輸出：依配音長度排時間 → 逐格截圖餵 ffmpeg → 混音 → `out/pitfalls.mp4` |
| `preview.mjs` | 只截幾格看：`node preview.mjs s01 s09` → `out/prev-*.png` |
| `mux.mjs` | 只重做混音（畫面不變時用） |
| `tts-yating.ps1` | 用雅婷產生每段配音到 `audio/v2/`，之後要再剪掉前後靜音 |
| `audio/sfx/` | ffmpeg 自己合成的音效 |

- 執行環境：Chrome 在 `C:/Program Files/Google/Chrome/Application/chrome.exe`，playwright-core 在 `E:\crayon-forest\.tools`，ffmpeg 在 `E:\ai-tools\ffmpeg.exe`
- 跑 node 前設 `TEMP`、`TMP` 到 `E:\crayon-forest\.tmp`（Mimi 規定只寫 E 槽）
- 新版 ffmpeg 沒有 `-filter_complex_script`，要用 `-/filter_complex 檔案`
- 剪靜音：`silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=...,areverse`

## 跟 Mimi 溝通
- 繁體中文、口語、多用生活比喻、回覆短
- 她用 **cmd**，給指令要用 cmd 寫法；檔案位置要給完整路徑＋確認方法
- 晚上 7 點後她通常不想做事
- 作品標「與 AI 協作完成」，不放本名
