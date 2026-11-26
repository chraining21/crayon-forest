"use client";

import Link from "next/link";
import { useState } from "react";
import { ageGroups } from "@/lib/brand";
import { money } from "@/lib/pricing";
import { useDB } from "@/lib/store";
import type { AgeGroup, Course } from "@/lib/types";
import { CourseArt } from "./Doodles";

export function Announcement() {
  const { info } = useDB();
  if (!info.announcement.trim()) return null;
  return (
    <div className="wrap">
      <p className="announcement card" role="status">
        <strong>公告</strong>
        {info.announcement}
      </p>
    </div>
  );
}

const filters: { id: "all" | AgeGroup; label: string }[] = [
  { id: "all", label: "全部" },
  { id: "toddler", label: `${ageGroups.toddler.label} ${ageGroups.toddler.range}` },
  { id: "kids", label: `${ageGroups.kids.label} ${ageGroups.kids.range}` },
];

export function seatsLeft(c: Course) {
  return Math.max(0, c.capacity - c.enrolled);
}

export function fromPrice(c: Course) {
  const prices = c.plans.map((p) => p.price).filter((p): p is number => p !== null);
  return prices.length ? Math.min(...prices) : null;
}

export function CourseList() {
  const { courses, teachers } = useDB();
  const [filter, setFilter] = useState<"all" | AgeGroup>("all");
  const shown = courses.filter((c) => c.published && (filter === "all" || c.ageGroup === filter));

  return (
    <>
      <div className="filter-row" role="group" aria-label="依年齡篩選">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            className="chip"
            aria-pressed={filter === f.id}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>
      {shown.length === 0 ? (
        <p className="muted">這個年齡目前沒有開課，歡迎加 LINE 詢問下一期。</p>
      ) : (
        <ul className="course-grid">
          {shown.map((c) => {
            const left = seatsLeft(c);
            const teacher = teachers.find((t) => t.id === c.teacherId);
            const from = fromPrice(c);
            return (
              <li key={c.id} className="card course-card">
                <CourseArt art={c.art} label={c.name} />
                <div className="course-body">
                  <span className={`tag tag-${c.ageGroup}`}>
                    {ageGroups[c.ageGroup].label} {ageGroups[c.ageGroup].range}
                  </span>
                  <h3>{c.name}</h3>
                  <p className="muted">{c.summary}</p>
                  <dl className="course-meta">
                    <div>
                      <dt>時間</dt>
                      <dd>{c.schedule}</dd>
                    </div>
                    {teacher && (
                      <div>
                        <dt>老師</dt>
                        <dd>{teacher.name}</dd>
                      </div>
                    )}
                    <div>
                      <dt>名額</dt>
                      <dd className={left === 0 ? "full" : left <= 2 ? "few" : ""}>
                        {left === 0 ? "這期額滿" : `剩 ${left} 位`}
                      </dd>
                    </div>
                  </dl>
                  <div className="course-foot">
                    <p className="num">
                      <strong>{money(from)}</strong> 起
                      <span className="small muted">（示範價）</span>
                    </p>
                    {left === 0 ? (
                      <span className="btn btn-sm" aria-disabled="true">
                        額滿
                      </span>
                    ) : (
                      <Link href={`/enroll?course=${c.id}`} className="btn btn-primary btn-sm">
                        報名這堂
                      </Link>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

export function TeacherList() {
  const { teachers, courses } = useDB();
  return (
    <ul className="teacher-grid">
      {teachers.map((t, i) => (
        <li key={t.id} className="card teacher-card taped">
          <svg className="teacher-face" viewBox="0 0 80 80" role="img" aria-label={`${t.name}的頭像（佔位圖）`}>
            <circle cx="40" cy="40" r="36" fill={i % 2 ? "var(--deco-2)" : "var(--deco-3)"} opacity=".45" />
            <circle cx="40" cy="36" r="14" fill="var(--card)" stroke="var(--ink)" strokeWidth="2.5" />
            <path d="M18 70c4-12 13-18 22-18s18 6 22 18" fill="var(--card)" stroke="var(--ink)" strokeWidth="2.5" />
          </svg>
          <div>
            <h3>{t.name}</h3>
            <p className="small muted">{t.title}</p>
            <p className="teacher-bio">{t.bio}</p>
            <p className="small muted">
              教：{courses.filter((c) => c.teacherId === t.id && c.published).map((c) => c.name).join("、") || "這期沒有排課"}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function VisitInfo() {
  const { info } = useDB();
  return (
    <div className="visit card">
      <dl>
        <div>
          <dt>地址</dt>
          <dd>{info.address}</dd>
        </div>
        <div>
          <dt>上課與營業時間</dt>
          <dd>{info.hours}</dd>
        </div>
        <div>
          <dt>電話</dt>
          <dd>{info.phone}</dd>
        </div>
      </dl>
      {/^https:\/\//.test(info.lineUrl) ? (
        <a href={info.lineUrl} className="btn btn-primary" target="_blank" rel="noopener noreferrer">
          加 LINE 問問題
        </a>
      ) : (
        <p className="small muted">示範網站沒有連到真的 LINE 帳號，正式版這裡是「加 LINE 好友」按鈕。</p>
      )}
    </div>
  );
}
