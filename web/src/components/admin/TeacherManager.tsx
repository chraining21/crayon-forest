"use client";

import { useRef, useState } from "react";
import { api, useDB } from "@/lib/store";
import type { Teacher } from "@/lib/types";
import { useUnsavedWarning } from "@/lib/useUnsavedWarning";

export function TeacherManager() {
  const { teachers, courses } = useDB();
  const [draft, setDraft] = useState<Teacher | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const nameRef = useRef<HTMLInputElement>(null);
  useUnsavedWarning(draft !== null);

  function edit(t: Teacher) {
    setError("");
    setNotice("");
    setDraft({ ...t });
    requestAnimationFrame(() => nameRef.current?.focus());
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (!draft.name.trim()) {
      setError("請填老師的稱呼");
      nameRef.current?.focus();
      return;
    }
    api.saveTeacher({ ...draft, name: draft.name.trim() });
    setNotice(`已儲存「${draft.name.trim()}」。`);
    setDraft(null);
  }

  function remove(t: Teacher) {
    const teaching = courses.filter((c) => c.teacherId === t.id);
    if (teaching.length) {
      alert(`${t.name}還在教「${teaching.map((c) => c.name).join("、")}」，請先把這些課換給別的老師。`);
      return;
    }
    if (confirm(`確定要刪除${t.name}嗎？`)) {
      api.deleteTeacher(t.id);
      setNotice(`已刪除${t.name}。`);
    }
  }

  if (draft) {
    return (
      <form className="editor" onSubmit={save} noValidate>
        <header className="admin-head">
          <h1>{teachers.some((t) => t.id === draft.id) ? "編輯老師" : "新增老師"}</h1>
        </header>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="tname">稱呼</label>
            <input
              id="tname"
              ref={nameRef}
              className="input"
              value={draft.name}
              maxLength={20}
              placeholder="例：小樹老師"
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              aria-invalid={!!error}
              aria-describedby={error ? "tname-err" : undefined}
            />
            {error && <p id="tname-err" className="error">{error}</p>}
          </div>
          <div className="field">
            <label htmlFor="ttitle">專長</label>
            <input id="ttitle" className="input" value={draft.title} maxLength={30} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </div>
          <div className="field span-2">
            <label htmlFor="tbio">介紹</label>
            <textarea id="tbio" className="input" value={draft.bio} maxLength={200} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
            <p className="hint">200 字以內。照片上傳等接上後端後開放。</p>
          </div>
        </div>
        <div className="editor-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
            取消
          </button>
          <button type="submit" className="btn btn-primary">
            儲存老師
          </button>
        </div>
      </form>
    );
  }

  return (
    <>
      <header className="admin-head admin-head-row">
        <div>
          <h1>老師</h1>
          <p className="muted">前台「陪孩子畫畫的人」會顯示這裡的資料。</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => edit({ id: api.newId("t"), name: "", title: "", bio: "" })}>
          ＋ 新增老師
        </button>
      </header>
      <p className="admin-notice" role="status" hidden={!notice}>
        {notice}
      </p>
      {teachers.length === 0 ? (
        <p className="empty">還沒有老師資料。</p>
      ) : (
        <ul className="admin-list">
          {teachers.map((t) => (
            <li key={t.id} className="admin-item">
              <div>
                <p className="item-title">{t.name}</p>
                <p className="small muted">{t.title || "（未填專長）"}</p>
              </div>
              <div className="row-actions">
                <button type="button" className="btn btn-sm" onClick={() => edit(t)}>
                  編輯<span className="sr-only">{t.name}</span>
                </button>
                <button type="button" className="btn btn-sm btn-ghost btn-danger" onClick={() => remove(t)}>
                  刪除<span className="sr-only">{t.name}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
