import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { listCategories, listProducts } from "@/modules/menu/service";
import { ProductManager } from "@/components/forms/product-manager";

export default async function ProductsPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  requirePermission(ctx, "menu:read");
  const [products, categories] = await Promise.all([
    listProducts(ctx.tenant!.id),
    listCategories(ctx.tenant!.id),
  ]);
  return (
    <ProductManager
      canWrite={ctx.membership!.role === "OWNER" || ctx.membership!.role === "MANAGER"}
      products={JSON.parse(JSON.stringify(products))}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      currency={ctx.tenant!.currency}
    />
  );
}
