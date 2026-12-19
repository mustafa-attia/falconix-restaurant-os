import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import type { MembershipRole } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { UnauthorizedError } from "@/lib/errors";

const COOKIE_NAME = "fx_session";
const TENANT_COOKIE = "fx_tenant";

function getSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET must be at least 16 characters");
  }
  return new TextEncoder().encode(secret);
}

export type SessionPayload = {
  userId: string;
  email: string;
  superAdmin?: boolean;
};

export async function createSession(payload: SessionPayload) {
  const token = await new SignJWT({ ...payload, superAdmin: payload.superAdmin === true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());

  const jar = await cookies();
  jar.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE_NAME);
  jar.delete(TENANT_COOKIE);
}

export async function readSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const token = jar.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecret());
    if (typeof payload.userId !== "string" || typeof payload.email !== "string") {
      return null;
    }
    return { userId: payload.userId, email: payload.email };
  } catch {
    return null;
  }
}

export type AuthContext = {
  user: {
    id: string;
    name: string;
    email: string;
    isSuperAdmin: boolean;
    locale: "AR" | "EN";
  };
  membership: {
    id: string;
    tenantId: string;
    role: MembershipRole;
  } | null;
  tenant: {
    id: string;
    name: string;
    slug: string;
    currency: string;
    timezone: string;
    defaultLanguage: "AR" | "EN";
    taxRate: string;
    deliveryFee: string;
    logo: string | null;
    status: string;
  } | null;
};

export async function getAuthContext(): Promise<AuthContext | null> {
  const session = await readSession();
  if (!session) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { memberships: { where: { isActive: true }, include: { tenant: true } } },
  });

  if (!user) return null;

  const jar = await cookies();
  const preferredTenant = jar.get(TENANT_COOKIE)?.value;
  const membership =
    user.memberships.find((item) => item.tenantId === preferredTenant) ??
    user.memberships[0] ??
    null;

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      isSuperAdmin: user.isSuperAdmin,
      locale: user.locale,
    },
    membership: membership
      ? { id: membership.id, tenantId: membership.tenantId, role: membership.role }
      : null,
    tenant: membership
      ? {
          id: membership.tenant.id,
          name: membership.tenant.name,
          slug: membership.tenant.slug,
          currency: membership.tenant.currency,
          timezone: membership.tenant.timezone,
          defaultLanguage: membership.tenant.defaultLanguage,
          taxRate: membership.tenant.taxRate.toString(),
          deliveryFee: membership.tenant.deliveryFee.toString(),
          logo: membership.tenant.logo,
          status: membership.tenant.status,
        }
      : null,
  };
}

export async function requireAuth() {
  const ctx = await getAuthContext();
  if (!ctx) throw new UnauthorizedError();
  return ctx;
}

export async function setActiveTenant(tenantId: string) {
  const jar = await cookies();
  jar.set(TENANT_COOKIE, tenantId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export { COOKIE_NAME, TENANT_COOKIE };
