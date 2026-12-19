import { Prisma } from "@prisma/client";
import { AppError } from "@/lib/errors";
import { addMoney, money, moneyToString, multiplyMoney, percentOf, roundMoney } from "@/lib/money";

export type PricedModifier = { id: string; name: string; price: Prisma.Decimal };
export type PricedProduct = {
  id: string;
  name: string;
  price: Prisma.Decimal;
  costPrice: Prisma.Decimal;
  isAvailable: boolean;
  tenantId: string;
  modifierGroups: {
    group: {
      id: string;
      isRequired: boolean;
      minSelections: number;
      maxSelections: number;
      modifiers: PricedModifier[];
    };
  }[];
};

export type IncomingItem = {
  productId: string;
  quantity: number;
  modifierIds: string[];
};

export function priceOrderItems(input: {
  tenantId: string;
  items: IncomingItem[];
  products: PricedProduct[];
  taxRate: Prisma.Decimal | string | number;
  deliveryFee: Prisma.Decimal | string | number;
  discount?: Prisma.Decimal | string | number;
  orderType: "DELIVERY" | "PICKUP" | "DINE_IN";
}) {
  const productsById = new Map(input.products.map((product) => [product.id, product]));
  const pricedItems = input.items.map((item) => {
    const product = productsById.get(item.productId);
    if (!product || product.tenantId !== input.tenantId) {
      throw new AppError("Product not found", 404, "PRODUCT_NOT_FOUND");
    }
    if (!product.isAvailable) {
      throw new AppError(`${product.name} is unavailable`, 422, "PRODUCT_UNAVAILABLE");
    }

    const selected = new Map<string, PricedModifier>();
    for (const groupLink of product.modifierGroups) {
      const group = groupLink.group;
      const chosen = group.modifiers.filter((modifier) => item.modifierIds.includes(modifier.id));
      if (chosen.length < group.minSelections || (group.isRequired && chosen.length === 0)) {
        throw new AppError(`Modifier group ${group.id} requires more selections`, 422, "MODIFIER_REQUIRED");
      }
      if (chosen.length > group.maxSelections) {
        throw new AppError(`Too many modifiers selected`, 422, "MODIFIER_LIMIT");
      }
      for (const modifier of chosen) selected.set(modifier.id, modifier);
    }

    const modifierTotal = [...selected.values()].reduce(
      (sum, modifier) => sum.plus(money(modifier.price.toString())),
      money(0),
    );
    const unitPrice = roundMoney(money(product.price.toString()).plus(modifierTotal));
    const lineTotal = roundMoney(multiplyMoney(unitPrice, item.quantity));

    return {
      productId: product.id,
      productNameSnapshot: product.name,
      quantity: item.quantity,
      unitPrice,
      unitCostSnapshot: money(product.costPrice.toString()),
      total: lineTotal,
      modifiers: [...selected.values()].map((modifier) => ({
        modifierNameSnapshot: modifier.name,
        price: money(modifier.price.toString()),
      })),
    };
  });

  const subtotal = roundMoney(pricedItems.reduce((sum, item) => sum.plus(item.total), money(0)));
  const discount = roundMoney(money(input.discount ?? 0));
  if (discount.greaterThan(subtotal)) {
    throw new AppError("Discount cannot exceed subtotal", 422, "DISCOUNT_INVALID");
  }
  const afterDiscount = subtotal.minus(discount);
  const tax = roundMoney(percentOf(afterDiscount, input.taxRate));
  const deliveryFee =
    input.orderType === "DELIVERY" ? roundMoney(money(input.deliveryFee)) : money(0);
  const total = roundMoney(addMoney(afterDiscount, tax, deliveryFee));

  return {
    items: pricedItems,
    subtotal: moneyToString(subtotal),
    discount: moneyToString(discount),
    tax: moneyToString(tax),
    deliveryFee: moneyToString(deliveryFee),
    total: moneyToString(total),
  };
}

export function derivePaymentStatus(total: string, paid: string): "PENDING" | "PAID" | "PARTIALLY_PAID" {
  const t = money(total);
  const p = money(paid);
  if (p.lessThanOrEqualTo(0)) return "PENDING";
  if (p.greaterThanOrEqualTo(t)) return "PAID";
  return "PARTIALLY_PAID";
}
