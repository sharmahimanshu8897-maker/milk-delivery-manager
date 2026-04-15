import { NextResponse } from "next/server";

import { connectToDb } from "@/lib/db";
import { getCurrentMonthRangeYmd, toYmd } from "@/lib/dates";
import { jsonError, roundMoney } from "@/lib/http";
import { BillingPeriodModel } from "@/models/BillingPeriod";
import { CustomerModel } from "@/models/Customer";
import { DeliveryOverrideModel } from "@/models/DeliveryOverride";
import { InvoiceModel } from "@/models/Invoice";
import { computeTotalQuantityForPeriod } from "@/lib/billing";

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

  const { startYmd, endYmd } = getCurrentMonthRangeYmd();
  const period = await BillingPeriodModel.findOne({ startYmd });

  const customers = await CustomerModel.find({ isDeleted: false }).sort({ name: 1 });

  // If closed, prefer invoices.
  if (period?.isClosed) {
    const invoices = await InvoiceModel.find({ billingPeriodId: period._id }).populate(
      "customerId",
    );

    const byCustomerId = new Map<string, (typeof invoices)[number]>();
    for (const i of invoices) byCustomerId.set(String(i.customerId?._id || i.customerId), i);

    const rows = customers.map((c) => {
      const inv = byCustomerId.get(String(c._id));
      const totalAmount = inv?.totalAmount || 0;
      const amountPaid = inv?.amountPaid || 0;
      const pending = Math.max(0, totalAmount - amountPaid);
      return {
        customerId: String(c._id),
        name: c.name,
        phone: c.phone,
        totalAmount: roundMoney(totalAmount),
        amountPaid: roundMoney(amountPaid),
        pending: roundMoney(pending),
        status: inv?.status || "unpaid",
      };
    });

    return NextResponse.json({ startYmd: period.startYmd, endYmd: period.endYmd, rows });
  }

  // Estimated for current open month (through today)
  const throughYmd = toYmd(new Date()) < endYmd ? toYmd(new Date()) : endYmd;

  const customerIds = customers.map((c) => c._id);

  const overrides = await DeliveryOverrideModel.find({
    customerId: { $in: customerIds },
    date: { $gte: startYmd, $lte: throughYmd },
  });

  const overridesByCustomerId = new Map<string, typeof overrides>();
  for (const o of overrides) {
    const key = String(o.customerId);
    const list = overridesByCustomerId.get(key) || [];
    list.push(o);
    overridesByCustomerId.set(key, list);
  }

  const rows = customers.map((c) => {
    const qty = computeTotalQuantityForPeriod({
      customer: c,
      periodStartYmd: startYmd,
      periodEndYmd: throughYmd,
      overrides: overridesByCustomerId.get(String(c._id)) || [],
    });

    const totalAmount = roundMoney(qty * c.pricePerUnit);

    return {
      customerId: String(c._id),
      name: c.name,
      phone: c.phone,
      quantityDelivered: qty,
      totalAmount,
    };
  });

  return NextResponse.json({ startYmd, endYmd, throughYmd, rows });
}
