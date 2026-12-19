import { ForbiddenError, UnauthorizedError } from "@/lib/errors";
import type { AuthContext } from "@/lib/auth/session";
import { hasPermission, type Permission } from "@/lib/permissions/roles";

export type { Permission };
export { hasPermission };

export function requirePermission(ctx: AuthContext, permission: Permission) {
  if (!ctx.membership || !ctx.tenant) {
    throw new UnauthorizedError("No restaurant membership");
  }
  if (ctx.tenant.status === "SUSPENDED") {
    throw new ForbiddenError("Restaurant account is suspended");
  }
  if (!hasPermission(ctx.membership.role, permission)) {
    throw new ForbiddenError();
  }
  return { tenantId: ctx.tenant.id, userId: ctx.user.id, role: ctx.membership.role };
}

export function requireSuperAdmin(ctx: AuthContext) {
  if (!ctx.user.isSuperAdmin) {
    throw new ForbiddenError("Super Admin access required");
  }
}

export function tenantScoped<T extends { tenantId: string }>(tenantId: string, record: T | null) {
  if (!record || record.tenantId !== tenantId) {
    throw new ForbiddenError("Cross-tenant access denied");
  }
  return record;
}
