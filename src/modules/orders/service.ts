import { OrderStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { AppError, NotFoundError } from "@/lib/errors";
import { createToken, hashToken } from "@/lib/auth/password";
import { priceOrderItems, derivePaymentStatus } from "@/lib/orders/pricing";
import { assertTransition } from "@/lib/orders/transitions";
import { money, moneyToString } from "@/lib/money";
import type { z } from "zod";
import type { createOrderSchema } from "@/lib/validations/order";

async function nextOrderNumber(tenantId: string, tx: Prisma.TransactionClient) {
  const count = await tx.order.count({ where: { tenantId } });
  return `FX-${String(count + 1).padStart(6, "0")}`;
}

export async function createOrder(input: {
  tenantId: string;
  userId?: string | null;
  payload: z.infer<typeof createOrderSchema>;
}) {
  const { payload, tenantId, userId } = input;

  if (payload.idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { tenantId_idempotencyKey: { tenantId, idempotencyKey: payload.idempotencyKey } },
      include: { items: { include: { modifiers: true } }, payments: true },
    });
    if (existing) return { order: existing, trackingToken: null, replayed: true };
  }

  const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
  if (!tenant) throw new NotFoundError("Restaurant not found");

  const productIds = [...new Set(payload.items.map((item) => item.productId))];
  const products = await prisma.product.findMany({
    where: { tenantId, id: { in: productIds } },
    include: {
      modifierGroups: {
        include: { group: { include: { modifiers: true } } },
      },
    },
  });

  const discount = payload.discount ?? "0";
  let couponId: string | undefined;
  if (payload.couponCode) {
    const coupon = await prisma.coupon.findUnique({
      where: { tenantId_code: { tenantId, code: payload.couponCode.toUpperCase() } },
    });
    if (!coupon || !coupon.isActive || (coupon.expiresAt && coupon.expiresAt < new Date())) {
      throw new AppError("Invalid coupon", 422, "COUPON_INVALID");
    }
    couponId = coupon.id;
  }

  const priced = priceOrderItems({
    tenantId,
    items: payload.items,
    products,
    taxRate: tenant.taxRate,
    deliveryFee: tenant.deliveryFee,
    discount,
    orderType: payload.orderType,
  });

  if (payload.orderType === "DELIVERY" && !payload.deliveryAddress) {
    throw new AppError("Delivery address is required", 422, "ADDRESS_REQUIRED");
  }

  const trackingToken = createToken(24);
  const order = await prisma.$transaction(async (tx) => {
    let customerId = payload.customerId ?? null;
    if (!customerId && payload.customerPhone) {
      const existingCustomer = await tx.customer.findUnique({
        where: { tenantId_phone: { tenantId, phone: payload.customerPhone } },
      });
      if (existingCustomer) {
        customerId = existingCustomer.id;
      } else if (payload.customerName) {
        const created = await tx.customer.create({
          data: {
            tenantId,
            name: payload.customerName,
            phone: payload.customerPhone,
            address: payload.deliveryAddress,
          },
        });
        customerId = created.id;
      }
    }

    const created = await tx.order.create({
      data: {
        tenantId,
        customerId,
        createdById: userId ?? null,
        couponId,
        orderNumber: await nextOrderNumber(tenantId, tx),
        source: payload.source,
        orderType: payload.orderType,
        status: "PENDING",
        paymentStatus: "PENDING",
        subtotal: priced.subtotal,
        discount: priced.discount,
        tax: priced.tax,
        deliveryFee: priced.deliveryFee,
        total: priced.total,
        notes: payload.notes,
        customerNameSnapshot: payload.customerName,
        customerPhoneSnapshot: payload.customerPhone,
        deliveryAddress: payload.deliveryAddress,
        tableNumber: payload.tableNumber,
        trackingTokenHash: hashToken(trackingToken),
        idempotencyKey: payload.idempotencyKey,
        items: {
          create: priced.items.map((item) => ({
            productId: item.productId,
            productNameSnapshot: item.productNameSnapshot,
            quantity: item.quantity,
            unitPrice: moneyToString(item.unitPrice),
            unitCostSnapshot: moneyToString(item.unitCostSnapshot),
            total: moneyToString(item.total),
            modifiers: {
              create: item.modifiers.map((modifier) => ({
                modifierNameSnapshot: modifier.modifierNameSnapshot,
                price: moneyToString(modifier.price),
              })),
            },
          })),
        },
        history: {
          create: { previousStatus: null, newStatus: "PENDING", changedById: userId ?? null },
        },
      },
      include: { items: { include: { modifiers: true } }, payments: true },
    });

    if (payload.source === "POS" && payload.paymentMethod === "CASH") {
      await recordCashPayment(tx, {
        tenantId,
        order: created,
        amount: priced.total,
        userId,
        idempotencyKey: payload.idempotencyKey ? `${payload.idempotencyKey}:pay` : undefined,
      });
      return tx.order.findUniqueOrThrow({
        where: { id: created.id },
        include: { items: { include: { modifiers: true } }, payments: true },
      });
    }

    return created;
  });

  return { order, trackingToken, replayed: false };
}

async function recordCashPayment(
  tx: Prisma.TransactionClient,
  input: {
    tenantId: string;
    order: { id: string; total: Prisma.Decimal };
    amount: string;
    userId?: string | null;
    idempotencyKey?: string;
  },
) {
  if (input.idempotencyKey) {
    const existing = await tx.payment.findUnique({
      where: { tenantId_idempotencyKey: { tenantId: input.tenantId, idempotencyKey: input.idempotencyKey } },
    });
    if (existing) return existing;
  }

  const payment = await tx.payment.create({
    data: {
      tenantId: input.tenantId,
      orderId: input.order.id,
      amount: input.amount,
      method: "CASH",
      status: "COMPLETED",
      idempotencyKey: input.idempotencyKey,
    },
  });

  const paid = await tx.payment.aggregate({
    where: { orderId: input.order.id, status: "COMPLETED" },
    _sum: { amount: true },
  });
  const paymentStatus = derivePaymentStatus(
    input.order.total.toString(),
    paid._sum.amount?.toString() ?? "0",
  );

  await tx.order.update({
    where: { id: input.order.id },
    data: { paymentStatus },
  });

  const openSession = await tx.cashSession.findFirst({
    where: { tenantId: input.tenantId, status: "OPEN" },
    orderBy: { openedAt: "desc" },
  });
  if (openSession) {
    await tx.cashMovement.create({
      data: {
        tenantId: input.tenantId,
        cashSessionId: openSession.id,
        type: "SALE",
        amount: input.amount,
        description: `Order ${input.order.id}`,
      },
    });
  }

  return payment;
}

export async function addPayment(input: {
  tenantId: string;
  orderId: string;
  amount: string;
  method: "CASH" | "CARD" | "WALLET" | "ONLINE";
  idempotencyKey?: string;
}) {
  if (input.method !== "CASH") {
    throw new AppError("Only cash payments are enabled in this MVP", 422, "PAYMENT_METHOD");
  }
  if (money(input.amount).lessThanOrEqualTo(0)) {
    throw new AppError("Invalid payment amount", 422);
  }

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { id: input.orderId, tenantId: input.tenantId } });
    if (!order) throw new NotFoundError("Order not found");
    if (order.status === "CANCELLED") throw new AppError("Cannot pay a cancelled order", 422);

    await recordCashPayment(tx, {
      tenantId: input.tenantId,
      order,
      amount: moneyToString(input.amount),
      idempotencyKey: input.idempotencyKey,
    });

    return tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { payments: true },
    });
  });
}

export async function changeOrderStatus(input: {
  tenantId: string;
  userId?: string;
  orderId: string;
  status: OrderStatus;
  cancelReason?: string;
}) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({ where: { id: input.orderId, tenantId: input.tenantId } });
    if (!order) throw new NotFoundError("Order not found");
    assertTransition(order.status, input.status);

    if (input.status === "CANCELLED" && !input.cancelReason) {
      throw new AppError("Cancel reason is required", 422, "CANCEL_REASON");
    }

    const updated = await tx.order.update({
      where: { id: order.id },
      data: {
        status: input.status,
        cancelReason: input.cancelReason,
        completedAt: input.status === "COMPLETED" ? new Date() : order.completedAt,
        cancelledAt: input.status === "CANCELLED" ? new Date() : order.cancelledAt,
        history: {
          create: {
            previousStatus: order.status,
            newStatus: input.status,
            changedById: input.userId,
          },
        },
      },
      include: { items: { include: { modifiers: true } }, history: true, payments: true },
    });

    await tx.auditLog.create({
      data: {
        tenantId: input.tenantId,
        userId: input.userId,
        action: "order.status",
        entityType: "Order",
        entityId: order.id,
        metadata: { from: order.status, to: input.status },
      },
    });

    return updated;
  });
}

export async function trackOrderByToken(token: string) {
  const order = await prisma.order.findUnique({
    where: { trackingTokenHash: hashToken(token) },
    include: {
      items: { include: { modifiers: true } },
      tenant: { select: { name: true, logo: true, phone: true, currency: true } },
    },
  });
  if (!order) throw new NotFoundError("Order not found");
  return order;
}

export async function listOrders(input: {
  tenantId: string;
  status?: OrderStatus;
  source?: "WEB" | "POS";
  search?: string;
  from?: Date;
  to?: Date;
  take?: number;
  skip?: number;
}) {
  return prisma.order.findMany({
    where: {
      tenantId: input.tenantId,
      status: input.status,
      source: input.source,
      createdAt: {
        gte: input.from,
        lte: input.to,
      },
      orderNumber: input.search ? { contains: input.search, mode: "insensitive" } : undefined,
    },
    include: { items: { include: { modifiers: true } }, payments: true },
    orderBy: { createdAt: "desc" },
    take: input.take ?? 50,
    skip: input.skip ?? 0,
  });
}
