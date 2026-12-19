import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { listPublicMenu } from "@/modules/menu/service";
import { getOpenCashSession, summarizeSession } from "@/modules/pos/service";
import { prisma } from "@/lib/prisma";
import { PosTerminal } from "@/components/pos/pos-terminal";

export default async function PosPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  requirePermission(ctx, "pos:use");
  const [menu, session, customers] = await Promise.all([
    listPublicMenu(ctx.tenant!.id),
    getOpenCashSession(ctx.tenant!.id),
    prisma.customer.findMany({ where: { tenantId: ctx.tenant!.id }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  const summary = session ? summarizeSession(session) : null;

  return (
    <PosTerminal
      tenantId={ctx.tenant!.id}
      currency={ctx.tenant!.currency}
      taxRate={ctx.tenant!.taxRate}
      deliveryFee={ctx.tenant!.deliveryFee}
      canDiscount={ctx.membership!.role === "OWNER" || ctx.membership!.role === "MANAGER"}
      menu={JSON.parse(JSON.stringify(menu))}
      customers={customers.map((c) => ({ id: c.id, name: c.name, phone: c.phone }))}
      session={
        session
          ? {
              id: session.id,
              openingBalance: session.openingBalance.toString(),
              summary,
            }
          : null
      }
    />
  );
}
