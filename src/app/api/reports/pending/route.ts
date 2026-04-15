import { NextResponse } from "next/server";

import { connectToDb } from "@/lib/db";
import { jsonError, roundMoney } from "@/lib/http";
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

  const invoices = await InvoiceModel.find({ status: { $ne: "paid" } })
    .populate("customerId")
    .populate("billingPeriodId")
    .sort({ createdAt: -1 });

  const totalPending = roundMoney(
    invoices.reduce(
      (s, i) => s + Math.max(0, (i.totalAmount || 0) - (i.amountPaid || 0)),
      0,
    ),
  );

  return NextResponse.json({ invoices, totalPending });
}
