import type { MembershipRole } from "@prisma/client";

export type Permission =
  | "dashboard:view"
  | "orders:read"
  | "orders:write"
  | "orders:cancel"
  | "menu:read"
  | "menu:write"
  | "customers:read"
  | "customers:write"
  | "pos:use"
  | "pos:discount"
  | "kitchen:use"
  | "expenses:read"
  | "expenses:write"
  | "reports:read"
  | "employees:read"
  | "employees:write"
  | "settings:write"
  | "cash:manage";

export const ROLE_PERMISSIONS: Record<MembershipRole, Permission[]> = {
  OWNER: [
    "dashboard:view",
    "orders:read",
    "orders:write",
    "orders:cancel",
    "menu:read",
    "menu:write",
    "customers:read",
    "customers:write",
    "pos:use",
    "pos:discount",
    "kitchen:use",
    "expenses:read",
    "expenses:write",
    "reports:read",
    "employees:read",
    "employees:write",
    "settings:write",
    "cash:manage",
  ],
  MANAGER: [
    "dashboard:view",
    "orders:read",
    "orders:write",
    "orders:cancel",
    "menu:read",
    "menu:write",
    "customers:read",
    "customers:write",
    "pos:use",
    "pos:discount",
    "kitchen:use",
    "expenses:read",
    "expenses:write",
    "reports:read",
    "employees:read",
    "cash:manage",
  ],
  CASHIER: [
    "orders:read",
    "orders:write",
    "customers:read",
    "customers:write",
    "pos:use",
    "menu:read",
    "cash:manage",
  ],
  KITCHEN: ["kitchen:use", "orders:read"],
  ACCOUNTANT: [
    "dashboard:view",
    "orders:read",
    "expenses:read",
    "expenses:write",
    "reports:read",
  ],
};

export function hasPermission(role: MembershipRole, permission: Permission) {
  return ROLE_PERMISSIONS[role].includes(permission);
}
