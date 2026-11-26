"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { brand } from "@/lib/brand";
import { money } from "@/lib/pricing";
import { remote } from "@/lib/remote";
import { REMOTE, useDB } from "@/lib/store";

type Result = Awaited<ReturnType<typeof remote.enrollment>>;

/** 從綠界付款頁回來後：綠界的背景通知可能晚幾秒到，所以每 3 秒查一次，最多一分鐘。 */
export function EnrollResult() {
  const token = useSearchParams().get("token") ?? "";
  const { info } = useDB();
  const [result, setResult] = useState<Result | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!REMOTE || !token) return;
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      try {
        const r = await remote.enrollment(token);
        setResult(r);
        if (r.status !== "PAID" && ++tries < 20) timer = setTimeout(poll, 3000);
      } catch {
        setFailed(true);
      }
    };
    void poll();
    return () => clearTimeout(timer);
  }, [token]);

  if (!REMOTE || !token || failed) {
    return (
      <div className="panel card">
        <p>找不到這筆報名。如果已經付款，請加教室 LINE 告訴我們，我們會幫你確認。</p>
        <Link href="/" className="btn">
          回首頁
        </Link>
      </div>
    );
  }

  if (!result) return <p className="muted">查詢中…</p>;

  const paid = result.status === "PAID";
  return (
    <div className="panel card done">
      <h2>{paid ? "付款成功，報名完成！" : "還沒收到付款結果"}</h2>
      <p>
        {paid
          ? `已收到 ${money(result.total)}，位子已經幫你保留好了。`
          : "如果你剛付完款，請稍等幾秒，這頁會自動更新。若付款沒有完成，可以重新報名一次。"}
      </p>
      {!result.lineBound && (
        <div className="line-mock">
          <p>
            <strong>最後一步：綁定 LINE 收通知</strong>
          </p>
          <p>
            加入{brand.shortName}的 LINE 官方帳號，傳送：<strong className="num">綁定 {result.lineBindCode}</strong>
          </p>
          {/^https:\/\//.test(info.lineUrl) && (
            <a href={info.lineUrl} className="btn btn-primary btn-sm" target="_blank" rel="noopener noreferrer">
              加 LINE 好友
            </a>
          )}
        </div>
      )}
      <div className="panel-actions">
        <Link href="/" className="btn">
          回首頁
        </Link>
      </div>
    </div>
  );
}
