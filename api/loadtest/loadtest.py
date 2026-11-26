"""
蠟筆森林 後端壓力測試（只用 Python 標準函式庫）。

用法：先啟動後端（APP_ENROLL_LIMIT_PER_HOUR 調高，否則會被報名限速擋下），再執行
    python loadtest.py http://localhost:8080 <admin 密碼>

三個情境：
1. 瀏覽課程：50 個同時連線，共 3000 次 GET /api/public/catalog
2. 搶名額：名額 10 的課，200 人同時報名 → 必須剛好 10 人成功
3. 重複付款通知：同一筆訂單 50 則綠界通知同時打進來 → 只能入帳一次、只發一則通知
"""

import hashlib
import json
import statistics
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8080"
ADMIN_PW = sys.argv[2] if len(sys.argv) > 2 else ""
HASH_KEY, HASH_IV = "pwFHCqoQZGmho4w6", "EkRm7iFT261dpevs"  # 綠界公開測試金鑰


def req(method, path, body=None, headers=None, form=False):
    headers = dict(headers or {})
    data = None
    if body is not None:
        if form:
            data = urllib.parse.urlencode(body).encode()
            headers["Content-Type"] = "application/x-www-form-urlencoded"
        else:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
    r = urllib.request.Request(BASE + path, data=data, headers=headers, method=method)
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(r, timeout=30) as res:
            return res.status, res.read().decode(), time.perf_counter() - t0
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode(), time.perf_counter() - t0


def check_mac(p):
    s = "&".join(f"{k}={p[k]}" for k in sorted(p, key=str.lower) if k != "CheckMacValue")
    raw = f"HashKey={HASH_KEY}&{s}&HashIV={HASH_IV}"
    return hashlib.sha256(urllib.parse.quote_plus(raw, safe="-_.!*()").lower().encode()).hexdigest().upper()


def pct(values, p):
    values = sorted(values)
    return values[min(len(values) - 1, int(len(values) * p))]


def scenario_browse():
    n, workers = 3000, 50
    t0 = time.perf_counter()
    with ThreadPoolExecutor(workers) as pool:
        results = list(pool.map(lambda _: req("GET", "/api/public/catalog"), range(n)))
    elapsed = time.perf_counter() - t0
    lat = [r[2] * 1000 for r in results]
    errors = sum(1 for r in results if r[0] != 200)
    print(f"[瀏覽課程] {n} 次 / {workers} 併發：{n / elapsed:.0f} req/s，"
          f"p50 {statistics.median(lat):.0f} ms，p95 {pct(lat, .95):.0f} ms，p99 {pct(lat, .99):.0f} ms，錯誤 {errors}")
    return errors == 0


def admin_token():
    s, body, _ = req("POST", "/api/admin/login", {"username": "admin", "password": ADMIN_PW})
    assert s == 200, f"登入失敗 {s} {body}"
    return json.loads(body)["token"]


def new_course(token, capacity):
    s, body, _ = req("POST", "/api/admin/courses", {
        "name": "壓測課", "summary": "", "ageGroup": "KIDS", "teacherId": 1, "schedule": "測試",
        "capacity": capacity, "art": "crayon", "published": True,
        "plans": [{"name": "單堂", "lessons": 1, "price": 500}], "addOns": [],
    }, {"Authorization": "Bearer " + token})
    assert s == 201, body
    c = json.loads(body)
    return c["id"], c["plans"][0]["id"]


def enroll(course, plan):
    return req("POST", "/api/enrollments", {
        "childName": "壓測", "childAge": 8, "parentName": "壓測家長", "phone": "0912345678",
        "courseId": course, "planId": plan, "addOnIds": [], "siblingDiscount": False,
    })


def scenario_rush(token):
    course, plan = new_course(token, 10)
    with ThreadPoolExecutor(100) as pool:
        results = list(pool.map(lambda _: enroll(course, plan), range(200)))
    ok = sum(1 for r in results if r[0] == 201)
    full = sum(1 for r in results if r[0] == 409)
    other = len(results) - ok - full
    lat = [r[2] * 1000 for r in results]
    print(f"[搶名額] 名額 10、200 人同時報名：成功 {ok}、額滿 {full}、其他 {other}，p95 {pct(lat, .95):.0f} ms")
    return ok == 10 and other == 0


def scenario_duplicate_notify(token):
    course, plan = new_course(token, 5)
    s, body, _ = enroll(course, plan)
    e = json.loads(body)
    s, body, _ = req("POST", f"/api/enrollments/{e['token']}/checkout")
    fields = json.loads(body)["fields"]
    n = {"MerchantID": "3002607", "MerchantTradeNo": fields["MerchantTradeNo"], "RtnCode": "1", "RtnMsg": "Succeeded",
         "TradeNo": "2411", "TradeAmt": fields["TotalAmount"], "PaymentDate": "2026/11/26 18:00:00",
         "PaymentType": "Credit_CreditCard", "SimulatePaid": "1"}
    n["CheckMacValue"] = check_mac(n)
    with ThreadPoolExecutor(50) as pool:
        results = list(pool.map(lambda _: req("POST", "/api/payments/ecpay/notify", n, form=True), range(50)))
    ok = sum(1 for r in results if r[1] == "1|OK")
    s, body, _ = req("GET", f"/api/enrollments/{e['token']}")
    status = json.loads(body)["status"]
    s, body, _ = req("GET", "/api/admin/enrollments?status=PAID", headers={"Authorization": "Bearer " + token})
    paid_rows = sum(1 for x in json.loads(body) if x["courseId"] == course)
    print(f"[重複付款通知] 50 則同時送達：回 1|OK {ok} 則（其餘為衝突，綠界會重送），報名狀態 {status}，已繳筆數 {paid_rows}")
    return status == "PAID" and paid_rows == 1


if __name__ == "__main__":
    tok = admin_token()
    results = [scenario_browse(), scenario_rush(tok), scenario_duplicate_notify(tok)]
    print("全部通過" if all(results) else "有情境沒通過")
    sys.exit(0 if all(results) else 1)
