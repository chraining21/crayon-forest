// 接 Java 後端（api/）的版本。設定 NEXT_PUBLIC_API_URL 時才會用到。
// 後端的欄位名稱跟這裡大致一樣，只有 id 是數字、列舉是大寫，在這裡轉換。

import type { AddOn, AgeGroup, ClassroomInfo, Course, Enrollment, PaymentStatus, Plan, Teacher } from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";
const TOKEN_KEY = "crayon-forest-admin-token";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const adminToken = {
  get: () => (typeof window === "undefined" ? null : sessionStorage.getItem(TOKEN_KEY)),
  set: (t: string) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

async function call<T>(path: string, init: RequestInit & { admin?: boolean } = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (init.admin) {
    const t = adminToken.get();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (res.status === 401 && init.admin) {
    adminToken.clear();
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.code ?? "ERROR", body.message ?? "連線失敗，請稍後再試", body.fields);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

// ---------- 後端資料形狀 ----------

interface ApiPlan { id: number; name: string; lessons: number; price: number }
interface ApiAddOn { id: number; name: string; price: number }
interface ApiCourse {
  id: number; name: string; summary: string; ageGroup: "TODDLER" | "KIDS"; teacherId: number; schedule: string;
  capacity: number; enrolled: number; art: Course["art"]; published: boolean; plans: ApiPlan[]; addOns: ApiAddOn[];
}
interface ApiTeacher { id: number; name: string; title: string; bio: string }
interface ApiEnrollment {
  id: number; createdAt: string; childName: string; childAge: number; parentName: string; phone: string;
  courseId: number; planId: number; addOnIds: number[]; siblingDiscount: boolean; total: number;
  status: "PENDING" | "PAID" | "OVERDUE" | "REFUNDED"; lineBound: boolean;
}

const toCourse = (c: ApiCourse): Course => ({
  ...c,
  id: String(c.id),
  teacherId: String(c.teacherId),
  ageGroup: c.ageGroup.toLowerCase() as AgeGroup,
  plans: c.plans.map((p): Plan => ({ ...p, id: String(p.id) })),
  addOns: c.addOns.map((a): AddOn => ({ ...a, id: String(a.id) })),
});

const fromCourse = (c: Course) => ({
  name: c.name,
  summary: c.summary,
  ageGroup: c.ageGroup.toUpperCase(),
  teacherId: Number(c.teacherId),
  schedule: c.schedule,
  capacity: c.capacity,
  art: c.art,
  published: c.published,
  // 前台新增的項目還沒有數字 id，送 null 讓後端新增
  plans: c.plans.map((p) => ({ id: /^\d+$/.test(p.id) ? Number(p.id) : null, name: p.name, lessons: p.lessons, price: p.price ?? 0 })),
  addOns: c.addOns.map((a) => ({ id: /^\d+$/.test(a.id) ? Number(a.id) : null, name: a.name, price: a.price ?? 0 })),
});

const toTeacher = (t: ApiTeacher): Teacher => ({ ...t, id: String(t.id) });

const toEnrollment = (e: ApiEnrollment): Enrollment => ({
  ...e,
  id: String(e.id),
  courseId: String(e.courseId),
  planId: String(e.planId),
  addOnIds: e.addOnIds.map(String),
  status: e.status.toLowerCase() as PaymentStatus,
  lineNotified: e.lineBound,
});

// ---------- 呼叫 ----------

export const remote = {
  async catalog() {
    const c = await call<{ courses: ApiCourse[]; teachers: ApiTeacher[]; info: ClassroomInfo }>("/api/public/catalog");
    return { courses: c.courses.map(toCourse), teachers: c.teachers.map(toTeacher), info: c.info };
  },
  async adminData() {
    const [courses, teachers, info, enrollments] = await Promise.all([
      call<ApiCourse[]>("/api/admin/courses", { admin: true }),
      call<ApiTeacher[]>("/api/admin/teachers", { admin: true }),
      call<ClassroomInfo>("/api/admin/info", { admin: true }),
      call<ApiEnrollment[]>("/api/admin/enrollments", { admin: true }),
    ]);
    return {
      courses: courses.map(toCourse),
      teachers: teachers.map(toTeacher),
      info,
      enrollments: enrollments.map(toEnrollment),
    };
  },
  async login(username: string, password: string) {
    const r = await call<{ token: string }>("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    adminToken.set(r.token);
  },
  saveCourse(c: Course, isNew: boolean) {
    return call(isNew ? "/api/admin/courses" : `/api/admin/courses/${c.id}`, {
      method: isNew ? "POST" : "PUT",
      body: JSON.stringify(fromCourse(c)),
      admin: true,
    });
  },
  deleteCourse: (id: string) => call(`/api/admin/courses/${id}`, { method: "DELETE", admin: true }),
  saveTeacher(t: Teacher, isNew: boolean) {
    return call(isNew ? "/api/admin/teachers" : `/api/admin/teachers/${t.id}`, {
      method: isNew ? "POST" : "PUT",
      body: JSON.stringify({ name: t.name, title: t.title, bio: t.bio }),
      admin: true,
    });
  },
  deleteTeacher: (id: string) => call(`/api/admin/teachers/${id}`, { method: "DELETE", admin: true }),
  saveInfo: (info: ClassroomInfo) =>
    call("/api/admin/info", { method: "PUT", body: JSON.stringify(info), admin: true }),
  setStatus: (id: string, status: PaymentStatus) =>
    call(`/api/admin/enrollments/${id}/transitions`, {
      method: "POST",
      body: JSON.stringify({ to: status.toUpperCase() }),
      admin: true,
    }),
  createEnrollment: (e: {
    childName: string; childAge: number; parentName: string; phone: string;
    courseId: string; planId: string; addOnIds: string[]; siblingDiscount: boolean;
  }) =>
    call<{ token: string; total: number; status: string; lineBindCode: string }>("/api/enrollments", {
      method: "POST",
      body: JSON.stringify({
        ...e,
        courseId: Number(e.courseId),
        planId: Number(e.planId),
        addOnIds: e.addOnIds.map(Number),
      }),
    }),
  enrollment: (token: string) =>
    call<{ token: string; status: string; total: number; lineBindCode: string; lineBound: boolean }>(
      `/api/enrollments/${encodeURIComponent(token)}`,
    ),
  checkout: (token: string) =>
    call<{ action: string; fields: Record<string, string> }>(`/api/enrollments/${encodeURIComponent(token)}/checkout`, {
      method: "POST",
    }),
};

/** 用隱藏表單 POST 到綠界付款頁（綠界只收表單，不收 JSON）。 */
export function submitToGateway(action: string, fields: Record<string, string>) {
  // 只允許送到綠界的網域，避免被導去奇怪的付款頁
  if (!/^https:\/\/payment(-stage)?\.ecpay\.com\.tw\//.test(action)) {
    throw new ApiError(0, "BAD_GATEWAY_URL", "付款網址不正確");
  }
  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  for (const [k, v] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = k;
    input.value = v;
    form.appendChild(input);
  }
  document.body.appendChild(form);
  form.submit();
}
