"use server";

import { revalidatePath } from "next/cache";
import { requireAuth } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { errorResponse } from "@/lib/errors";
import { categorySchema, productSchema } from "@/lib/validations/menu";
import {
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  updateCategory,
  updateProduct,
} from "@/modules/menu/service";
import { uploadProductImage } from "@/lib/supabase/server";

export async function saveCategoryAction(formData: FormData) {
  try {
    const ctx = await requireAuth();
    const { tenantId } = requirePermission(ctx, "menu:write");
    const parsed = categorySchema.parse({
      name: formData.get("name"),
      nameAr: formData.get("nameAr") || undefined,
      description: formData.get("description") || undefined,
      image: formData.get("image") || undefined,
      sortOrder: formData.get("sortOrder") || 0,
      isActive: formData.get("isActive") !== "false",
    });
    const id = formData.get("id")?.toString();
    const category = id
      ? await updateCategory(tenantId, id, parsed)
      : await createCategory(tenantId, parsed);
    revalidatePath("/categories");
    revalidatePath("/products");
    return { ok: true as const, data: category };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function deleteCategoryAction(id: string) {
  try {
    const ctx = await requireAuth();
    const { tenantId } = requirePermission(ctx, "menu:write");
    await deleteCategory(tenantId, id);
    revalidatePath("/categories");
    return { ok: true as const };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function saveProductAction(formData: FormData) {
  try {
    const ctx = await requireAuth();
    const { tenantId } = requirePermission(ctx, "menu:write");
    const modifierGroupIds = formData.getAll("modifierGroupIds").map(String).filter(Boolean);
    const parsed = productSchema.parse({
      categoryId: formData.get("categoryId"),
      name: formData.get("name"),
      nameAr: formData.get("nameAr") || undefined,
      description: formData.get("description") || undefined,
      image: formData.get("image") || undefined,
      price: formData.get("price"),
      costPrice: formData.get("costPrice") || "0",
      isAvailable: formData.get("isAvailable") !== "false",
      isFeatured: formData.get("isFeatured") === "true",
      modifierGroupIds,
    });
    const file = formData.get("file");
    if (file instanceof File && file.size > 0) {
      parsed.image = await uploadProductImage(tenantId, file);
    }
    const id = formData.get("id")?.toString();
    const product = id
      ? await updateProduct(tenantId, id, parsed)
      : await createProduct(tenantId, parsed);
    revalidatePath("/products");
    return { ok: true as const, data: product };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function deleteProductAction(id: string) {
  try {
    const ctx = await requireAuth();
    const { tenantId } = requirePermission(ctx, "menu:write");
    await deleteProduct(tenantId, id);
    revalidatePath("/products");
    return { ok: true as const };
  } catch (error) {
    return errorResponse(error);
  }
}

export async function toggleProductAvailabilityAction(id: string, isAvailable: boolean) {
  try {
    const ctx = await requireAuth();
    const { tenantId } = requirePermission(ctx, "menu:write");
    const product = await updateProduct(tenantId, id, { isAvailable, categoryId: undefined as never });
    revalidatePath("/products");
    return { ok: true as const, data: product };
  } catch (error) {
    return errorResponse(error);
  }
}
