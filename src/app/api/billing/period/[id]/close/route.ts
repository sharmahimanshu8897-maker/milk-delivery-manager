import { NextResponse } from "next/server";

import { connectToDb } from "@/lib/db";
import { jsonError, roundMoney } from "@/lib/http";
import { BillingPeriodModel } from "@/models/BillingPeriod";
import { CustomerModel } from "@/models/Customer";
import { DeliveryOverrideModel } from "@/models/DeliveryOverride";
import { InvoiceModel } from "@/models/Invoice";
import { computeTotalQuantityForPeriod } from "@/lib/billing";

export const dynamic = "force-dynamic";

function computeInvoiceStatus(totalAmount: number, amountPaid: number) {
  if (amountPaid >= totalAmount && totalAmount > 0) return "paid" as const;
  if (amountPaid > 0) return "partial" as const;
  return "unpaid" as const;
}

import type { NextRequest } from "next/server";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const period = await BillingPeriodModel.findById(id);
  if (!period) return jsonError("Billing period not found", 404);
  if (period.isClosed) return jsonError("Billing period already closed", 400);

  const { startYmd, endYmd } = period;

  const customers = await CustomerModel.find({
    isDeleted: false,
    status: "active",
  });

  const customerIds = customers.map((c) => c._id);

  const overrides = await DeliveryOverrideModel.find({
    customerId: { $in: customerIds },
    date: { $gte: startYmd, $lte: endYmd },
  });

  const overridesByCustomerId = new Map<string, typeof overrides>();
  for (const o of overrides) {
    const key = String(o.customerId);
    const list = overridesByCustomerId.get(key) || [];
    list.push(o);
    overridesByCustomerId.set(key, list);
  }

  let invoiceCount = 0;

  for (const customer of customers) {
    // Customer might have started after the month ends
    const customerOverrides = overridesByCustomerId.get(String(customer._id)) || [];
    const totalQty = computeTotalQuantityForPeriod({
      customer,
      periodStartYmd: startYmd,
      periodEndYmd: endYmd,
      overrides: customerOverrides,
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

    invoiceCount += 1;
  }

  period.isClosed = true;
  period.closedAt = new Date();
  await period.save();

  return NextResponse.json({ ok: true, invoiceCount });
}
