import { prisma } from "@/lib/prisma";
import { AppError, NotFoundError } from "@/lib/errors";
import type { z } from "zod";
import type { categorySchema, productSchema } from "@/lib/validations/menu";

export function listPublicMenu(tenantId: string) {
  return prisma.category.findMany({
    where: { tenantId, isActive: true },
    orderBy: { sortOrder: "asc" },
    include: {
      products: {
        where: { isAvailable: true },
        orderBy: { name: "asc" },
        include: {
          modifierGroups: {
            include: {
              group: { include: { modifiers: { where: { isAvailable: true } } } },
            },
          },
        },
      },
    },
  });
}

export function listCategories(tenantId: string) {
  return prisma.category.findMany({
    where: { tenantId },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
}

export async function createCategory(tenantId: string, data: z.infer<typeof categorySchema>) {
  return prisma.category.create({
    data: {
      tenantId,
      name: data.name,
      nameAr: data.nameAr,
      description: data.description,
      image: data.image || null,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    },
  });
}

export async function updateCategory(
  tenantId: string,
  id: string,
  data: Partial<z.infer<typeof categorySchema>>,
) {
  const category = await prisma.category.findFirst({ where: { id, tenantId } });
  if (!category) throw new NotFoundError("Category not found");
  return prisma.category.update({
    where: { id },
    data: {
      ...data,
      image: data.image === "" ? null : data.image,
    },
  });
}

export async function deleteCategory(tenantId: string, id: string) {
  const count = await prisma.product.count({ where: { tenantId, categoryId: id } });
  if (count > 0) {
    throw new AppError("Cannot delete a category that still has products", 422, "CATEGORY_IN_USE");
  }
  await prisma.category.deleteMany({ where: { id, tenantId } });
}

export function listProducts(tenantId: string) {
  return prisma.product.findMany({
    where: { tenantId },
    include: { category: true, modifierGroups: { include: { group: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function createProduct(tenantId: string, data: z.infer<typeof productSchema>) {
  const category = await prisma.category.findFirst({ where: { id: data.categoryId, tenantId } });
  if (!category) throw new NotFoundError("Category not found");

  return prisma.product.create({
    data: {
      tenantId,
      categoryId: data.categoryId,
      name: data.name,
      nameAr: data.nameAr,
      description: data.description,
      image: data.image || null,
      price: data.price,
      costPrice: data.costPrice,
      isAvailable: data.isAvailable,
      isFeatured: data.isFeatured,
      modifierGroups: {
        create: data.modifierGroupIds.map((groupId) => ({ groupId })),
      },
    },
  });
}

export async function updateProduct(
  tenantId: string,
  id: string,
  data: Partial<z.infer<typeof productSchema>>,
) {
  const product = await prisma.product.findFirst({ where: { id, tenantId } });
  if (!product) throw new NotFoundError("Product not found");

  return prisma.$transaction(async (tx) => {
    if (data.modifierGroupIds) {
      await tx.productModifierGroup.deleteMany({ where: { productId: id } });
      await tx.productModifierGroup.createMany({
        data: data.modifierGroupIds.map((groupId) => ({ productId: id, groupId })),
      });
    }

    return tx.product.update({
      where: { id },
      data: {
        categoryId: data.categoryId,
        name: data.name,
        nameAr: data.nameAr,
        description: data.description,
        image: data.image === "" ? null : data.image,
        price: data.price,
        costPrice: data.costPrice,
        isAvailable: data.isAvailable,
        isFeatured: data.isFeatured,
      },
    });
  });
}

export async function deleteProduct(tenantId: string, id: string) {
  const product = await prisma.product.findFirst({ where: { id, tenantId } });
  if (!product) throw new NotFoundError("Product not found");
  await prisma.product.delete({ where: { id } });
}

export async function getPublicTenant(slug: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      description: true,
      phone: true,
      address: true,
      currency: true,
      defaultLanguage: true,
      status: true,
      deliveryFee: true,
    },
  });
  if (!tenant || tenant.status !== "ACTIVE") throw new NotFoundError("Restaurant not found");
  return tenant;
}
