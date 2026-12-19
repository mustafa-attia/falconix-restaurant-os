import { prisma } from "@/lib/prisma";
import { money, moneyToString } from "@/lib/money";

export async function getPlatformOverview() {
  const [tenants, activeSubs, inactiveSubs, plans] = await Promise.all([
    prisma.tenant.count(),
    prisma.subscription.count({ where: { status: { in: ["ACTIVE", "TRIALING"] } } }),
    prisma.subscription.count({ where: { status: { in: ["CANCELED", "EXPIRED", "PAST_DUE"] } } }),
    prisma.plan.findMany({ where: { isActive: true } }),
  ]);

  const subscriptions = await prisma.subscription.findMany({
    where: { status: { in: ["ACTIVE", "TRIALING"] } },
    include: { plan: true },
  });

  const mrr = subscriptions.reduce((sum, sub) => {
    const monthly =
      sub.billingPeriod === "YEARLY"
        ? money(sub.plan.yearlyPrice.toString()).dividedBy(12)
        : money(sub.plan.monthlyPrice.toString());
    return sum.plus(monthly);
  }, money(0));

  return {
    tenantCount: tenants,
    activeSubscriptions: activeSubs,
    inactiveSubscriptions: inactiveSubs,
    estimatedMrr: moneyToString(mrr),
    plans,
  };
}

export function listTenants() {
  return prisma.tenant.findMany({
    include: {
      subscriptions: { include: { plan: true }, orderBy: { createdAt: "desc" }, take: 1 },
      _count: { select: { memberships: true, orders: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function setTenantStatus(id: string, status: "ACTIVE" | "SUSPENDED" | "PENDING") {
  return prisma.tenant.update({ where: { id }, data: { status } });
}

export function listPlans() {
  return prisma.plan.findMany({ orderBy: { monthlyPrice: "asc" } });
}

export function upsertPlan(input: {
  id?: string;
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
  features: string[];
  isActive: boolean;
}) {
  if (input.id) {
    return prisma.plan.update({
      where: { id: input.id },
      data: {
        name: input.name,
        monthlyPrice: input.monthlyPrice,
        yearlyPrice: input.yearlyPrice,
        features: input.features,
        isActive: input.isActive,
      },
    });
  }
  return prisma.plan.create({
    data: {
      name: input.name,
      monthlyPrice: input.monthlyPrice,
      yearlyPrice: input.yearlyPrice,
      features: input.features,
      isActive: input.isActive,
    },
  });
}
