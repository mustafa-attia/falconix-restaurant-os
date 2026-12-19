import { z } from "zod";

export const orderItemInputSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(99),
  modifierIds: z.array(z.string().uuid()).default([]),
  notes: z.string().max(300).optional(),
});

export const createOrderSchema = z.object({
  source: z.enum(["WEB", "POS"]),
  orderType: z.enum(["DELIVERY", "PICKUP", "DINE_IN"]),
  items: z.array(orderItemInputSchema).min(1),
  customerId: z.string().uuid().optional(),
  customerName: z.string().min(2).max(80).optional(),
  customerPhone: z.string().min(6).max(20).optional(),
  deliveryAddress: z.string().max(300).optional(),
  tableNumber: z.string().max(20).optional(),
  notes: z.string().max(500).optional(),
  couponCode: z.string().max(40).optional(),
  discount: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  paymentMethod: z.enum(["CASH", "CARD", "WALLET", "ONLINE"]).default("CASH"),
  cashReceived: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  idempotencyKey: z.string().min(8).max(80).optional(),
});

export const checkoutSchema = createOrderSchema.extend({
  source: z.literal("WEB"),
  customerName: z.string().min(2).max(80),
  customerPhone: z.string().min(6).max(20),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(["PENDING", "ACCEPTED", "PREPARING", "READY", "COMPLETED", "CANCELLED"]),
  cancelReason: z.string().max(300).optional(),
});

export const trackOrderSchema = z.object({
  token: z.string().min(16),
});
