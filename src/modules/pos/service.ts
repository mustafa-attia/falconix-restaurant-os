import { prisma } from "@/lib/prisma";
import { AppError, NotFoundError } from "@/lib/errors";
import { addMoney, money, moneyToString, roundMoney } from "@/lib/money";

export async function getOpenCashSession(tenantId: string) {
  return prisma.cashSession.findFirst({
    where: { tenantId, status: "OPEN" },
    include: { movements: true, openedBy: { select: { name: true } } },
    orderBy: { openedAt: "desc" },
  });
}

export async function openCashSession(input: {
  tenantId: string;
  userId: string;
  openingBalance: string;
}) {
  const existing = await getOpenCashSession(input.tenantId);
  if (existing) throw new AppError("A cash session is already open", 409, "SESSION_OPEN");

  return prisma.$transaction(async (tx) => {
    const session = await tx.cashSession.create({
      data: {
        tenantId: input.tenantId,
        openedById: input.userId,
        openingBalance: input.openingBalance,
      },
    });
    await tx.cashMovement.create({
      data: {
        tenantId: input.tenantId,
        cashSessionId: session.id,
        type: "OPENING",
        amount: input.openingBalance,
        description: "Opening float",
      },
    });
    return session;
  });
}

export function expectedBalanceFromMovements(
  openingBalance: string,
  movements: { type: string; amount: { toString(): string } | string }[],
) {
  let expected = money(openingBalance);
  for (const movement of movements) {
    const amount = money(movement.amount.toString());
    if (movement.type === "IN" || movement.type === "SALE") expected = expected.plus(amount);
    if (movement.type === "OUT" || movement.type === "REFUND") expected = expected.minus(amount);
  }
  return roundMoney(expected);
}

export async function closeCashSession(input: {
  tenantId: string;
  userId: string;
  sessionId: string;
  actualClosingBalance: string;
}) {
  const session = await prisma.cashSession.findFirst({
    where: { id: input.sessionId, tenantId: input.tenantId },
    include: { movements: true },
  });
  if (!session) throw new NotFoundError("Cash session not found");
  if (session.status === "CLOSED") throw new AppError("Session already closed", 409);

  const expected = expectedBalanceFromMovements(
    session.openingBalance.toString(),
    session.movements.filter((item) => item.type !== "OPENING"),
  );
  const actual = money(input.actualClosingBalance);
  const difference = roundMoney(actual.minus(expected));

  return prisma.cashSession.update({
    where: { id: session.id },
    data: {
      status: "CLOSED",
      closedById: input.userId,
      closedAt: new Date(),
      expectedClosingBalance: moneyToString(expected),
      actualClosingBalance: moneyToString(actual),
      difference: moneyToString(difference),
    },
  });
}

export async function addCashMovement(input: {
  tenantId: string;
  sessionId: string;
  type: "IN" | "OUT";
  amount: string;
  description?: string;
}) {
  const session = await prisma.cashSession.findFirst({
    where: { id: input.sessionId, tenantId: input.tenantId, status: "OPEN" },
  });
  if (!session) throw new NotFoundError("Open cash session not found");
  if (money(input.amount).lessThanOrEqualTo(0)) throw new AppError("Invalid amount", 422);

  return prisma.cashMovement.create({
    data: {
      tenantId: input.tenantId,
      cashSessionId: session.id,
      type: input.type,
      amount: input.amount,
      description: input.description,
    },
  });
}

export function summarizeSession(session: {
  openingBalance: { toString(): string };
  movements: { type: string; amount: { toString(): string } }[];
}) {
  const sales = session.movements
    .filter((item) => item.type === "SALE")
    .reduce((sum, item) => addMoney(sum, item.amount.toString()), money(0));
  const refunds = session.movements
    .filter((item) => item.type === "REFUND")
    .reduce((sum, item) => addMoney(sum, item.amount.toString()), money(0));
  const ins = session.movements
    .filter((item) => item.type === "IN")
    .reduce((sum, item) => addMoney(sum, item.amount.toString()), money(0));
  const outs = session.movements
    .filter((item) => item.type === "OUT")
    .reduce((sum, item) => addMoney(sum, item.amount.toString()), money(0));
  const expected = expectedBalanceFromMovements(
    session.openingBalance.toString(),
    session.movements.filter((item) => item.type !== "OPENING"),
  );

  return {
    sales: moneyToString(sales),
    refunds: moneyToString(refunds),
    cashIn: moneyToString(ins),
    cashOut: moneyToString(outs),
    expected: moneyToString(expected),
  };
}
