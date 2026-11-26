import type { PaymentStatus } from "./types";

export const statusLabel: Record<PaymentStatus, string> = {
  pending: "待繳",
  paid: "已繳",
  overdue: "逾期",
  refunded: "已退費",
};

/**
 * 繳費狀態機：只允許這些轉換。後端會用同一張表把關，
 * 所以「已退費」不能再變「已繳」，也不會重複扣款。
 */
export const transitions: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["paid", "overdue"],
  overdue: ["paid"],
  paid: ["refunded"],
  refunded: [],
};

export const actionLabel: Partial<Record<PaymentStatus, string>> = {
  paid: "標記已繳",
  overdue: "標記逾期",
  refunded: "退費",
};
