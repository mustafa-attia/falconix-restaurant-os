import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { listOrders } from "@/modules/orders/service";
import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { OrderActions } from "@/components/orders/order-actions";
import type { OrderStatus } from "@prisma/client";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; source?: string; q?: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  requirePermission(ctx, "orders:read");
  const params = await searchParams;
  const orders = await listOrders({
    tenantId: ctx.tenant!.id,
    status: params.status as OrderStatus | undefined,
    source: params.source as "WEB" | "POS" | undefined,
    search: params.q,
  });
  const detailed = await prisma.order.findMany({
    where: { tenantId: ctx.tenant!.id },
    include: { items: { include: { modifiers: true } }, history: true, payments: true },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  const map = new Map(detailed.map((item) => [item.id, item]));

  return (
    <div className="space-y-4">
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={params.q} placeholder="Search order number" className="h-10 rounded-lg border px-3" />
        <select name="status" defaultValue={params.status} className="h-10 rounded-lg border px-3">
          <option value="">All statuses</option>
          {["PENDING", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select name="source" defaultValue={params.source} className="h-10 rounded-lg border px-3">
          <option value="">All sources</option>
          <option>WEB</option>
          <option>POS</option>
        </select>
        <button className="h-10 rounded-lg bg-navy-900 px-4 text-white">Filter</button>
      </form>
      <div className="space-y-3">
        {orders.length === 0 && <Card><CardContent className="py-10 text-center text-slate-500">No orders found.</CardContent></Card>}
        {orders.map((order) => {
          const full = map.get(order.id);
          return (
            <Card key={order.id}>
              <CardContent className="space-y-3 py-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{order.orderNumber}</p>
                    <p className="text-xs text-slate-500">
                      {order.source} · {order.orderType} · {order.customerNameSnapshot || "Walk-in"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>{order.status}</Badge>
                    <Badge tone="sky">{order.paymentStatus}</Badge>
                    <span className="font-semibold">{formatCurrency(order.total.toString(), ctx.tenant!.currency)}</span>
                  </div>
                </div>
                <ul className="text-sm text-slate-600">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      {item.quantity}× {item.productNameSnapshot}
                      {item.modifiers.map((m) => ` + ${m.modifierNameSnapshot}`).join("")}
                    </li>
                  ))}
                </ul>
                {full?.history?.length ? (
                  <p className="text-xs text-slate-400">
                    History: {full.history.map((h) => h.newStatus).join(" → ")}
                  </p>
                ) : null}
                <OrderActions orderId={order.id} status={order.status} />
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
