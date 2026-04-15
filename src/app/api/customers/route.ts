import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDb } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { CustomerModel } from "@/models/Customer";

export const dynamic = "force-dynamic";

const CreateCustomerSchema = z.object({
  name: z.string().min(1),
  phone: z.string().optional().default(""),
  address: z.string().optional().default(""),
  milkQuantityPerDay: z.number().nonnegative(),
  pricePerUnit: z.number().nonnegative(),
  startDate: z.string().min(1), // ISO string or YYYY-MM-DD
  status: z.enum(["active", "inactive"]).optional().default("active"),
});

export async function GET() {
  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const customers = await CustomerModel.find({ isDeleted: false }).sort({ name: 1 });
  return NextResponse.json({ customers });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON", 400);
  }

  const parsed = CreateCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid customer payload", 400, parsed.error.flatten());
  }

  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const created = await CustomerModel.create({
    ...parsed.data,
    startDate: new Date(parsed.data.startDate),
  });

  return NextResponse.json({ customer: created }, { status: 201 });
}
