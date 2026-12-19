"use client";

import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { createPosOrderAction } from "@/app/actions/orders";
import { closeSessionAction, openSessionAction } from "@/app/actions/pos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";

type MenuCategory = {
  id: string;
  name: string;
  products: {
    id: string;
    name: string;
    price: string;
    image: string | null;
    isAvailable: boolean;
    modifierGroups: {
      group: {
        id: string;
        name: string;
        isRequired: boolean;
        minSelections: number;
        maxSelections: number;
        modifiers: { id: string; name: string; price: string }[];
      };
    }[];
  }[];
};

type CartLine = {
  key: string;
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  modifierIds: string[];
  modifierNames: string[];
};

export function PosTerminal(props: {
  tenantId: string;
  currency: string;
  taxRate: string;
  deliveryFee: string;
  canDiscount: boolean;
  menu: MenuCategory[];
  customers: { id: string; name: string; phone: string }[];
  session: { id: string; openingBalance: string; summary: { expected: string; sales: string } | null } | null;
}) {
  const [query, setQuery] = useState("");
  const [categoryId, setCategoryId] = useState<string>("all");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [discount, setDiscount] = useState("0");
  const [orderType, setOrderType] = useState<"DINE_IN" | "PICKUP" | "DELIVERY">("DINE_IN");
  const [customerId, setCustomerId] = useState("");
  const [walkInName, setWalkInName] = useState("Walk-in");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [opening, setOpening] = useState("0");
  const [actual, setActual] = useState("");
  const [pending, start] = useTransition();

  const products = props.menu.flatMap((c) => c.products.map((p) => ({ ...p, categoryId: c.id })));
  const visible = products.filter((p) => {
    const matchesCategory = categoryId === "all" || p.categoryId === categoryId;
    const matchesQuery = p.name.toLowerCase().includes(query.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const subtotal = cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);
  const discountNum = Math.min(Number(discount || 0), subtotal);
  const after = subtotal - discountNum;
  const tax = after * (Number(props.taxRate) / 100);
  const delivery = orderType === "DELIVERY" ? Number(props.deliveryFee) : 0;
  const total = after + tax + delivery;

  function addProduct(product: (typeof products)[number]) {
    const groups = product.modifierGroups.map((g) => g.group);
    const modifierIds: string[] = [];
    const modifierNames: string[] = [];
    for (const group of groups) {
      if (group.modifiers.length && (group.isRequired || group.minSelections > 0)) {
        modifierIds.push(group.modifiers[0].id);
        modifierNames.push(group.modifiers[0].name);
      }
    }
    const extra = groups
      .flatMap((g) => g.modifiers)
      .filter((m) => modifierIds.includes(m.id))
      .reduce((s, m) => s + Number(m.price), 0);
    const key = `${product.id}:${modifierIds.join(",")}`;
    setCart((current) => {
      const found = current.find((line) => line.key === key);
      if (found) return current.map((line) => (line.key === key ? { ...line, quantity: line.quantity + 1 } : line));
      return [
        ...current,
        {
          key,
          productId: product.id,
          name: product.name,
          quantity: 1,
          unitPrice: Number(product.price) + extra,
          modifierIds,
          modifierNames,
        },
      ];
    });
  }

  function complete() {
    if (!cart.length) return toast.error("Cart is empty");
    start(async () => {
      const result = await createPosOrderAction({
        source: "POS",
        orderType,
        items: cart.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          modifierIds: line.modifierIds,
        })),
        customerId: customerId || undefined,
        customerName: walkInName,
        customerPhone: walkInPhone || undefined,
        discount: props.canDiscount ? discount : "0",
        paymentMethod: "CASH",
        idempotencyKey: crypto.randomUUID(),
      });
      if (!result.ok) toast.error(result.error);
      else {
        toast.success(`Order ${result.data.orderNumber} paid in cash`);
        setCart([]);
      }
    });
  }

  const receipt = useMemo(
    () =>
      cart
        .map((line) => `${line.quantity} x ${line.name}${line.modifierNames.length ? ` (${line.modifierNames.join(", ")})` : ""}`)
        .join("\n"),
    [cart],
  );

  return (
    <div className="grid gap-4 xl:grid-cols-[1.4fr_0.9fr]">
      <section className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search products" />
          <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="h-10 rounded-lg border px-3">
            <option value="all">All</option>
            {props.menu.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {visible.map((product) => (
            <button
              key={product.id}
              disabled={!product.isAvailable}
              onClick={() => addProduct(product)}
              className="rounded-2xl border bg-white p-3 text-left shadow-sm disabled:opacity-40"
            >
              <div className="mb-2 flex h-24 items-center justify-center rounded-xl bg-slate-100 text-sm text-slate-400">
                {product.image ? <img src={product.image} alt="" className="h-full w-full object-cover rounded-xl" /> : "No image"}
              </div>
              <p className="font-medium">{product.name}</p>
              <p className="text-sm text-sky-700">{formatCurrency(product.price, props.currency)}</p>
            </button>
          ))}
        </div>
      </section>
      <aside className="space-y-4 rounded-2xl border bg-white p-4">
        <div className="rounded-xl bg-slate-50 p-3 text-sm">
          {props.session ? (
            <p>
              Cash session open · expected {formatCurrency(props.session.summary?.expected ?? "0", props.currency)}
            </p>
          ) : (
            <div className="flex gap-2">
              <Input value={opening} onChange={(e) => setOpening(e.target.value)} />
              <Button
                size="sm"
                onClick={() =>
                  start(async () => {
                    const result = await openSessionAction(opening);
                    if (!result.ok) toast.error(result.error);
                    else toast.success("Session opened");
                  })
                }
              >
                Open
              </Button>
            </div>
          )}
        </div>
        <div className="space-y-2">
          {cart.length === 0 && <p className="text-sm text-slate-500">No items yet.</p>}
          {cart.map((line) => (
            <div key={line.key} className="flex items-center justify-between text-sm">
              <div>
                <p>{line.name}</p>
                <p className="text-xs text-slate-400">{line.modifierNames.join(", ")}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setCart((c) => c.map((l) => (l.key === line.key ? { ...l, quantity: Math.max(1, l.quantity - 1) } : l)))}>-</button>
                {line.quantity}
                <button onClick={() => setCart((c) => c.map((l) => (l.key === line.key ? { ...l, quantity: l.quantity + 1 } : l)))}>+</button>
                <button className="text-red-600" onClick={() => setCart((c) => c.filter((l) => l.key !== line.key))}>
                  x
                </button>
              </div>
            </div>
          ))}
        </div>
        <select value={orderType} onChange={(e) => setOrderType(e.target.value as typeof orderType)} className="h-10 w-full rounded-lg border px-3">
          <option value="DINE_IN">Dine in</option>
          <option value="PICKUP">Pickup</option>
          <option value="DELIVERY">Delivery</option>
        </select>
        <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="h-10 w-full rounded-lg border px-3">
          <option value="">Walk-in customer</option>
          {props.customers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name} · {c.phone}
            </option>
          ))}
        </select>
        <Input value={walkInName} onChange={(e) => setWalkInName(e.target.value)} placeholder="Customer name" />
        <Input value={walkInPhone} onChange={(e) => setWalkInPhone(e.target.value)} placeholder="Phone" />
        {props.canDiscount && <Input value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder="Discount" />}
        <div className="space-y-1 text-sm">
          <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(subtotal, props.currency)}</span></div>
          <div className="flex justify-between"><span>Discount</span><span>{formatCurrency(discountNum, props.currency)}</span></div>
          <div className="flex justify-between"><span>Tax</span><span>{formatCurrency(tax, props.currency)}</span></div>
          <div className="flex justify-between font-semibold"><span>Total</span><span>{formatCurrency(total, props.currency)}</span></div>
          <p className="text-xs text-slate-400">Displayed totals are estimates. Server recalculates the charge.</p>
        </div>
        <Button className="w-full" disabled={pending} onClick={complete}>
          Complete cash order
        </Button>
        <pre className="whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-xs">{receipt || "Receipt preview"}</pre>
        {props.session && (
          <div className="flex gap-2">
            <Input value={actual} onChange={(e) => setActual(e.target.value)} placeholder="Actual cash" />
            <Button
              variant="outline"
              onClick={() =>
                start(async () => {
                  const result = await closeSessionAction(props.session!.id, actual);
                  if (!result.ok) toast.error(result.error);
                  else toast.success(`Closed. Difference ${result.data.difference}`);
                })
              }
            >
              Close
            </Button>
          </div>
        )}
      </aside>
    </div>
  );
}
