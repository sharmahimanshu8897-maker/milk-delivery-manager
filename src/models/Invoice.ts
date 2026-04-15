import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const InvoiceSchema = new Schema(
  {
    billingPeriodId: {
      type: Schema.Types.ObjectId,
      ref: "BillingPeriod",
      required: true,
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },

    totalAmount: { type: Number, required: true, min: 0 },
    amountPaid: { type: Number, required: true, min: 0, default: 0 },

    status: {
      type: String,
      enum: ["unpaid", "partial", "paid"],
      required: true,
      default: "unpaid",
      index: true,
    },
  },
  { timestamps: true },
);

InvoiceSchema.index({ billingPeriodId: 1, customerId: 1 }, { unique: true });

export type Invoice = InferSchemaType<typeof InvoiceSchema>;

export const InvoiceModel: Model<Invoice> =
  (mongoose.models.Invoice as Model<Invoice>) ||
  mongoose.model<Invoice>("Invoice", InvoiceSchema);
