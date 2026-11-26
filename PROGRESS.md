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
- [~] fe Step 4 上線前檢查：impeccable 偵測 0 項、lint／build 通過；web-design-guidelines 完整檢查還沒跑
- [ ] fe Step 5 打磨（impeccable polish）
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

## 待 Mimi 決定
- 要不要把 repo 改成公開
- LINE 官方帳號：要用的話需要 Mimi 自己申請 Messaging API channel，再把 token 填進環境變數
- 介紹影片是 webm；IG 若要 mp4 需要轉檔工具。2026-11-26 查過這台電腦沒有 ffmpeg

## 已知事項
- 價格是標示「示範價」的假數字；地址、電話、老師經歷已填明顯標示的假資料
- 「續班提醒」「轉換追蹤（GA4／Meta Pixel）」還沒做，介紹圖標為規劃中
- 綠界真實付款流程（跳轉到綠界頁、背景通知打回來）需要對外網址才能端到端測；目前用簽好章的模擬通知測過
- 寫到 E 槽以外的地方：npm 在 C 槽的預設快取（第一次 npm install 時），以及前期幾張截圖放在 Claude 的暫存資料夾；之後的快取、暫存都改放 E:\crayon-forest\.tmp
