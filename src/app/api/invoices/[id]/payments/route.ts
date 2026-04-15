import { NextResponse } from "next/server";
import { z } from "zod";

import { connectToDb } from "@/lib/db";
import { jsonError, roundMoney } from "@/lib/http";
import { InvoiceModel } from "@/models/Invoice";
import { PaymentModel } from "@/models/Payment";

export const dynamic = "force-dynamic";

const CreatePaymentSchema = z.object({
  amount: z.number().positive(),
  method: z.string().optional().default(""),
  note: z.string().optional().default(""),
  paidAt: z.string().optional(),
});

function computeInvoiceStatus(totalAmount: number, amountPaid: number) {
  if (amountPaid >= totalAmount && totalAmount > 0) return "paid" as const;
  if (amountPaid > 0) return "partial" as const;
  return "unpaid" as const;
}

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

  const invoice = await InvoiceModel.findById(id);
  if (!invoice) return jsonError("Invoice not found", 404);

  const payments = await PaymentModel.find({ invoiceId: invoice._id }).sort({
    paidAt: -1,
  });

  return NextResponse.json({ payments });
}

export async function POST(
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

  const parsed = CreatePaymentSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("Invalid payment payload", 400, parsed.error.flatten());
  }

  try {
    await connectToDb();
  } catch {
    return jsonError(
      "Database connection failed. Start MongoDB and check MONGODB_URI in .env.local.",
      503,
    );
  }

  const invoice = await InvoiceModel.findById(id);
  if (!invoice) return jsonError("Invoice not found", 404);

  const payment = await PaymentModel.create({
    invoiceId: invoice._id,
    amount: roundMoney(parsed.data.amount),
    method: parsed.data.method,
    note: parsed.data.note,
    paidAt: parsed.data.paidAt ? new Date(parsed.data.paidAt) : new Date(),
  });

  const newAmountPaid = roundMoney((invoice.amountPaid || 0) + payment.amount);
  invoice.amountPaid = newAmountPaid;
  invoice.status = computeInvoiceStatus(invoice.totalAmount, newAmountPaid);
  await invoice.save();

  return NextResponse.json({ payment, invoice });
}
