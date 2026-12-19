"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { errorResponse } from "@/lib/errors";
import { createExpense, deleteExpense } from "@/modules/expenses/service";

export async function createExpenseAction(formData: FormData) {
  try {
    const ctx = await requireAuth();
    const { tenantId, userId } = requirePermission(ctx, "expenses:write");
    const expense = await createExpense({
      tenantId,
      userId,
      categoryId: String(formData.get("categoryId")),
      amount: String(formData.get("amount")),
      description: String(formData.get("description") || ""),
      expenseDate: new Date(String(formData.get("expenseDate"))),
    });
    revalidatePath("/expenses");
    revalidatePath("/reports");
    return { ok: true as const, data: expense };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function deleteExpenseAction(id: string) {
  try {
    const ctx = await requireAuth();
    const { tenantId } = requirePermission(ctx, "expenses:write");
    await deleteExpense(tenantId, id);
    revalidatePath("/expenses");
    return { ok: true as const };
  } catch (error) {
    return errorResponse(error);
  }
}
