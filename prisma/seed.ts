import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const demoPassword = process.env.DEMO_PASSWORD;
  if (!demoPassword) {
    throw new Error("DEMO_PASSWORD must be set before running the development seed");
  }
  const passwordHash = await bcrypt.hash(demoPassword, 12);
  const tenant = await prisma.tenant.upsert({
    where: { slug: "falconix-demo" },
    update: {},
    create: {
      name: "FalconiX Demo Restaurant",
      slug: "falconix-demo",
      email: "owner@falconix.demo",
      phone: "+20 100 000 0000",
      address: "Cairo, Egypt",
      currency: "EGP",
      timezone: "Africa/Cairo",
      defaultLanguage: "AR",
      status: "ACTIVE",
    },
  });

  let plan = await prisma.plan.findFirst({ where: { name: "Starter" } });
  if (!plan) {
    plan = await prisma.plan.create({
      data: { name: "Starter", monthlyPrice: "499", yearlyPrice: "4990", features: ["pos", "kds", "website", "reports"] },
    });
  }

  await prisma.subscription.upsert({
    where: { id: tenant.id },
    update: {},
    create: {
      id: tenant.id,
      tenantId: tenant.id,
      planId: plan.id,
      status: "ACTIVE",
      startsAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      billingPeriod: "YEARLY",
    },
  });

  const accounts = [
    ["Owner", "owner@falconix.demo", "OWNER"],
    ["Manager", "manager@falconix.demo", "MANAGER"],
    ["Cashier One", "cashier1@falconix.demo", "CASHIER"],
    ["Cashier Two", "cashier2@falconix.demo", "CASHIER"],
    ["Kitchen One", "kitchen1@falconix.demo", "KITCHEN"],
    ["Kitchen Two", "kitchen2@falconix.demo", "KITCHEN"],
  ] as const;

  for (const [name, email, role] of accounts) {
    const user = await prisma.user.upsert({
      where: { email },
      update: { passwordHash },
      create: { name, email, passwordHash, locale: "AR" },
    });
    await prisma.membership.upsert({
      where: { tenantId_userId: { tenantId: tenant.id, userId: user.id } },
      update: { role, isActive: true },
      create: { tenantId: tenant.id, userId: user.id, role, isActive: true },
    });
  }

  const categoryNames = ["Burgers", "Pizza", "Sandwiches", "Drinks", "Desserts"];
  for (let i = 0; i < categoryNames.length; i++) {
    await prisma.category.upsert({
      where: { id: `${tenant.id}-${i + 1}` },
      update: {},
      create: { id: `${tenant.id}-${i + 1}`, tenantId: tenant.id, name: categoryNames[i], sortOrder: i },
    });
  }

  const products = [
    ["Classic Burger", 145, 65, 1], ["FalconiX Burger", 185, 82, 1],
    ["Cheese Pizza", 220, 95, 2], ["Pepperoni Pizza", 260, 115, 2],
    ["Chicken Shawarma", 110, 48, 3], ["Beef Sandwich", 125, 55, 3],
    ["French Fries", 70, 25, 3], ["Cola", 35, 12, 4],
    ["Fresh Lemon", 45, 15, 4], ["Iced Tea", 40, 14, 4],
    ["Chocolate Cake", 95, 38, 5], ["Cheesecake", 105, 42, 5],
  ];
  for (let i = 0; i < products.length; i++) {
    const [name, price, cost, categoryIndex] = products[i];
    await prisma.product.upsert({
      where: { id: `${tenant.id}-product-${i + 1}` },
      update: {},
      create: {
        id: `${tenant.id}-product-${i + 1}`,
        tenantId: tenant.id,
        categoryId: `${tenant.id}-${categoryIndex}`,
        name: String(name),
        price: String(price),
        costPrice: String(cost),
        isAvailable: true,
        isFeatured: i < 4,
      },
    });
  }

  console.log("Seeded FalconiX Demo Restaurant");
  console.log("Development accounts use the configured DEMO_PASSWORD.");
}

main().finally(() => prisma.$disconnect());
