# 蠟筆森林兒童美術｜課程教室方案示範站

給 1～3 位老師的小教室用的「招生網站＋線上報名繳費＋LINE 通知家長」。
「蠟筆森林」是虛構教室，課程、價格、人物都是示範資料。與 AI 協作完成。

線上看（示範模式）：https://crayon-forest.vercel.app ・ 老闆後台：https://crayon-forest.vercel.app/admin

![介紹圖](marketing/images/slide-01.png)

## 有什麼

| 模組 | 內容 |
|---|---|
| 招生頁 | 課程（依年齡篩選、剩餘名額）、老師、報名三步驟、交通與聯絡；三套風格可切換 |
| 線上報名 | 選年紀 → 選課與方案 → 加購、手足 9 折，總額即時計算 → 聯絡資料 → 付款 |
| 線上繳費 | 綠界 AIO（測試環境），背景通知驗 CheckMacValue 與金額，冪等入帳 |
| 繳費狀態機 | 待繳 → 已繳／逾期，逾期 → 已繳，已繳 → 已退費；其他轉換一律拒絕 |
| LINE 通知 | Messaging API 推播（報名成功、逾期提醒、退費），家長傳「綁定 123456」綁定 |
| 老闆後台 | 報名與繳費名單、課程上架（方案、加購、名額）、老師、教室資料（公告、地址、LINE 連結） |

## 資料夾

```
web/        前端 Next.js 16（TypeScript）
api/        後端 Java 21 + Spring Boot 4 + JPA + Flyway
  API.md    API 與資料表設計
  BRIEF.md  需求
  loadtest/ 壓力測試程式與結果
marketing/  介紹圖、介紹影片和產生它們的程式
PRODUCT.md  產品定位   DESIGN.md  視覺設計規範   PROGRESS.md  進度
```

## 本機執行

### 只看前端（示範模式，不需要後端）

```powershell
cd web
npm install
npm run dev -- -p 3210
```

打開 http://localhost:3210 。資料存在瀏覽器裡，付款是模擬頁，後台不用登入。

### 前端＋後端

```powershell
cd api
$env:ADMIN_PASSWORD='自己設一組'; $env:FRONTEND_URL='http://localhost:3211'
mvn spring-boot:run
```

```powershell
cd web
$env:NEXT_PUBLIC_API_URL='http://localhost:8080'
npx next dev -p 3211
```

### 後端環境變數

| 變數 | 說明 | 預設 |
|---|---|---|
| `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` | 資料庫，正式用 PostgreSQL | H2 記憶體資料庫 |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | 後台帳密 | `admin` / 啟動時隨機產生並印在 log |
| `JWT_SECRET` | 後台登入簽章金鑰，至少 32 字元 | 每次啟動隨機 |
| `FRONTEND_URL` | 前端網址（跨網域白名單、付款後導回） | `http://localhost:3210` |
| `PUBLIC_URL` | 後端對外網址，綠界背景通知要打得到 | `http://localhost:8080` |
| `ECPAY_MERCHANT_ID` / `ECPAY_HASH_KEY` / `ECPAY_HASH_IV` / `ECPAY_ACTION_URL` | 綠界商店 | 綠界官方公開測試商店 |
| `LINE_CHANNEL_ACCESS_TOKEN` / `LINE_CHANNEL_SECRET` | LINE 官方帳號 | 空白＝只記錄不發送 |
| `APP_ENROLL_LIMIT_PER_HOUR` | 同一 IP 每小時最多報名幾筆 | 20 |

正式上線一定要換掉綠界測試商店、設定 `ADMIN_PASSWORD`、`JWT_SECRET`。

## 測試

```powershell
cd api
mvn test
```

25 個測試：金額計算、狀態機、綠界官方檢查碼範例、報名驗證、額滿、40 人同時搶 5 個名額、後台權限與登入限速、CORS、課程 CRUD 保護、逾期排程、付款通知冪等與併發、偽造簽章／金額不符、LINE 簽章與綁定防搶。

壓力測試：`python api/loadtest/loadtest.py http://localhost:8080 <後台密碼>`，結果見 `api/loadtest/result.txt`。

## 資安重點

- 金額一律後端計算；名額用條件式更新避免超賣；報名用隨機 token 查詢。
- 綠界通知：驗 CheckMacValue（固定時間比較）、商店代號、金額；已入帳的重送直接回 OK。
- 後台 JWT（HS256、8 小時）、預設拒絕所有未列出的路徑、登入每分鐘 5 次。
- 報名每 IP 每小時有上限，避免假報名佔名額；LINE 綁定每帳號每小時 5 次、已綁定不能被搶。
- 教室資料的 LINE 連結前後端都限制 https。
- 已知限制：限速是單機記憶體版；前端還沒有 CSP；後台 token 存在 sessionStorage。

## 介紹素材

- `marketing/images/slide-01.png` ～ `slide-08.png`：1080×1350 介紹圖
- `marketing/intro-video.webm`：約 29 秒介紹影片
- 重新產生：`node marketing/capture.mjs`（截畫面）→ `node marketing/render-slides.mjs` → `node marketing/render-video.mjs`
