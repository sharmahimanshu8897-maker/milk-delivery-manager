import { NextResponse } from "next/server";
import { z } from "zod";
import { parse, endOfMonth, format } from "date-fns";

import { connectToDb } from "@/lib/db";
import { jsonError, roundMoney } from "@/lib/http";
import { toYmd } from "@/lib/dates";
import { BillingPeriodModel } from "@/models/BillingPeriod";
import { InvoiceModel } from "@/models/Invoice";
import { CustomerModel } from "@/models/Customer";
import { DeliveryOverrideModel } from "@/models/DeliveryOverride";
import { computeTotalQuantityForPeriod } from "@/lib/billing";

export const dynamic = "force-dynamic";

const QuerySchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    month: url.searchParams.get("month") || undefined,
  });
  if (!parsed.success) {
    return jsonError("Invalid month. Expected YYYY-MM", 400);
  }

  const month = parsed.data.month || format(new Date(), "yyyy-MM");

  const startDate = parse(`${month}-01`, "yyyy-MM-dd", new Date());
  const endDate = endOfMonth(startDate);

  const startYmd = toYmd(startDate);
  const endYmd = toYmd(endDate);

  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const period = await BillingPeriodModel.findOne({ startYmd });

  if (period?.isClosed) {
    const invoices = await InvoiceModel.find({ billingPeriodId: period._id });
    const totalRevenue = roundMoney(
      invoices.reduce((s, i) => s + (i.totalAmount || 0), 0),
    );
    const totalPaid = roundMoney(invoices.reduce((s, i) => s + (i.amountPaid || 0), 0));
    const pending = roundMoney(totalRevenue - totalPaid);

    return NextResponse.json({
      month,
      startYmd: period.startYmd,
      endYmd: period.endYmd,
      isFinal: true,
      totalRevenue,
      totalPaid,
      pending,
      invoiceCount: invoices.length,
    });
  }

  // Estimated (to-date) revenue for open month
  const toDateEndYmd = toYmd(new Date()) < endYmd ? toYmd(new Date()) : endYmd;

  const customers = await CustomerModel.find({ isDeleted: false, status: "active" });
  const customerIds = customers.map((c) => c._id);

  const overrides = await DeliveryOverrideModel.find({
    customerId: { $in: customerIds },
    date: { $gte: startYmd, $lte: toDateEndYmd },
  });

  const overridesByCustomerId = new Map<string, typeof overrides>();
  for (const o of overrides) {
    const key = String(o.customerId);
    const list = overridesByCustomerId.get(key) || [];
    list.push(o);
    overridesByCustomerId.set(key, list);
  }

  let totalRevenue = 0;
  for (const c of customers) {
    const totalQty = computeTotalQuantityForPeriod({
      customer: c,
      periodStartYmd: startYmd,
      periodEndYmd: toDateEndYmd,
      overrides: overridesByCustomerId.get(String(c._id)) || [],
    });
    totalRevenue += totalQty * c.pricePerUnit;
  }

  totalRevenue = roundMoney(totalRevenue);

  return NextResponse.json({
    month,
    startYmd,
    endYmd,
    isFinal: false,
    throughYmd: toDateEndYmd,
    estimatedRevenue: totalRevenue,
  });
}
