import {
  endOfMonth,
  format,
  parse,
  startOfMonth,
  differenceInCalendarDays,
} from "date-fns";

export function toYmd(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

export function parseYmd(ymd: string): Date {
  // Uses local timezone. Keep all app date comparisons in YYYY-MM-DD strings to avoid tz surprises.
  return parse(ymd, "yyyy-MM-dd", new Date());
}

export function getCurrentMonthRangeYmd(now = new Date()): {
  startYmd: string;
  endYmd: string;
} {
  const start = startOfMonth(now);
  const end = endOfMonth(now);
  return { startYmd: toYmd(start), endYmd: toYmd(end) };
}

export function daysInclusive(startYmd: string, endYmd: string): number {
  const start = parseYmd(startYmd);
  const end = parseYmd(endYmd);
  return differenceInCalendarDays(end, start) + 1;
}

export function maxYmd(a: string, b: string): string {
  return a > b ? a : b;
}

export function addDaysYmd(ymd: string, days: number): string {
  const d = parseYmd(ymd);
  d.setDate(d.getDate() + days);
  return toYmd(d);
}
