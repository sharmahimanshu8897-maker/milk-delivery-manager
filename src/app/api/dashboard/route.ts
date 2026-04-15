import { NextResponse } from "next/server";

import { connectToDb } from "@/lib/db";
import { jsonError, roundMoney } from "@/lib/http";
import { addDaysYmd, parseYmd, toYmd } from "@/lib/dates";
import { CustomerModel } from "@/models/Customer";
import { DeliveryOverrideModel } from "@/models/DeliveryOverride";
import { InvoiceModel } from "@/models/Invoice";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const todayYmd = toYmd(new Date());

  const customers = await CustomerModel.find({
    isDeleted: false,
    status: "active",
  }).sort({ name: 1 });

  const activeCustomersCount = customers.length;

  const todayDate = parseYmd(todayYmd);

  const todaysActiveCustomers = customers.filter(
    (c) => new Date(c.startDate) <= todayDate,
  );

  const todayOverrides = await DeliveryOverrideModel.find({
    date: todayYmd,
    customerId: { $in: todaysActiveCustomers.map((c) => c._id) },
  });

  const overrideByCustomerId = new Map<string, (typeof todayOverrides)[number]>();
  for (const o of todayOverrides) overrideByCustomerId.set(String(o.customerId), o);

  let totalMilkToday = 0;
  let totalRevenueToday = 0;

  for (const c of todaysActiveCustomers) {
    const override = overrideByCustomerId.get(String(c._id));
    const qty = override ? override.quantity : c.milkQuantityPerDay;
    totalMilkToday += qty;
    totalRevenueToday += qty * c.pricePerUnit;
  }

  totalRevenueToday = roundMoney(totalRevenueToday);

  const pendingAgg = await InvoiceModel.aggregate([
    {
      $project: {
        pending: { $max: [0, { $subtract: ["$totalAmount", "$amountPaid"] }] },
      },
    },
    { $group: { _id: null, totalPending: { $sum: "$pending" } } },
  ]);

  const totalPendingPayments = roundMoney(pendingAgg?.[0]?.totalPending || 0);

  // Last 7 days series
  const days: string[] = [];
  for (let i = 6; i >= 0; i--) {
    days.push(addDaysYmd(todayYmd, -i));
  }

  const overrides7 = await DeliveryOverrideModel.find({
    date: { $in: days },
    customerId: { $in: customers.map((c) => c._id) },
  });

  const overrideKey = (date: string, customerId: string) => `${date}:${customerId}`;
  const overrideMap = new Map<string, (typeof overrides7)[number]>();
  for (const o of overrides7) {
    overrideMap.set(overrideKey(o.date, String(o.customerId)), o);
  }

  const last7Days = days.map((d) => {
    const dd = parseYmd(d);
    const customersForDay = customers.filter((c) => new Date(c.startDate) <= dd);

    let milk = 0;
    let revenue = 0;

    for (const c of customersForDay) {
      const o = overrideMap.get(overrideKey(d, String(c._id)));
      const qty = o ? o.quantity : c.milkQuantityPerDay;
      milk += qty;
      revenue += qty * c.pricePerUnit;
    }

    return { date: d, milk, revenue: roundMoney(revenue) };
  });

  return NextResponse.json({
    todayYmd,
    totalMilkToday,
    totalRevenueToday,
    activeCustomersCount,
    totalPendingPayments,
    last7Days,
  });
}
