import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDb } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { DeliveryOverrideModel } from "@/models/DeliveryOverride";

export const dynamic = "force-dynamic";

const BodySchema = z.object({
  customerId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  quantity: z.number().nonnegative(),
  note: z.string().optional().default(""),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON", 400);
  }

  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid override payload", 400, parsed.error.flatten());
  }

  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const override = await DeliveryOverrideModel.findOneAndUpdate(
    { customerId: parsed.data.customerId, date: parsed.data.date },
    { $set: { quantity: parsed.data.quantity, note: parsed.data.note } },
    { upsert: true, new: true },
  );

  return NextResponse.json({ override });
}
