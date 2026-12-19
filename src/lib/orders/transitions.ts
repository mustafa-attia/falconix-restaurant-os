import type { OrderStatus } from "@prisma/client";
import { AppError } from "@/lib/errors";

const ALLOWED: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function assertTransition(from: OrderStatus, to: OrderStatus) {
  if (from === to) return;
  if (!ALLOWED[from].includes(to)) {
    throw new AppError(`Cannot change order from ${from} to ${to}`, 422, "INVALID_TRANSITION");
  }
}

export function canTransition(from: OrderStatus, to: OrderStatus) {
  return from === to || ALLOWED[from].includes(to);
}
