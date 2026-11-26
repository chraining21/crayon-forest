// 資料形狀刻意跟之後的 Java API 回應一致，換成真 API 時只改 store.ts。

export type AgeGroup = "toddler" | "kids"; // 幼兒班 4～6 歲、兒童班 7～12 歲

export interface Plan {
  id: string;
  name: string; // 例：一期 8 堂
  lessons: number;
  price: number | null; // null = 【待填】
}

export interface AddOn {
  id: string;
  name: string; // 例：材料包
  price: number | null;
}

export interface Course {
  id: string;
  name: string;
  summary: string;
  ageGroup: AgeGroup;
  teacherId: string;
  schedule: string; // 例：每週六 10:00–11:30
  capacity: number;
  enrolled: number;
  plans: Plan[];
  addOns: AddOn[];
  art: "crayon" | "clay" | "watercolor" | "collage" | "sketch";
  published: boolean;
}

export interface Teacher {
  id: string;
  name: string;
  title: string;
  bio: string;
}

/** 小白板：老闆在後台自己改的教室資料 */
export interface ClassroomInfo {
  address: string;
  phone: string;
  lineUrl: string;
  hours: string;
  announcement: string;
}

export type PaymentStatus = "pending" | "paid" | "overdue" | "refunded";

export interface Enrollment {
  id: string;
  createdAt: string;
  parentName: string;
  phone: string;
  childName: string;
  childAge: number;
  courseId: string;
  planId: string;
  addOnIds: string[];
  siblingDiscount: boolean;
  total: number;
  status: PaymentStatus;
  lineNotified: boolean;
}
