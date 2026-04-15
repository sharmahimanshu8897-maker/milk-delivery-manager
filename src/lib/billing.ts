import type { Customer } from "@/models/Customer";
import type { DeliveryOverride } from "@/models/DeliveryOverride";
import { daysInclusive, maxYmd, parseYmd, toYmd } from "@/lib/dates";

export function customerStartYmd(customer: Customer): string {
  return toYmd(new Date(customer.startDate));
}

export function computeTotalQuantityForPeriod(params: {
  customer: Customer;
  periodStartYmd: string;
  periodEndYmd: string;
  overrides: DeliveryOverride[];
}): number {
  const { customer, periodStartYmd, periodEndYmd, overrides } = params;

  // If customer started after the period ends, nothing delivered.
  const startYmd = maxYmd(periodStartYmd, customerStartYmd(customer));
  if (startYmd > periodEndYmd) return 0;

  const defaultPerDay = customer.milkQuantityPerDay;
  const days = daysInclusive(startYmd, periodEndYmd);

  // Start with default total.
  let total = days * defaultPerDay;

  // Apply overrides (replace default quantity on that day)
  for (const o of overrides) {
    if (o.date < startYmd || o.date > periodEndYmd) continue;
    total += o.quantity - defaultPerDay;
  }

  return total;
}

export function isCustomerActiveOnAllowingForStartDate(
  customer: Customer,
  ymd: string,
): boolean {
  const d = parseYmd(ymd);
  return new Date(customer.startDate) <= d;
}
