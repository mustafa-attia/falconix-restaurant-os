import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword, createToken, hashToken } from "@/lib/auth/password";
import { createSession, destroySession, setActiveTenant } from "@/lib/auth/session";
import { AppError, UnauthorizedError } from "@/lib/errors";
import { rateLimit } from "@/lib/rate-limit";
import { slugify } from "@/lib/utils";
import type { registerSchema, loginSchema } from "@/lib/validations/auth";
import type { z } from "zod";
import { addDays } from "date-fns";

export async function registerRestaurant(input: z.infer<typeof registerSchema>, ip: string) {
  rateLimit(`register:${ip}`, 8, 60_000);

  const existing = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
  if (existing) throw new AppError("Email already registered", 409, "EMAIL_TAKEN");

  const baseSlug = slugify(input.restaurantName) || "restaurant";
  let slug = baseSlug;
  let n = 1;
  while (await prisma.tenant.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${n++}`;
  }

  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  const result = await prisma.$transaction(async (tx) => {
    let plan = await tx.plan.findFirst({ where: { name: "Starter", isActive: true } });
    if (!plan) {
      plan = await tx.plan.create({
        data: {
          name: "Starter",
          monthlyPrice: "499.00",
          yearlyPrice: "4990.00",
          features: ["pos", "kds", "website", "reports"],
        },
      });
    }

    const tenant = await tx.tenant.create({
      data: {
        name: input.restaurantName,
        slug,
        phone: input.phone,
        email: input.email.toLowerCase(),
        defaultLanguage: input.language,
        status: "ACTIVE",
        currency: "EGP",
        timezone: "Africa/Cairo",
      },
    });

    const user = await tx.user.create({
      data: {
        name: input.name,
        email: input.email.toLowerCase(),
        passwordHash,
        locale: input.language,
      },
    });

    await tx.membership.create({
      data: { tenantId: tenant.id, userId: user.id, role: "OWNER" },
    });

    await tx.subscription.create({
      data: {
        tenantId: tenant.id,
        planId: plan.id,
        status: "TRIALING",
        billingPeriod: "MONTHLY",
        startsAt: now,
        expiresAt: addDays(now, 14),
      },
    });

    const defaultCategories = ["Rent", "Electricity", "Water", "Internet", "Maintenance", "Supplies", "Salaries", "Other"];
    await tx.expenseCategory.createMany({
      data: defaultCategories.map((name) => ({ tenantId: tenant.id, name })),
    });

    await tx.auditLog.create({
      data: {
        tenantId: tenant.id,
        userId: user.id,
        action: "tenant.register",
        entityType: "Tenant",
        entityId: tenant.id,
      },
    });

    return { user, tenant };
  });

  await createSession({
    userId: result.user.id,
    email: result.user.email,
    superAdmin: result.user.isSuperAdmin,
  });
  await setActiveTenant(result.tenant.id);
  return result;
}

export async function loginUser(input: z.infer<typeof loginSchema>, ip: string) {
  rateLimit(`login:${ip}`, 12, 60_000);
  const user = await prisma.user.findUnique({
    where: { email: input.email.toLowerCase() },
    include: { memberships: { where: { isActive: true } } },
  });
  if (!user) throw new UnauthorizedError("Invalid credentials");
  const ok = await verifyPassword(input.password, user.passwordHash);
  if (!ok) throw new UnauthorizedError("Invalid credentials");

  await createSession({ userId: user.id, email: user.email, superAdmin: user.isSuperAdmin });
  if (user.memberships[0]) await setActiveTenant(user.memberships[0].tenantId);
  return user;
}

export async function logoutUser() {
  await destroySession();
}

export async function requestPasswordReset(email: string, ip: string) {
  rateLimit(`reset:${ip}`, 5, 60_000);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return { sent: true };

  const token = createToken();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash: hashToken(token),
      expiresAt: addDays(new Date(), 1),
    },
  });

  return { sent: true, devToken: process.env.NODE_ENV === "development" ? token : undefined };
}

export async function resetPassword(token: string, password: string) {
  const tokenHash = hashToken(token);
  const record = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!record || record.usedAt || record.expiresAt < new Date()) {
    throw new AppError("Invalid or expired reset token", 400, "RESET_INVALID");
  }

  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(password) },
    }),
    prisma.passwordResetToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);
}
