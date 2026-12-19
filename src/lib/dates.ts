import { endOfDay, endOfMonth, startOfDay, startOfMonth, subDays } from "date-fns";

export type DatePreset =
  | "today"
  | "yesterday"
  | "last7"
  | "last30"
  | "thisMonth"
  | "custom";

export function rangeFromPreset(
  preset: DatePreset,
  _timezone: string,
  customStart?: Date,
  customEnd?: Date,
) {
  const now = new Date();

  if (preset === "custom" && customStart && customEnd) {
    return { start: startOfDay(customStart), end: endOfDay(customEnd) };
  }
  if (preset === "yesterday") {
    const day = subDays(now, 1);
    return { start: startOfDay(day), end: endOfDay(day) };
  }
  if (preset === "last7") {
    return { start: startOfDay(subDays(now, 6)), end: endOfDay(now) };
  }
  if (preset === "last30") {
    return { start: startOfDay(subDays(now, 29)), end: endOfDay(now) };
  }
  if (preset === "thisMonth") {
    return { start: startOfMonth(now), end: endOfMonth(now) };
  }
  return { start: startOfDay(now), end: endOfDay(now) };
}
