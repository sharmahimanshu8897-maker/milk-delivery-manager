import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDb } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { InvoiceModel } from "@/models/Invoice";

export const dynamic = "force-dynamic";

const QuerySchema = z.object({
  periodId: z.string().optional(),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    periodId: url.searchParams.get("periodId") || undefined,
  });

  if (!parsed.success) {
    // Shouldn't happen, but keep predictable.
    return NextResponse.json({ invoices: [] });
  }

  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const filter: Record<string, unknown> = {};
  if (parsed.data.periodId) filter.billingPeriodId = parsed.data.periodId;

  const invoices = await InvoiceModel.find(filter)
    .populate("customerId")
    .populate("billingPeriodId")
    .sort({ createdAt: -1 });

  return NextResponse.json({ invoices });
}
