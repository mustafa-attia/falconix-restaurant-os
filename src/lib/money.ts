import Decimal from "decimal.js";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export type MoneyInput = Decimal.Value;

export function money(value: MoneyInput = 0): Decimal {
  if (value instanceof Decimal) return value;
  if (value === null || value === undefined || value === "") return new Decimal(0);
  return new Decimal(value);
}

export function moneyToString(value: MoneyInput): string {
  return money(value).toFixed(2);
}

export function addMoney(...values: MoneyInput[]): Decimal {
  return values.reduce<Decimal>((sum, value) => sum.plus(money(value)), new Decimal(0));
}

export function multiplyMoney(a: MoneyInput, b: MoneyInput): Decimal {
  return money(a).times(money(b));
}

export function percentOf(amount: MoneyInput, percent: MoneyInput): Decimal {
  return money(amount).times(money(percent)).dividedBy(100);
}

export function roundMoney(value: MoneyInput): Decimal {
  return money(value).toDecimalPlaces(2);
}

export function compareMoney(a: MoneyInput, b: MoneyInput): number {
  return money(a).comparedTo(money(b));
}

export function isPositive(value: MoneyInput): boolean {
  return money(value).greaterThan(0);
}
