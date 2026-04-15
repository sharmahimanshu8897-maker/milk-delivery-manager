import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDb } from "@/lib/db";
import { jsonError, roundMoney } from "@/lib/http";
import { parseYmd } from "@/lib/dates";
import { CustomerModel } from "@/models/Customer";
import { DeliveryOverrideModel } from "@/models/DeliveryOverride";

export const dynamic = "force-dynamic";

const QuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = QuerySchema.safeParse({ date: url.searchParams.get("date") });
  if (!parsed.success) {
    return jsonError("Missing/invalid date. Expected YYYY-MM-DD", 400);
  }

  const { date } = parsed.data;
  const day = parseYmd(date);

  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const customers = await CustomerModel.find({
    isDeleted: false,
    status: "active",
    startDate: { $lte: day },
  }).sort({ name: 1 });

  const customerIds = customers.map((c) => c._id);

  const overrides = await DeliveryOverrideModel.find({
    date,
    customerId: { $in: customerIds },
  });

  const overrideByCustomerId = new Map<string, (typeof overrides)[number]>();
  for (const o of overrides) overrideByCustomerId.set(String(o.customerId), o);

  const deliveries = customers.map((c) => {
    const override = overrideByCustomerId.get(String(c._id));
    const quantity = override ? override.quantity : c.milkQuantityPerDay;
    const amount = roundMoney(quantity * c.pricePerUnit);
    return {
      customerId: String(c._id),
      customerName: c.name,
      phone: c.phone,
      quantity,
      pricePerUnit: c.pricePerUnit,
      amount,
      hasOverride: Boolean(override),
      overrideNote: override?.note || "",
    };
  });

  const totalMilk = deliveries.reduce((sum, d) => sum + d.quantity, 0);
  const totalRevenue = roundMoney(deliveries.reduce((sum, d) => sum + d.amount, 0));

  return NextResponse.json({ date, deliveries, totalMilk, totalRevenue });
}
