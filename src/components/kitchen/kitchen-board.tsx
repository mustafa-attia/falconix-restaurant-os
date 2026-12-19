"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { updateOrderStatusAction } from "@/app/actions/orders";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type KitchenOrder = {
  id: string;
  orderNumber: string;
  source: string;
  status: "PENDING" | "ACCEPTED" | "PREPARING" | "READY" | "COMPLETED" | "CANCELLED";
  notes: string | null;
  customerNameSnapshot: string | null;
  createdAt: string;
  items: {
    id: string;
    quantity: number;
    productNameSnapshot: string;
    modifiers: { id: string; modifierNameSnapshot: string }[];
  }[];
};

function nextStatus(status: KitchenOrder["status"]) {
  if (status === "PENDING") return "ACCEPTED" as const;
  if (status === "ACCEPTED") return "PREPARING" as const;
  if (status === "PREPARING") return "READY" as const;
  if (status === "READY") return "COMPLETED" as const;
  return null;
}

function elapsed(createdAt: string) {
  const mins = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000);
  return `${mins}m`;
}

export function KitchenBoard({ tenantId, initialOrders }: { tenantId: string; initialOrders: KitchenOrder[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [pending, start] = useTransition();
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((v) => v + 1), 30000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      const poll = setInterval(() => {
        fetch("/api/kitchen/orders")
          .then((r) => r.json())
          .then((payload) => {
            if (payload.ok) setOrders(payload.data);
          });
      }, 8000);
      return () => clearInterval(poll);
    }
    const channel = supabase
      .channel(`orders-${tenantId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "Order", filter: `tenantId=eq.${tenantId}` },
        () => {
          fetch("/api/kitchen/orders")
            .then((r) => r.json())
            .then((payload) => {
              if (payload.ok) setOrders(payload.data);
            });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [tenantId]);

  const grouped = useMemo(() => {
    return {
      PENDING: orders.filter((o) => o.status === "PENDING"),
      PREPARING: orders.filter((o) => o.status === "ACCEPTED" || o.status === "PREPARING"),
      READY: orders.filter((o) => o.status === "READY"),
    };
  }, [orders, tick]);

  function advance(order: KitchenOrder) {
    const status = nextStatus(order.status);
    if (!status) return;
    start(async () => {
      const result = await updateOrderStatusAction(order.id, { status });
      if (!result.ok) toast.error(result.error);
      else setOrders((current) => current.map((item) => (item.id === order.id ? { ...item, status } : item)));
    });
  }

  const columns = [
    { key: "PENDING" as const, title: "New Orders" },
    { key: "PREPARING" as const, title: "Preparing" },
    { key: "READY" as const, title: "Ready" },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {columns.map((column) => (
        <section key={column.key} className="rounded-2xl bg-slate-100 p-3">
          <h2 className="mb-3 font-semibold">{column.title}</h2>
          <div className="space-y-3">
            {grouped[column.key].length === 0 && (
              <p className="rounded-xl bg-white p-6 text-center text-sm text-slate-500">No tickets</p>
            )}
            {grouped[column.key].map((order) => (
              <article key={order.id} className="rounded-2xl border bg-white p-4 shadow-sm">
                <div className="mb-2 flex items-center justify-between">
                  <p className="font-semibold">{order.orderNumber}</p>
                  <Badge tone={order.source === "POS" ? "navy" : "sky"}>{order.source}</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {order.customerNameSnapshot || "Guest"} · {elapsed(order.createdAt)}
                </p>
                <ul className="my-3 space-y-1 text-sm">
                  {order.items.map((item) => (
                    <li key={item.id}>
                      <strong>{item.quantity}×</strong> {item.productNameSnapshot}
                      {item.modifiers.length > 0 && (
                        <span className="block text-xs text-slate-500">
                          {item.modifiers.map((m) => m.modifierNameSnapshot).join(", ")}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
                {order.notes && <p className="mb-3 text-xs text-amber-700">Note: {order.notes}</p>}
                <Button size="sm" disabled={pending} onClick={() => advance(order)}>
                  {order.status === "PENDING"
                    ? "Accept order"
                    : order.status === "ACCEPTED"
                      ? "Start preparing"
                      : order.status === "PREPARING"
                        ? "Mark ready"
                        : "Mark completed"}
                </Button>
              </article>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
