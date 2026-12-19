import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { rangeFromPreset } from "@/lib/dates";
import { getBestSellers, getDashboardMetrics, getPaymentBreakdown, getSalesSeries } from "@/modules/reports/service";
import { listOrders } from "@/modules/orders/service";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import { DashboardCharts } from "@/components/charts/dashboard-charts";
import { Badge } from "@/components/ui/badge";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  requirePermission(ctx, "dashboard:view");
  const params = await searchParams;
  const preset = (params.range as "today" | "last7" | "last30" | "thisMonth") || "today";
  const { start, end } = rangeFromPreset(preset, ctx.tenant!.timezone);
  const month = rangeFromPreset("thisMonth", ctx.tenant!.timezone);

  const [metrics, monthMetrics, series, best, payments, recent] = await Promise.all([
    getDashboardMetrics(ctx.tenant!.id, start, end),
    getDashboardMetrics(ctx.tenant!.id, month.start, month.end),
    getSalesSeries(ctx.tenant!.id, start, end),
    getBestSellers(ctx.tenant!.id, start, end),
    getPaymentBreakdown(ctx.tenant!.id, start, end),
    listOrders({ tenantId: ctx.tenant!.id, take: 6 }),
  ]);

  const currency = ctx.tenant!.currency;
  const cards = [
    { label: "Today's Orders", value: String(metrics.orderCount) },
    { label: "Today's Sales", value: formatCurrency(metrics.netSales, currency) },
    { label: "Monthly Sales", value: formatCurrency(monthMetrics.netSales, currency) },
    { label: "Average Order Value", value: formatCurrency(metrics.averageOrderValue, currency) },
    { label: "Pending Orders", value: String(metrics.pendingOrders) },
    { label: "Completed Orders", value: String(metrics.completedOrders) },
    { label: "Cancelled Orders", value: String(metrics.cancelledOrders) },
    { label: "Estimated Gross Profit", value: formatCurrency(metrics.estimatedGrossProfit, currency) },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {["today", "last7", "last30", "thisMonth"].map((item) => (
          <a
            key={item}
            href={`/dashboard?range=${item}`}
            className={`rounded-full px-3 py-1 text-sm ${preset === item ? "bg-navy-900 text-white" : "bg-white border"}`}
          >
            {item}
          </a>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <p className="text-xs uppercase tracking-wide text-slate-400">{card.label}</p>
              <CardTitle className="text-2xl">{card.value}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>
      <DashboardCharts series={series.byDay} bySource={series.bySource} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Best sellers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {best.length === 0 && <p className="text-sm text-slate-500">No sales in this period.</p>}
            {best.map((item) => (
              <div key={item.name} className="flex items-center justify-between text-sm">
                <span>{item.name}</span>
                <span className="text-slate-500">
                  {item.qty} · {formatCurrency(item.sales, currency)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent orders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recent.map((order) => (
              <div key={order.id} className="flex items-center justify-between text-sm">
                <div>
                  <p className="font-medium">{order.orderNumber}</p>
                  <p className="text-xs text-slate-500">{order.source}</p>
                </div>
                <Badge tone={order.status === "COMPLETED" ? "green" : order.status === "CANCELLED" ? "red" : "amber"}>
                  {order.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Payments</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-6 text-sm">
          {payments.length === 0 && <p className="text-slate-500">No payments yet.</p>}
          {payments.map((item) => (
            <div key={item.method}>
              <p className="text-slate-400">{item.method}</p>
              <p className="font-semibold">{formatCurrency(item.amount, currency)}</p>
            </div>
          ))}
        </CardContent>
      </Card>
      <p className="text-xs text-slate-400">
        Gross profit is an estimate based on stored product cost snapshots and does not include inventory
        adjustments or all taxes.
      </p>
    </div>
  );
}
