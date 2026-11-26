"use client";

// 資料層有兩種模式：
// 1. 示範模式（預設）：資料存在瀏覽器 localStorage，不需要後端，適合放在靜態網站展示。
// 2. 後端模式：設定 NEXT_PUBLIC_API_URL 後，讀寫都走 Java 後端（remote.ts）。
// 畫面只認得 useDB() 和 api，不用知道現在是哪一種。

import { useSyncExternalStore } from "react";
import { quote } from "./pricing";
import { API_URL, ApiError, adminToken, remote } from "./remote";
import {
  seedCourses,
  seedEnrollments,
  seedInfo,
  seedTeachers,
} from "./seed";
import type {
  ClassroomInfo,
  Course,
  Enrollment,
  PaymentStatus,
  Teacher,
} from "./types";

export interface DB {
  courses: Course[];
  teachers: Teacher[];
  info: ClassroomInfo;
  enrollments: Enrollment[];
}

const KEY = "crayon-forest-demo-v1";

function seed(): DB {
  const courses = structuredClone(seedCourses);
  const enrollments = seedEnrollments.map((e) => {
    const c = courses.find((x) => x.id === e.courseId)!;
    return { ...e, total: quote(c, e.planId, e.addOnIds, e.siblingDiscount).total };
  });
  return {
    courses,
    teachers: structuredClone(seedTeachers),
    info: { ...seedInfo },
    enrollments,
  };
}

const serverSnapshot = seed();
let db: DB = serverSnapshot;
let loaded = false;
const listeners = new Set<() => void>();

export const REMOTE = API_URL !== "";

function commitRemote(partial: Partial<DB>) {
  db = { ...db, ...partial };
  listeners.forEach((l) => l());
}

/** 後端模式：重新抓公開資料；有後台 token 時也抓後台資料。 */
export async function refresh() {
  if (!REMOTE) return;
  try {
    if (adminToken.get()) {
      commitRemote(await remote.adminData());
    } else {
      commitRemote(await remote.catalog());
    }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) {
      commitRemote(await remote.catalog());
      return;
    }
    console.error(e);
  }
}

async function run(task: () => Promise<unknown>) {
  try {
    await task();
  } catch (e) {
    alert(e instanceof ApiError ? e.message : "連線失敗，請稍後再試");
  } finally {
    await refresh();
  }
}

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  if (REMOTE) {
    db = { ...db, enrollments: [] };
    void refresh();
    return;
  }
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) db = JSON.parse(raw) as DB;
  } catch {
    db = seed();
  }
}

function commit(next: DB) {
  db = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* 無痕模式存不了也沒關係，這次瀏覽仍可用 */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  load();
  listeners.add(l);
  // 第一次掛上時，若 localStorage 有資料，通知畫面更新
  queueMicrotask(l);
  return () => listeners.delete(l);
}

export function useDB(): DB {
  return useSyncExternalStore(
    subscribe,
    () => db,
    () => serverSnapshot,
  );
}

const newId = (p: string) =>
  `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const api = {
  saveCourse(course: Course) {
    if (REMOTE) return void run(() => remote.saveCourse(course, !db.courses.some((c) => c.id === course.id)));
    const exists = db.courses.some((c) => c.id === course.id);
    commit({
      ...db,
      courses: exists
        ? db.courses.map((c) => (c.id === course.id ? course : c))
        : [...db.courses, course],
    });
  },
  deleteCourse(id: string) {
    if (REMOTE) return void run(() => remote.deleteCourse(id));
    commit({ ...db, courses: db.courses.filter((c) => c.id !== id) });
  },
  saveTeacher(t: Teacher) {
    if (REMOTE) return void run(() => remote.saveTeacher(t, !db.teachers.some((x) => x.id === t.id)));
    const exists = db.teachers.some((x) => x.id === t.id);
    commit({
      ...db,
      teachers: exists
        ? db.teachers.map((x) => (x.id === t.id ? t : x))
        : [...db.teachers, t],
    });
  },
  deleteTeacher(id: string) {
    if (REMOTE) return void run(() => remote.deleteTeacher(id));
    commit({ ...db, teachers: db.teachers.filter((t) => t.id !== id) });
  },
  saveInfo(info: ClassroomInfo) {
    if (REMOTE) return void run(() => remote.saveInfo(info));
    commit({ ...db, info });
  },
  createEnrollment(
    e: Omit<Enrollment, "id" | "createdAt" | "status" | "lineNotified" | "total">,
  ): Enrollment {
    const course = db.courses.find((c) => c.id === e.courseId)!;
    const enrollment: Enrollment = {
      ...e,
      id: newId("e"),
      createdAt: new Date().toISOString(),
      total: quote(course, e.planId, e.addOnIds, e.siblingDiscount).total,
      status: "pending",
      lineNotified: false,
    };
    commit({
      ...db,
      enrollments: [enrollment, ...db.enrollments],
      courses: db.courses.map((c) =>
        c.id === course.id ? { ...c, enrolled: c.enrolled + 1 } : c,
      ),
    });
    return enrollment;
  },
  setStatus(id: string, status: PaymentStatus) {
    if (REMOTE) return void run(() => remote.setStatus(id, status));
    commit({
      ...db,
      enrollments: db.enrollments.map((e) =>
        e.id === id ? { ...e, status, lineNotified: true } : e,
      ),
    });
  },
  reset() {
    if (REMOTE) return void refresh();
    commit(seed());
  },
  newId,
};
