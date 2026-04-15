import { NextResponse } from "next/server";

import { connectToDb } from "@/lib/db";
import { computeTotalQuantityForPeriod } from "@/lib/billing";
import { getCurrentMonthRangeYmd, toYmd } from "@/lib/dates";
import { jsonError, roundMoney } from "@/lib/http";
import { BillingPeriodModel } from "@/models/BillingPeriod";
import { CustomerModel } from "@/models/Customer";
import { DeliveryOverrideModel } from "@/models/DeliveryOverride";
import { InvoiceModel } from "@/models/Invoice";

export const dynamic = "force-dynamic";

function computeInvoiceStatus(totalAmount: number, amountPaid: number) {
  if (amountPaid >= totalAmount && totalAmount > 0) return "paid" as const;
  if (amountPaid > 0) return "partial" as const;
  return "unpaid" as const;
}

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

  const period =
    (await BillingPeriodModel.findOne({ startYmd })) ||
    (await BillingPeriodModel.create({ startYmd, endYmd }));

  // Upsert invoices to-date (so you can record payments even before month closes).
  // If the period is closed, invoices are already final.
  const today = toYmd(new Date());
  const throughYmd = today < period.endYmd ? today : period.endYmd;

  if (!period.isClosed) {
    const customers = await CustomerModel.find({
      isDeleted: false,
      status: "active",
    });

    const customerIds = customers.map((c) => c._id);

    const overrides = await DeliveryOverrideModel.find({
      customerId: { $in: customerIds },
      date: { $gte: period.startYmd, $lte: throughYmd },
    });

    const overridesByCustomerId = new Map<string, typeof overrides>();
    for (const o of overrides) {
      const key = String(o.customerId);
      const list = overridesByCustomerId.get(key) || [];
      list.push(o);
      overridesByCustomerId.set(key, list);
    }

    for (const customer of customers) {
      const totalQty = computeTotalQuantityForPeriod({
        customer,
        periodStartYmd: period.startYmd,
        periodEndYmd: throughYmd,
        overrides: overridesByCustomerId.get(String(customer._id)) || [],
      });

      const totalAmount = roundMoney(totalQty * customer.pricePerUnit);

      const existing = await InvoiceModel.findOne({
        billingPeriodId: period._id,
        customerId: customer._id,
      });

      const amountPaid = existing?.amountPaid || 0;
      const status = computeInvoiceStatus(totalAmount, amountPaid);

      await InvoiceModel.findOneAndUpdate(
        { billingPeriodId: period._id, customerId: customer._id },
        {
          $set: {
            totalAmount,
            amountPaid,
            status,
          },
        },
        { upsert: true },
      );
    }
  }

  return NextResponse.json({ period, throughYmd });
}
