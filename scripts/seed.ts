import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });
dotenv.config();

import mongoose from "mongoose";
import { endOfMonth, format, startOfMonth } from "date-fns";

import { BillingPeriodModel } from "../src/models/BillingPeriod";
import { CustomerModel } from "../src/models/Customer";
import { DeliveryOverrideModel } from "../src/models/DeliveryOverride";
import { InvoiceModel } from "../src/models/Invoice";
import { PaymentModel } from "../src/models/Payment";

function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in environment`);
  return v;
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function toYmd(date: Date): string {
  return format(date, "yyyy-MM-dd");
}

function addDaysYmd(ymd: string, days: number): string {
  const d = new Date(ymd);
  d.setDate(d.getDate() + days);
  return toYmd(d);
}

function currentMonthRangeYmd(now = new Date()) {
  const start = startOfMonth(now);
  const end = endOfMonth(now);
  return { startYmd: toYmd(start), endYmd: toYmd(end) };
}

async function main() {
  await mongoose.connect(requireEnv("MONGODB_URI"));

  const existing = await CustomerModel.countDocuments({ isDeleted: false });
  if (existing > 0) {
    console.log("Customers already exist; skipping seed to avoid duplicates.");
    return;
  }

  const today = toYmd(new Date());
  const tenDaysAgo = addDaysYmd(today, -10);

  const customers = await CustomerModel.create([
    {
      name: "Rahul Sharma",
      phone: "9999999991",
      address: "Green Park, Block A",
      milkQuantityPerDay: 2,
      pricePerUnit: 60,
      startDate: new Date(tenDaysAgo),
      status: "active",
    },
    {
      name: "Sita Devi",
      phone: "9999999992",
      address: "MG Road",
      milkQuantityPerDay: 1.5,
      pricePerUnit: 62,
      startDate: new Date(tenDaysAgo),
      status: "active",
    },
    {
      name: "Aman Khan",
      phone: "9999999993",
      address: "Hill View",
      milkQuantityPerDay: 1,
      pricePerUnit: 58,
      startDate: new Date(addDaysYmd(today, -5)),
      status: "active",
    },
  ]);

  // Sample manual adjustments
  await DeliveryOverrideModel.create([
    {
      customerId: customers[0]._id,
      date: today,
      quantity: 2.5,
      note: "Extra milk today",
    },
    {
      customerId: customers[1]._id,
      date: addDaysYmd(today, -1),
      quantity: 1,
      note: "Customer requested less",
    },
  ]);

  // Sample billing data
  const { startYmd, endYmd } = currentMonthRangeYmd();
  const period =
    (await BillingPeriodModel.findOne({ startYmd })) ||
    (await BillingPeriodModel.create({ startYmd, endYmd }));

  // Create a couple of sample invoices + payments (the UI can also regenerate/update invoices).
  const inv1 = await InvoiceModel.create({
    billingPeriodId: period._id,
    customerId: customers[0]._id,
    totalAmount: 2000,
    amountPaid: 500,
    status: "partial",
  });

  await PaymentModel.create({
    invoiceId: inv1._id,
    amount: 500,
    method: "Cash",
    note: "Advance",
    paidAt: new Date(),
  });

  await InvoiceModel.create({
    billingPeriodId: period._id,
    customerId: customers[1]._id,
    totalAmount: 1500,
    amountPaid: 0,
    status: "unpaid",
  });

  console.log(
    `Seed complete. Customers: ${customers.length}. Sample pending: ₹ ${roundMoney(
      2000 - 500 + 1500,
    )}.`,
  );
}

void main();
