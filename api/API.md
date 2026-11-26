# 蠟筆森林 API 設計

Base path：`/api`。JSON 用 camelCase。錯誤統一格式：

```json
{ "code": "COURSE_FULL", "message": "這期額滿了" }
```

| HTTP | code | 何時 |
|---|---|---|
| 400 | `VALIDATION_FAILED` | 欄位格式錯（附 `fields`） |
| 401 | `UNAUTHORIZED` | 後台沒帶或帶錯 token |
| 404 | `NOT_FOUND` | 找不到 |
| 409 | `COURSE_FULL` | 名額滿 |
| 409 | `ILLEGAL_TRANSITION` | 狀態機不允許這個轉換 |
| 409 | `AGE_MISMATCH` | 孩子年齡不符合課程年齡組 |
| 409 | `IN_USE` | 刪除有人報名的課程、還在教課的老師 |
| 429 | `TOO_MANY_REQUESTS` | 登入嘗試太多次 |

## 驗證方式
- 公開 API 不用登入。
- 後台：`POST /api/admin/login` 拿到 JWT（HS256、8 小時），之後帶 `Authorization: Bearer <token>`。帳密與簽章金鑰都從環境變數讀。
- 家長查自己的報名用隨機 `token`（不是流水號），避免被猜到別人的資料。

## 公開

### `GET /api/public/catalog`
前台一次拿齊：公開中的課程（含方案、加購、剩餘名額）、老師、教室資料。

### `POST /api/enrollments`
```json
{ "childName": "可可", "childAge": 9, "parentName": "王小姐", "phone": "0912345678",
  "courseId": 3, "planId": 7, "addOnIds": [3], "siblingDiscount": true }
```
→ `201`
```json
{ "token": "q8Zk…", "status": "PENDING", "total": 3928, "dueAt": "2026-11-29T10:00:00Z",
  "lineBindCode": "482913" }
```
金額後端算：方案價 − 手足折扣（學費 10%，四捨五入）＋ 加購。名額用 `UPDATE course SET enrolled = enrolled + 1 WHERE id = ? AND enrolled < capacity` 原子保留。

### `GET /api/enrollments/{token}`
查狀態（付款完成頁輪詢用）。

### `POST /api/enrollments/{token}/checkout`
→ 綠界 AIO 表單欄位，前端用 POST 表單送出到 `action`。
```json
{ "action": "https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5", "fields": { "MerchantID": "3002607", "MerchantTradeNo": "CF…", "CheckMacValue": "…" } }
```
每次結帳產生新的 `MerchantTradeNo`（綠界不接受重複），全部記在 `payment` 表。

### `POST /api/payments/ecpay/notify`（綠界背景通知，form-urlencoded）
1. 驗 `CheckMacValue`，不對 → `0|CheckMacValue Error`
2. 找 `MerchantTradeNo`，金額要等於報名總額
3. `RtnCode=1` 且報名可轉「已繳」→ 改狀態、推 LINE；已經是「已繳」→ 不動作（冪等）
4. 回 `1|OK`

### `POST /api/line/webhook`
驗 `X-Line-Signature`。家長傳「綁定 482913」→ 把 LINE userId 綁到該筆報名。

## 後台（需 Bearer token）

| Method | Path | 說明 |
|---|---|---|
| POST | `/api/admin/login` | `{username,password}` → `{token}`，同 IP 每分鐘最多 5 次 |
| GET | `/api/admin/courses` | 全部課程（含不公開） |
| POST | `/api/admin/courses` | 新增（含 plans、addOns） |
| PUT | `/api/admin/courses/{id}` | 整筆更新；名額不能小於已報名數 |
| DELETE | `/api/admin/courses/{id}` | 有人報名 → 409 `IN_USE` |
| GET/POST/PUT/DELETE | `/api/admin/teachers[/{id}]` | 老師 |
| GET/PUT | `/api/admin/info` | 教室資料（小白板）；`lineUrl` 必須 https |
| GET | `/api/admin/enrollments?status=PENDING` | 報名列表 |
| POST | `/api/admin/enrollments/{id}/transitions` | `{ "to": "PAID" }` 手動改狀態 |

## 繳費狀態機

```mermaid
stateDiagram-v2
  [*] --> PENDING: 建立報名（保留名額）
  PENDING --> PAID: 綠界付款成功 / 老闆收現金
  PENDING --> OVERDUE: 超過繳費期限（排程）
  OVERDUE --> PAID: 晚一點付款
  PAID --> REFUNDED: 老闆退費（釋出名額）
```
其他轉換一律 409。`enrollment` 有 `@Version` 樂觀鎖，兩個請求同時改同一筆時只有一個成功。

## 資料表

```mermaid
erDiagram
  teacher ||--o{ course : teaches
  course ||--o{ plan : has
  course ||--o{ add_on : has
  course ||--o{ enrollment : receives
  plan ||--o{ enrollment : chosen
  enrollment ||--o{ enrollment_add_on : includes
  add_on ||--o{ enrollment_add_on : ""
  enrollment ||--o{ payment : "checkout attempts"
  enrollment ||--o{ notification : "LINE pushes"
```

| 表 | 重點欄位 | 索引／限制 |
|---|---|---|
| teacher | id, name, title, bio | |
| course | id, name, summary, age_group, teacher_id, schedule, capacity, enrolled, art, published | CHECK enrolled ≤ capacity |
| plan | id, course_id, name, lessons, price | |
| add_on | id, course_id, name, price | |
| classroom_info | id=1, address, phone, line_url, hours, announcement | 單列 |
| enrollment | id, token, child_name, child_age, parent_name, phone, course_id, plan_id, sibling_discount, total, status, due_at, line_user_id, line_bind_code, version, created_at | UNIQUE token、UNIQUE line_bind_code、INDEX (status, due_at) |
| enrollment_add_on | enrollment_id, add_on_id, price_snapshot | PK 兩欄 |
| payment | id, enrollment_id, merchant_trade_no, amount, status, rtn_code, trade_no, paid_at | UNIQUE merchant_trade_no |
| notification | id, enrollment_id, kind, status, retry_key, error, created_at | UNIQUE (enrollment_id, kind) 避免重複推播 |

報名當下的方案價、加購價會存快照（`total`、`price_snapshot`），老闆之後改價不影響已報名的金額。
