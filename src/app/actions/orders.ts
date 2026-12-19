"use server";

import { requireAuth } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { errorResponse } from "@/lib/errors";
import { createOrderSchema, updateOrderStatusSchema } from "@/lib/validations/order";
import { addPayment, changeOrderStatus, createOrder } from "@/modules/orders/service";
import { revalidatePath } from "next/cache";

export async function createPosOrderAction(input: unknown) {
  try {
    const ctx = await requireAuth();
    const { tenantId, userId } = requirePermission(ctx, "pos:use");
    const payload = createOrderSchema.parse(input);
    if (payload.discount && payload.discount !== "0") {
      requirePermission(ctx, "pos:discount");
    }
    const result = await createOrder({ tenantId, userId, payload: { ...payload, source: "POS" } });
    revalidatePath("/orders");
    revalidatePath("/kitchen");
    revalidatePath("/dashboard");
    return { ok: true as const, data: result.order };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function createWebOrderAction(tenantId: string, input: unknown) {
  try {
    const payload = createOrderSchema.parse({ ...(input as object), source: "WEB" });
    const result = await createOrder({ tenantId, payload });
    return {
      ok: true as const,
      data: { orderNumber: result.order.orderNumber, trackingToken: result.trackingToken },
    };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function updateOrderStatusAction(orderId: string, input: unknown) {
  try {
    const ctx = await requireAuth();
    const parsed = updateOrderStatusSchema.parse(input);
    const permission = parsed.status === "CANCELLED" ? "orders:cancel" : parsed.status === "COMPLETED" ? "orders:write" : "kitchen:use";
    if (parsed.status === "CANCELLED" || parsed.status === "COMPLETED") {
      requirePermission(ctx, permission === "kitchen:use" ? "orders:write" : permission);
    } else {
      const kitchen = ctx.membership?.role === "KITCHEN";
      if (kitchen) requirePermission(ctx, "kitchen:use");
      else requirePermission(ctx, "orders:write");
    }
    const tenantId = ctx.membership!.tenantId;
    const order = await changeOrderStatus({
      tenantId,
      userId: ctx.user.id,
      orderId,
      status: parsed.status,
      cancelReason: parsed.cancelReason,
    });
    revalidatePath("/kitchen");
    revalidatePath("/orders");
    return { ok: true as const, data: order };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function addPaymentAction(orderId: string, amount: string) {
  try {
    const ctx = await requireAuth();
    const { tenantId } = requirePermission(ctx, "pos:use");
    const order = await addPayment({
      tenantId,
      orderId,
      amount,
      method: "CASH",
      idempotencyKey: crypto.randomUUID(),
    });
    revalidatePath("/orders");
    return { ok: true as const, data: order };
  } catch (error) {
    return errorResponse(error);
  }
}
