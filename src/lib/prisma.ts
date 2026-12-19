import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  const url = process.env.DATABASE_URL || "postgresql://build:build@127.0.0.1:5432/falconix_build";

  const isServerless = Boolean(process.env.VERCEL);
  const datasourceUrl =
    isServerless && !url.includes("connection_limit")
      ? `${url}${url.includes("?") ? "&" : "?"}pgbouncer=true&connection_limit=1`
      : url;

  return new PrismaClient({
    datasources: { db: { url: datasourceUrl } },
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
