"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { errorResponse } from "@/lib/errors";
import { closeCashSession, openCashSession } from "@/modules/pos/service";

export async function openSessionAction(openingBalance: string) {
  try {
    const ctx = await requireAuth();
    const { tenantId, userId } = requirePermission(ctx, "cash:manage");
    const session = await openCashSession({ tenantId, userId, openingBalance });
    revalidatePath("/pos");
    return { ok: true as const, data: session };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function closeSessionAction(sessionId: string, actualClosingBalance: string) {
  try {
    const ctx = await requireAuth();
    const { tenantId, userId } = requirePermission(ctx, "cash:manage");
    const session = await closeCashSession({ tenantId, userId, sessionId, actualClosingBalance });
    revalidatePath("/pos");
    return { ok: true as const, data: session };
  } catch (error) {
    return errorResponse(error);
  }
}
