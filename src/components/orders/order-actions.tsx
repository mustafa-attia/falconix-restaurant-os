"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { updateOrderStatusAction } from "@/app/actions/orders";
import { Button } from "@/components/ui/button";
import type { OrderStatus } from "@prisma/client";

const NEXT: Partial<Record<OrderStatus, OrderStatus>> = {
  PENDING: "ACCEPTED",
  ACCEPTED: "PREPARING",
  PREPARING: "READY",
  READY: "COMPLETED",
};

export function OrderActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const [pending, start] = useTransition();
  const next = NEXT[status];

  function run(target: OrderStatus, cancelReason?: string) {
    start(async () => {
      const result = await updateOrderStatusAction(orderId, { status: target, cancelReason });
      if (!result.ok) toast.error(result.error);
      else toast.success(`Order ${target.toLowerCase()}`);
    });
  }

  return (
    <div className="flex flex-wrap gap-2">
      {next && (
        <Button size="sm" disabled={pending} onClick={() => run(next)}>
          Mark {next}
        </Button>
      )}
      {status !== "CANCELLED" && status !== "COMPLETED" && (
        <Button
          size="sm"
          variant="danger"
          disabled={pending}
          onClick={() => {
            const reason = window.prompt("Cancel reason");
            if (reason) run("CANCELLED", reason);
          }}
        >
          Cancel
        </Button>
      )}
      <Button size="sm" variant="outline" onClick={() => window.print()}>
        Print
      </Button>
    </div>
  );
}
