import { prisma } from "@/lib/prisma";
import { NotFoundError } from "@/lib/errors";

export function listEmployees(tenantId: string) {
  return prisma.employee.findMany({ where: { tenantId }, orderBy: { createdAt: "desc" } });
}

export function createEmployee(input: {
  tenantId: string;
  name: string;
  phone?: string;
  email?: string;
  jobTitle: string;
  baseSalary: string;
  hireDate?: Date;
}) {
  return prisma.employee.create({ data: input });
}

export async function updateEmployee(
  tenantId: string,
  id: string,
  data: Partial<{
    name: string;
    phone: string;
    email: string;
    jobTitle: string;
    baseSalary: string;
    isActive: boolean;
  }>,
) {
  const employee = await prisma.employee.findFirst({ where: { id, tenantId } });
  if (!employee) throw new NotFoundError("Employee not found");
  return prisma.employee.update({ where: { id }, data });
}
