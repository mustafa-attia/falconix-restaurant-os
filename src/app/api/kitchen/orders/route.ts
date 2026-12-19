import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth/session";
import { requirePermission } from "@/lib/permissions";
import { prisma } from "@/lib/prisma";
import { errorResponse } from "@/lib/errors";

export async function GET() {
  try {
    const ctx = await requireAuth();
    const { tenantId } = requirePermission(ctx, "kitchen:use");
    const orders = await prisma.order.findMany({
      where: { tenantId, status: { in: ["PENDING", "ACCEPTED", "PREPARING", "READY"] } },
      include: { items: { include: { modifiers: true } } },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ ok: true, data: orders });
  } catch (error) {
    const response = errorResponse(error);
    return NextResponse.json(response, { status: response.status });
  }
}
