"use client";

import { useState } from "react";
import { money } from "@/lib/pricing";
import { actionLabel, statusLabel, transitions } from "@/lib/status";
import { api, useDB } from "@/lib/store";
import type { PaymentStatus } from "@/lib/types";

const tabs: ("all" | PaymentStatus)[] = ["all", "pending", "overdue", "paid", "refunded"];

// 固定用台灣時區，伺服器和瀏覽器算出來才會一樣
const dateFmt = new Intl.DateTimeFormat("zh-TW", { timeZone: "Asia/Taipei", month: "numeric", day: "numeric" });
const fmtDate = (iso: string) => dateFmt.format(new Date(iso));

export function EnrollmentBoard() {
  const { enrollments, courses } = useDB();
  const [tab, setTab] = useState<"all" | PaymentStatus>("all");
  const [notice, setNotice] = useState("");

  const count = (s: PaymentStatus) => enrollments.filter((e) => e.status === s).length;
  const shown = enrollments.filter((e) => tab === "all" || e.status === tab);
  const owed = enrollments
    .filter((e) => e.status === "pending" || e.status === "overdue")
    .reduce((sum, e) => sum + e.total, 0);

  function change(id: string, to: PaymentStatus, child: string) {
    if (to === "refunded" && !confirm(`確定要幫${child}退費嗎？退費後不能再改回已繳。`)) return;
    api.setStatus(id, to);
    setNotice(`已把${child}改成「${statusLabel[to]}」，也用 LINE 通知家長了（示範）。`);
  }

  return (
    <>
      <header className="admin-head">
        <h1>報名與繳費</h1>
        <p className="muted">
          還沒收到的錢：<strong className="num">{money(owed)}</strong>，共 {count("pending") + count("overdue")} 筆
        </p>
      </header>

      <div className="filter-row" role="group" aria-label="依繳費狀態篩選">
        {tabs.map((t) => (
          <button key={t} type="button" className="chip" aria-pressed={tab === t} onClick={() => setTab(t)}>
            {t === "all" ? "全部" : statusLabel[t]}
            <span className="num chip-count">{t === "all" ? enrollments.length : count(t)}</span>
          </button>
        ))}
      </div>

      <p className="sr-only" role="status">
        {notice}
      </p>
      {notice && (
        <p className="admin-notice" aria-hidden="true">
          {notice}
        </p>
      )}

      {shown.length === 0 ? (
        <p className="empty">這個狀態目前沒有報名。</p>
      ) : (
        <div className="table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th scope="col">報名日</th>
                <th scope="col">孩子</th>
                <th scope="col">課程與方案</th>
                <th scope="col">家長</th>
                <th scope="col" className="right">金額</th>
                <th scope="col">狀態</th>
                <th scope="col">
                  <span className="sr-only">操作</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((e) => {
                const c = courses.find((x) => x.id === e.courseId);
                const plan = c?.plans.find((p) => p.id === e.planId);
                return (
                  <tr key={e.id}>
                    <td className="num" data-label="報名日"><span className="cell">{fmtDate(e.createdAt)}</span></td>
                    <td data-label="孩子"><span className="cell">
                      {e.childName}
                      <span className="small muted num">（{e.childAge} 歲）</span>
                    </span></td>
                    <td data-label="課程"><span className="cell">
                      {c?.name ?? "（已刪除的課程）"}
                      <span className="small muted block">
                        {plan?.name}
                        {e.siblingDiscount && " · 手足 9 折"}
                        {e.addOnIds.length > 0 && " · 含材料包"}
                      </span>
                    </span></td>
                    <td data-label="家長"><span className="cell">
                      {e.parentName}
                      <span className="small muted block num">{e.phone}</span>
                    </span></td>
                    <td className="num right" data-label="金額"><span className="cell">{money(e.total)}</span></td>
                    <td data-label="狀態"><span className="cell">
                      <span className={`status status-${e.status}`}>{statusLabel[e.status]}</span>
                    </span></td>
                    <td className="row-actions">
                      {transitions[e.status].map((to) => (
                        <button
                          key={to}
                          type="button"
                          className={`btn btn-sm ${to === "refunded" ? "btn-danger" : ""}`}
                          onClick={() => change(e.id, to, e.childName)}
                        >
                          {actionLabel[to]}
                        </button>
                      ))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="small muted admin-foot">
        正式版：家長付款後，綠界會通知後端自動改成「已繳」；過了繳費期限自動變「逾期」並用 LINE 提醒家長。狀態只能照規則往前走，已退費的單不能再收一次錢。
      </p>
    </>
  );
}
