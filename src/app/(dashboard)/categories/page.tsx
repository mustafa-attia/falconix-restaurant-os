import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { listCategories } from "@/modules/menu/service";
import { CategoryManager } from "@/components/forms/category-manager";

export default async function CategoriesPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  requirePermission(ctx, "menu:read");
  const categories = await listCategories(ctx.tenant!.id);
  return (
    <CategoryManager
      canWrite={ctx.membership!.role === "OWNER" || ctx.membership!.role === "MANAGER"}
      categories={JSON.parse(JSON.stringify(categories))}
    />
  );
}
