import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { KitchenBoard } from "@/components/kitchen/kitchen-board";

export default async function KitchenPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  requirePermission(ctx, "kitchen:use");
  const orders = await prisma.order.findMany({
    where: {
      tenantId: ctx.tenant!.id,
      status: { in: ["PENDING", "ACCEPTED", "PREPARING", "READY"] },
    },
    include: { items: { include: { modifiers: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <KitchenBoard
      tenantId={ctx.tenant!.id}
      initialOrders={JSON.parse(JSON.stringify(orders))}
    />
  );
}
