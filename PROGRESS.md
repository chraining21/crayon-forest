# 蠟筆森林兒童美術｜進度

虛構兒童美術教室展示站，「課程教室方案」接案作品集的第一個招牌品。頁面標「與 AI 協作完成」，不放本名個資。怎麼跑見 README.md。

## 已定需求（2026-11-26）
- 風格：預設 A「蠟筆畫在紙上」；B 森林繪本、C 牛皮紙手作本用「換風格」按鈕切換（同版面）
- 年齡兩組：幼兒班 4～6 歲、兒童班 7～12 歲；報名先選年紀，只顯示能報的班
- 展示規模：2 位老師、5 門課（後台可改）
- 收費像手搖飲：方案（一期 8 堂、4 堂、單堂）＋加購（材料包）＋手足 9 折，總額即時更新
- 後台：老闆可上架／修改課程、方案、加購、老師、教室資料
- 教室資料分兩種：招牌（名稱、Logo、配色、字體）在 web/src/lib/brand.ts，交件時設定；小白板（地址、電話、LINE 連結、時間、公告）老闆在後台改
- 流程：報名 → 綠界測試環境付款 → LINE Messaging API 通知家長
- 選框架原則：AI 做得好、能跟主流工具配合 → 前端 Next.js、後端 Java Spring Boot
- 不做三套完整模板，先一套做完整＋換風格；等問過真的老師再決定要不要加

## 進度
- [x] 需求盤問（grilling）
- [x] fe Step 1 定風格
- [x] fe Step 2 PRODUCT.md、DESIGN.md
- [x] fe Step 3 前台＋後台畫面（web/）
- [x] fe Step 4 上線前檢查（2026-11-30 web-design-guidelines）：修了單選鈕語意、手機黏底按鈕蓋住焦點、長字斷行、觸控延遲、表單自動填入、未存檔離開提醒；lint 0、build 通過
- [x] fe Step 5 打磨：沒有再改視覺；已知小問題是後端模式載入時會先閃一下示範課程（作品集用示範模式，不受影響）
- [x] be Step 1～2 BRIEF.md、API.md
- [x] be Step 3 實作（api/）
- [x] be Step 4 測試：25 個全過
- [x] be Step 5 資安自查並修補（README「資安重點」）
- [x] 壓力測試（api/loadtest/result.txt）
- [x] 前端接上後端（設定 NEXT_PUBLIC_API_URL 即切換）
- [x] 分享預覽圖（web/src/app/opengraph-image.png）
- [x] 介紹圖 8 張、介紹影片（marketing/）
- [x] README.md
- [x] 測試報告（Claude Doc）：https://claude.ai/artifact/7CzbMehn1tcvFhnEeUFgmK

## 部署決定（2026-11-26）
- GitHub：https://github.com/chraining21/crayon-forest（目前私人，要公開等 Mimi 說）
- 作品集先不買主機：前台＋後台畫面用示範模式放 Vercel 免費版（Root Directory = web，不需環境變數）；Java 後端只放 GitHub 展示，有付費客人再部署
- 已上線：https://crayon-forest.vercel.app（2026-11-26 用腳本點過報名全程、三套風格、後台，皆正常）
- Claude 的 git push 會被安全檢查擋下，推送由 Mimi 自己執行

## 真實串接（2026-12-02）
- 綠界測試環境、LINE 官方帳號都實際試通（cloudflared 臨時網址，工具在 .tools/）
- 修了綠界通知 406 問題（新增測試，共 26 個）；LINE 設定檔放錯位置＋secret 填錯，已修；.gitignore 改成任何位置的 application-local.yml 都擋
- LINE 設定檔位置：E:\crayon-forest\api\application-local.yml（後端啟動要帶 SPRING_PROFILES_ACTIVE=local）
- 本機試接用的資料庫在 .tmp/h2（檔案版，重開不會消失）
- 給 Mimi 的步驟一律寫完整檔案路徑＋確認方法（她回饋過）；她用 cmd 不是 PowerShell，指令要給 cmd 寫法

## 之後怎麼接手（2026-12-02）
- 原本的對話太長（78 萬 token），之後每件新工作開新對話，先讀這份 PROGRESS.md
- 踩坑短影音：交接在 `marketing/pitfalls-video/HANDOFF.md`，已請協調者開新 thread
- 網站還可以做的：綁定 LINE 時補發付款通知、前端 CSP、續班提醒、GA4／Meta Pixel、repo 改公開

## 待 Mimi 決定
- 先付款後綁定時，付款成功通知不會補發：要不要在綁定成功時補發
- 要不要把 repo 改成公開
- LINE 官方帳號：要用的話需要 Mimi 自己申請 Messaging API channel，再把 token 填進環境變數
- 介紹影片是 webm；IG 若要 mp4 需要轉檔工具。2026-11-26 查過這台電腦沒有 ffmpeg

## 已知事項
- 價格是標示「示範價」的假數字；地址、電話、老師經歷已填明顯標示的假資料
- 「續班提醒」「轉換追蹤（GA4／Meta Pixel）」還沒做，介紹圖標為規劃中
- 綠界真實付款流程（跳轉到綠界頁、背景通知打回來）需要對外網址才能端到端測；目前用簽好章的模擬通知測過
- 寫到 E 槽以外的地方：npm 在 C 槽的預設快取（第一次 npm install 時），以及前期幾張截圖放在 Claude 的暫存資料夾；之後的快取、暫存都改放 E:\crayon-forest\.tmp
