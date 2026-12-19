"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChefHat,
  CreditCard,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  ShoppingBag,
  Store,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { FalconiXMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import type { MembershipRole } from "@prisma/client";
import { hasPermission, type Permission } from "@/lib/permissions/roles";

const LINKS: { href: string; label: string; icon: typeof LayoutDashboard; permission: Permission }[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "dashboard:view" },
  { href: "/orders", label: "Orders", icon: ShoppingBag, permission: "orders:read" },
  { href: "/pos", label: "POS", icon: CreditCard, permission: "pos:use" },
  { href: "/kitchen", label: "Kitchen", icon: ChefHat, permission: "kitchen:use" },
  { href: "/products", label: "Products", icon: UtensilsCrossed, permission: "menu:read" },
  { href: "/categories", label: "Categories", icon: Package, permission: "menu:read" },
  { href: "/customers", label: "Customers", icon: Users, permission: "customers:read" },
  { href: "/expenses", label: "Expenses", icon: Wallet, permission: "expenses:read" },
  { href: "/reports", label: "Reports", icon: BarChart3, permission: "reports:read" },
  { href: "/employees", label: "Employees", icon: Store, permission: "employees:read" },
  { href: "/settings", label: "Settings", icon: Settings, permission: "settings:write" },
];

export function Sidebar({
  role,
  tenantName,
  locale,
}: {
  role: MembershipRole;
  tenantName: string;
  locale: "en" | "ar";
}) {
  const pathname = usePathname();
  const items = LINKS.filter((link) => hasPermission(role, link.permission));
  if (role === "CASHIER" && !items.find((item) => item.href === "/orders")) {
    items.unshift(LINKS[1]);
  }

  return (
    <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-navy-900 text-slate-100">
      <div className="flex items-center gap-3 px-5 py-6">
        <FalconiXMark />
        <div>
          <p className="text-sm font-semibold">FalconiX</p>
          <p className="text-[11px] text-sky-300">Restaurant OS</p>
        </div>
      </div>
      <div className="px-4 pb-4">
        <div className="rounded-xl bg-white/5 px-3 py-2 text-xs text-slate-300">
          {tenantName}
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                active ? "bg-sky-500 text-white" : "text-slate-300 hover:bg-white/10",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <p className="px-5 py-4 text-[11px] text-slate-400">
        {locale === "ar" ? "مدعوم من FalconiX" : "Powered by FalconiX"}
      </p>
    </aside>
  );
}
