"use client";

import { useRef, useState } from "react";
import { ageGroups } from "@/lib/brand";
import { money } from "@/lib/pricing";
import { api, useDB } from "@/lib/store";
import type { Course } from "@/lib/types";
import { useUnsavedWarning } from "@/lib/useUnsavedWarning";

const arts: { id: Course["art"]; label: string }[] = [
  { id: "crayon", label: "蠟筆" },
  { id: "clay", label: "黏土" },
  { id: "watercolor", label: "水彩" },
  { id: "sketch", label: "素描" },
  { id: "collage", label: "拼貼" },
];

function blank(teacherId: string): Course {
  const id = api.newId("c");
  return {
    id,
    name: "",
    summary: "",
    ageGroup: "kids",
    teacherId,
    schedule: "",
    capacity: 10,
    enrolled: 0,
    plans: [{ id: api.newId("p"), name: "一期 8 堂", lessons: 8, price: null }],
    addOns: [],
    art: "crayon",
    published: false,
  };
}

const toPrice = (v: string) => (v.trim() === "" ? null : Number(v));

export function CourseManager() {
  const { courses, teachers } = useDB();
  const [draft, setDraft] = useState<Course | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  useUnsavedWarning(draft !== null);

  function edit(c: Course) {
    setErrors({});
    setNotice("");
    setDraft(structuredClone(c));
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>("input")?.focus());
  }

  function set<K extends keyof Course>(k: K, v: Course[K]) {
    setDraft((d) => (d ? { ...d, [k]: v } : d));
  }

  function validate(c: Course) {
    const e: Record<string, string> = {};
    if (!c.name.trim()) e.name = "請填課程名稱";
    if (!c.schedule.trim()) e.schedule = "請填上課時間";
    if (!Number.isInteger(c.capacity) || c.capacity < 1) e.capacity = "名額要是 1 以上的整數";
    else if (c.capacity < c.enrolled) e.capacity = `已經有 ${c.enrolled} 位報名，名額不能少於這個數字`;
    if (c.plans.length === 0) e.plans = "至少要有一個方案";
    c.plans.forEach((p, i) => {
      if (!p.name.trim()) e[`plan-${i}-name`] = "請填方案名稱";
      if (p.price === null || !Number.isInteger(p.price) || p.price < 0) e[`plan-${i}-price`] = "請填 0 以上的整數金額";
      if (!Number.isInteger(p.lessons) || p.lessons < 1) e[`plan-${i}-lessons`] = "堂數至少 1";
    });
    c.addOns.forEach((a, i) => {
      if (!a.name.trim()) e[`addon-${i}-name`] = "請填加購名稱";
      if (a.price === null || !Number.isInteger(a.price) || a.price < 0) e[`addon-${i}-price`] = "請填 0 以上的整數金額";
    });
    return e;
  }

  function save(ev: React.FormEvent) {
    ev.preventDefault();
    if (!draft) return;
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length) {
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("[aria-invalid='true']")?.focus());
      return;
    }
    api.saveCourse({ ...draft, name: draft.name.trim(), schedule: draft.schedule.trim() });
    setNotice(`「${draft.name.trim()}」已儲存，前台馬上看得到${draft.published ? "" : "（目前設為不公開）"}。`);
    setDraft(null);
  }

  function remove(c: Course) {
    if (c.enrolled > 0) {
      alert(`「${c.name}」已經有 ${c.enrolled} 位報名，不能刪除。可以改成「不公開」讓前台看不到。`);
      return;
    }
    if (confirm(`確定要刪除「${c.name}」嗎？刪除後無法復原。`)) {
      api.deleteCourse(c.id);
      setNotice(`已刪除「${c.name}」。`);
    }
  }

  const err = (k: string) =>
    errors[k] ? (
      <p id={`${k}-err`} className="error">
        {errors[k]}
      </p>
    ) : null;
  const inv = (k: string) => ({ "aria-invalid": !!errors[k], "aria-describedby": errors[k] ? `${k}-err` : undefined });

  if (draft) {
    return (
      <form className="editor" ref={formRef} onSubmit={save} noValidate>
        <header className="admin-head">
          <h1>{courses.some((c) => c.id === draft.id) ? "編輯課程" : "新增課程"}</h1>
        </header>

        <div className="form-grid">
          <div className="field span-2">
            <label htmlFor="name">課程名稱</label>
            <input id="name" className="input" value={draft.name} maxLength={30} onChange={(e) => set("name", e.target.value)} {...inv("name")} />
            {err("name")}
          </div>
          <div className="field span-2">
            <label htmlFor="summary">一句話介紹</label>
            <textarea id="summary" className="input" value={draft.summary} maxLength={80} onChange={(e) => set("summary", e.target.value)} />
            <p className="hint">家長在課程卡上看到的說明，80 字以內。</p>
          </div>
          <div className="field">
            <label htmlFor="ageGroup">年齡組</label>
            <select id="ageGroup" className="input" value={draft.ageGroup} onChange={(e) => set("ageGroup", e.target.value as Course["ageGroup"])}>
              {Object.entries(ageGroups).map(([k, g]) => (
                <option key={k} value={k}>
                  {g.label}（{g.range}）
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="teacher">老師</label>
            <select id="teacher" className="input" value={draft.teacherId} onChange={(e) => set("teacherId", e.target.value)}>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="schedule">上課時間</label>
            <input id="schedule" className="input" value={draft.schedule} placeholder="每週六 10:00–11:30" maxLength={40} onChange={(e) => set("schedule", e.target.value)} {...inv("schedule")} />
            {err("schedule")}
          </div>
          <div className="field">
            <label htmlFor="capacity">名額</label>
            <input id="capacity" className="input num" type="number" inputMode="numeric" min={1} value={Number.isNaN(draft.capacity) ? "" : draft.capacity} onChange={(e) => set("capacity", Number(e.target.value))} {...inv("capacity")} />
            {err("capacity") ?? <p className="hint">目前已報名 {draft.enrolled} 位</p>}
          </div>
          <div className="field">
            <label htmlFor="art">課程插畫</label>
            <select id="art" className="input" value={draft.art} onChange={(e) => set("art", e.target.value as Course["art"])}>
              {arts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
            <p className="hint">之後可以換成教室實拍照片。</p>
          </div>
          <label className="option field-toggle">
            <input type="checkbox" checked={draft.published} onChange={(e) => set("published", e.target.checked)} />
            <span>
              <strong>公開在前台</strong>
              <span className="small muted">關掉的話家長看不到，也不能報名</span>
            </span>
          </label>
        </div>

        <fieldset className="sub">
          <legend>方案與價格</legend>
          {err("plans")}
          {draft.plans.map((p, i) => (
            <div key={p.id} className="row-edit">
              <div className="field">
                <label htmlFor={`plan-${i}-name`}>方案名稱</label>
                <input id={`plan-${i}-name`} className="input" value={p.name} maxLength={20} onChange={(e) => set("plans", draft.plans.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} {...inv(`plan-${i}-name`)} />
                {err(`plan-${i}-name`)}
              </div>
              <div className="field">
                <label htmlFor={`plan-${i}-lessons`}>堂數</label>
                <input id={`plan-${i}-lessons`} className="input num" type="number" min={1} value={p.lessons} onChange={(e) => set("plans", draft.plans.map((x, j) => (j === i ? { ...x, lessons: Number(e.target.value) } : x)))} {...inv(`plan-${i}-lessons`)} />
                {err(`plan-${i}-lessons`)}
              </div>
              <div className="field">
                <label htmlFor={`plan-${i}-price`}>價格（元）</label>
                <input id={`plan-${i}-price`} className="input num" type="number" min={0} inputMode="numeric" value={p.price ?? ""} onChange={(e) => set("plans", draft.plans.map((x, j) => (j === i ? { ...x, price: toPrice(e.target.value) } : x)))} {...inv(`plan-${i}-price`)} />
                {err(`plan-${i}-price`)}
              </div>
              <button type="button" className="btn btn-sm btn-ghost btn-danger" onClick={() => set("plans", draft.plans.filter((_, j) => j !== i))}>
                移除<span className="sr-only">方案 {p.name}</span>
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-sm" onClick={() => set("plans", [...draft.plans, { id: api.newId("p"), name: "", lessons: 1, price: null }])}>
            ＋ 新增方案
          </button>
        </fieldset>

        <fieldset className="sub">
          <legend>加購項目</legend>
          {draft.addOns.length === 0 && <p className="hint">還沒有加購，例如「整期材料包」。</p>}
          {draft.addOns.map((a, i) => (
            <div key={a.id} className="row-edit">
              <div className="field">
                <label htmlFor={`addon-${i}-name`}>名稱</label>
                <input id={`addon-${i}-name`} className="input" value={a.name} maxLength={20} onChange={(e) => set("addOns", draft.addOns.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} {...inv(`addon-${i}-name`)} />
                {err(`addon-${i}-name`)}
              </div>
              <div className="field">
                <label htmlFor={`addon-${i}-price`}>價格（元）</label>
                <input id={`addon-${i}-price`} className="input num" type="number" min={0} value={a.price ?? ""} onChange={(e) => set("addOns", draft.addOns.map((x, j) => (j === i ? { ...x, price: toPrice(e.target.value) } : x)))} {...inv(`addon-${i}-price`)} />
                {err(`addon-${i}-price`)}
              </div>
              <button type="button" className="btn btn-sm btn-ghost btn-danger" onClick={() => set("addOns", draft.addOns.filter((_, j) => j !== i))}>
                移除<span className="sr-only">加購 {a.name}</span>
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-sm" onClick={() => set("addOns", [...draft.addOns, { id: api.newId("a"), name: "", price: null }])}>
            ＋ 新增加購
          </button>
          <p className="hint">「兄弟姊妹 9 折」是全教室共用的優惠，會自動出現在每堂課的報名頁。</p>
        </fieldset>

        <div className="editor-actions">
          <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)}>
            取消
          </button>
          <button type="submit" className="btn btn-primary">
            儲存課程
          </button>
        </div>
      </form>
    );
  }

  return (
    <>
      <header className="admin-head admin-head-row">
        <div>
          <h1>課程上架</h1>
          <p className="muted">改完按儲存，前台的課程、價格、名額會馬上跟著變。</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => edit(blank(teachers[0]?.id ?? ""))} disabled={teachers.length === 0}>
          ＋ 新增課程
        </button>
      </header>
      <p className="admin-notice" role="status" hidden={!notice}>
        {notice}
      </p>
      {courses.length === 0 ? (
        <p className="empty">還沒有任何課程，按「新增課程」上架第一堂吧。</p>
      ) : (
        <ul className="admin-list">
          {courses.map((c) => (
            <li key={c.id} className="admin-item">
              <div>
                <p className="item-title">
                  {c.name}
                  {!c.published && <span className="status status-draft">不公開</span>}
                </p>
                <p className="small muted">
                  {ageGroups[c.ageGroup].label} · {c.schedule} · 名額 <span className="num">{c.enrolled}/{c.capacity}</span>
                </p>
                <p className="small muted num">{c.plans.map((p) => `${p.name} ${money(p.price)}`).join("、")}</p>
              </div>
              <div className="row-actions">
                <button type="button" className="btn btn-sm" onClick={() => edit(c)}>
                  編輯<span className="sr-only">{c.name}</span>
                </button>
                <button type="button" className="btn btn-sm btn-ghost btn-danger" onClick={() => remove(c)}>
                  刪除<span className="sr-only">{c.name}</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
