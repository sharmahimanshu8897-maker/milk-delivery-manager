import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDb } from "@/lib/db";
import { jsonError } from "@/lib/http";
import { CustomerModel } from "@/models/Customer";

export const dynamic = "force-dynamic";

const UpdateCustomerSchema = z
  .object({
    name: z.string().min(1).optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    milkQuantityPerDay: z.number().nonnegative().optional(),
    pricePerUnit: z.number().nonnegative().optional(),
    startDate: z.string().min(1).optional(),
    status: z.enum(["active", "inactive"]).optional(),
  })
  .strict();

import type { NextRequest } from "next/server";

export async function GET(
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

  const customer = await CustomerModel.findOne({ _id: id, isDeleted: false });
  if (!customer) return jsonError("Customer not found", 404);

  return NextResponse.json({ customer });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON", 400);
  }

  const parsed = UpdateCustomerSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid customer update payload", 400, parsed.error.flatten());
  }

  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const update: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.startDate) update.startDate = new Date(parsed.data.startDate);

  const customer = await CustomerModel.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: update },
    { new: true },
  );

  if (!customer) return jsonError("Customer not found", 404);

  return NextResponse.json({ customer });
}

export async function DELETE(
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

  const customer = await CustomerModel.findOneAndUpdate(
    { _id: id, isDeleted: false },
    { $set: { isDeleted: true, status: "inactive" } },
    { new: true },
  );

  if (!customer) return jsonError("Customer not found", 404);

  return NextResponse.json({ ok: true });
}
