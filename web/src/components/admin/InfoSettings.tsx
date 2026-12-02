"use client";

import { useState } from "react";
import { api, useDB } from "@/lib/store";
import type { ClassroomInfo } from "@/lib/types";
import { useUnsavedWarning } from "@/lib/useUnsavedWarning";

const fields: { key: keyof ClassroomInfo; label: string; hint?: string; long?: boolean; max: number }[] = [
  { key: "announcement", label: "最新公告", hint: "例：「颱風天停課，補課時間另行通知」。留空就不顯示。", long: true, max: 100 },
  { key: "address", label: "地址", max: 80 },
  { key: "phone", label: "電話", max: 20 },
  { key: "hours", label: "上課與營業時間", max: 80 },
  { key: "lineUrl", label: "LINE 官方帳號連結", hint: "以 https:// 開頭，例如 https://lin.ee/xxxx", max: 200 },
];

export function InfoSettings() {
  const { info } = useDB();
  // 從瀏覽器讀到資料後 info 會換一份，用 key 讓表單重新帶入
  return <InfoForm key={JSON.stringify(info)} info={info} />;
}

function InfoForm({ info }: { info: ClassroomInfo }) {
  const [form, setForm] = useState<ClassroomInfo>(info);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  useUnsavedWarning(JSON.stringify(form) !== JSON.stringify(info) && !saved);

  function save(e: React.FormEvent) {
    e.preventDefault();
    const url = form.lineUrl.trim();
    if (url && !/^https:\/\/[^\s]+$/.test(url)) {
      setError("連結要以 https:// 開頭");
      document.getElementById("lineUrl")?.focus();
      return;
    }
    setError("");
    api.saveInfo({ ...form, lineUrl: url });
    setSaved(true);
  }

  return (
    <form className="editor" onSubmit={save} noValidate>
      <header className="admin-head">
        <h1>教室資料</h1>
        <p className="muted">這些會常常變動的資訊，你可以自己改。教室名稱、Logo、配色請聯絡網站製作者。</p>
      </header>
      <div className="form-grid">
        {fields.map((f) => (
          <div key={f.key} className={`field ${f.long ? "span-2" : ""}`}>
            <label htmlFor={f.key}>{f.label}</label>
            {f.long ? (
              <textarea id={f.key} className="input" value={form[f.key]} maxLength={f.max} onChange={(e) => { setSaved(false); setForm({ ...form, [f.key]: e.target.value }); }} />
            ) : (
              <input
                id={f.key}
                className="input"
                type={f.key === "lineUrl" ? "url" : "text"}
                value={form[f.key]}
                maxLength={f.max}
                onChange={(e) => { setSaved(false); setForm({ ...form, [f.key]: e.target.value }); }}
                aria-invalid={f.key === "lineUrl" && !!error}
                aria-describedby={f.key === "lineUrl" && error ? "lineUrl-err" : undefined}
              />
            )}
            {f.key === "lineUrl" && error ? <p id="lineUrl-err" className="error">{error}</p> : f.hint && <p className="hint">{f.hint}</p>}
          </div>
        ))}
      </div>
      <div className="editor-actions">
        <p className="admin-notice-inline" role="status">
          {saved ? "已儲存，前台已經更新。" : ""}
        </p>
        <button type="submit" className="btn btn-primary">
          儲存
        </button>
      </div>
    </form>
  );
}
