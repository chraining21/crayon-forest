import type { Course } from "./types";

export const SIBLING_RATE = 0.9; // 兄弟姊妹一起報名：學費 9 折（材料包不打折）

export interface Quote {
  tuition: number;
  discount: number;
  addOns: number;
  total: number;
}

export function quote(
  course: Course,
  planId: string,
  addOnIds: string[],
  sibling: boolean,
): Quote {
  const plan = course.plans.find((p) => p.id === planId);
  const tuition = plan?.price ?? 0;
  const discount = sibling ? Math.round(tuition * (1 - SIBLING_RATE)) : 0;
  const addOns = course.addOns
    .filter((a) => addOnIds.includes(a.id))
    .reduce((sum, a) => sum + (a.price ?? 0), 0);
  return { tuition, discount, addOns, total: tuition - discount + addOns };
}

export const money = (n: number | null) =>
  n === null ? "【待填】" : `NT$ ${n.toLocaleString("zh-TW")}`;
