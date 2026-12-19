import { prisma } from "@/lib/prisma";
import { money, moneyToString } from "@/lib/money";

export async function getDashboardMetrics(tenantId: string, start: Date, end: Date) {
  const orders = await prisma.order.findMany({
    where: { tenantId, createdAt: { gte: start, lte: end } },
    include: { items: true, payments: { where: { status: "COMPLETED" } } },
  });

  const expenses = await prisma.expense.findMany({
    where: { tenantId, expenseDate: { gte: start, lte: end } },
  });

  let grossSales = money(0);
  let discounts = money(0);
  let paidRevenue = money(0);
  let cogs = money(0);
  let pending = 0;
  let completed = 0;
  let cancelled = 0;

  for (const order of orders) {
    grossSales = grossSales.plus(order.subtotal.toString());
    discounts = discounts.plus(order.discount.toString());
    if (order.status !== "CANCELLED") {
      for (const item of order.items) {
        cogs = cogs.plus(money(item.unitCostSnapshot.toString()).times(item.quantity));
      }
    }
    for (const payment of order.payments) {
      paidRevenue = paidRevenue.plus(payment.amount.toString());
    }
    if (order.status === "PENDING") pending += 1;
    if (order.status === "COMPLETED") completed += 1;
    if (order.status === "CANCELLED") cancelled += 1;
  }

  const netSales = grossSales.minus(discounts);
  const operatingExpenses = expenses.reduce((sum, item) => sum.plus(item.amount.toString()), money(0));
  const grossProfit = netSales.minus(cogs);
  const operatingProfit = grossProfit.minus(operatingExpenses);
  const aov = orders.length ? netSales.dividedBy(orders.length) : money(0);

  return {
    orderCount: orders.length,
    pendingOrders: pending,
    completedOrders: completed,
    cancelledOrders: cancelled,
    grossSales: moneyToString(grossSales),
    discounts: moneyToString(discounts),
    netSales: moneyToString(netSales),
    paidRevenue: moneyToString(paidRevenue),
    cogs: moneyToString(cogs),
    estimatedGrossProfit: moneyToString(grossProfit),
    operatingExpenses: moneyToString(operatingExpenses),
    estimatedOperatingProfit: moneyToString(operatingProfit),
    averageOrderValue: moneyToString(aov),
  };
}

export async function getSalesSeries(tenantId: string, start: Date, end: Date) {
  const orders = await prisma.order.findMany({
    where: { tenantId, createdAt: { gte: start, lte: end }, status: { not: "CANCELLED" } },
    select: { createdAt: true, total: true, source: true, paymentStatus: true },
  });

  const byDay = new Map<string, { sales: ReturnType<typeof money>; orders: number }>();
  const bySource = { WEB: money(0), POS: money(0) };

  for (const order of orders) {
    const day = order.createdAt.toISOString().slice(0, 10);
    const current = byDay.get(day) ?? { sales: money(0), orders: 0 };
    current.sales = current.sales.plus(order.total.toString());
    current.orders += 1;
    byDay.set(day, current);
    bySource[order.source] = bySource[order.source].plus(order.total.toString());
  }

  return {
    byDay: [...byDay.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, value]) => ({
        date,
        sales: Number(moneyToString(value.sales)),
        orders: value.orders,
      })),
    bySource: [
      { name: "Website", value: Number(moneyToString(bySource.WEB)) },
      { name: "POS", value: Number(moneyToString(bySource.POS)) },
    ],
  };
}

export async function getBestSellers(tenantId: string, start: Date, end: Date, take = 8) {
  const items = await prisma.orderItem.findMany({
    where: {
      order: { tenantId, createdAt: { gte: start, lte: end }, status: { not: "CANCELLED" } },
    },
  });

  const map = new Map<string, { name: string; qty: number; sales: ReturnType<typeof money> }>();
  for (const item of items) {
    const key = item.productId ?? item.productNameSnapshot;
    const current = map.get(key) ?? {
      name: item.productNameSnapshot,
      qty: 0,
      sales: money(0),
    };
    current.qty += item.quantity;
    current.sales = current.sales.plus(item.total.toString());
    map.set(key, current);
  }

  return [...map.values()]
    .sort((a, b) => b.qty - a.qty)
    .slice(0, take)
    .map((item) => ({ name: item.name, qty: item.qty, sales: moneyToString(item.sales) }));
}

export async function getPaymentBreakdown(tenantId: string, start: Date, end: Date) {
  const payments = await prisma.payment.findMany({
    where: { tenantId, createdAt: { gte: start, lte: end }, status: "COMPLETED" },
  });
  const map = new Map<string, ReturnType<typeof money>>();
  for (const payment of payments) {
    map.set(payment.method, (map.get(payment.method) ?? money(0)).plus(payment.amount.toString()));
  }
  return [...map.entries()].map(([method, amount]) => ({
    method,
    amount: moneyToString(amount),
  }));
}
