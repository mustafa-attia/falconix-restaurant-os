import { prisma } from "@/lib/prisma";
import { NotFoundError } from "@/lib/errors";

export function listExpenseCategories(tenantId: string) {
  return prisma.expenseCategory.findMany({ where: { tenantId }, orderBy: { name: "asc" } });
}

export function listExpenses(tenantId: string, start?: Date, end?: Date) {
  return prisma.expense.findMany({
    where: {
      tenantId,
      expenseDate: start && end ? { gte: start, lte: end } : undefined,
    },
    include: { category: true, createdBy: { select: { name: true } } },
    orderBy: { expenseDate: "desc" },
  });
}

export async function createExpense(input: {
  tenantId: string;
  userId: string;
  categoryId: string;
  amount: string;
  description?: string;
  expenseDate: Date;
}) {
  const category = await prisma.expenseCategory.findFirst({
    where: { id: input.categoryId, tenantId: input.tenantId },
  });
  if (!category) throw new NotFoundError("Expense category not found");

  return prisma.expense.create({
    data: {
      tenantId: input.tenantId,
      categoryId: input.categoryId,
      amount: input.amount,
      description: input.description,
      expenseDate: input.expenseDate,
      createdById: input.userId,
    },
  });
}

export async function deleteExpense(tenantId: string, id: string) {
  await prisma.expense.deleteMany({ where: { id, tenantId } });
}
