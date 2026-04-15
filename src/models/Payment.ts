import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const PaymentSchema = new Schema(
  {
    invoiceId: {
      type: Schema.Types.ObjectId,
      ref: "Invoice",
      required: true,
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    paidAt: { type: Date, required: true, default: Date.now },
    method: { type: String, trim: true },
    note: { type: String, trim: true },
  },
  { timestamps: true },
);

export type Payment = InferSchemaType<typeof PaymentSchema>;

export const PaymentModel: Model<Payment> =
  (mongoose.models.Payment as Model<Payment>) ||
  mongoose.model<Payment>("Payment", PaymentSchema);
