import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const BillingPeriodSchema = new Schema(
  {
    startYmd: { type: String, required: true },
    endYmd: { type: String, required: true },

    isClosed: { type: Boolean, default: false, index: true },
    closedAt: { type: Date },
  },
  { timestamps: true },
);

BillingPeriodSchema.index({ startYmd: 1 }, { unique: true });

export type BillingPeriod = InferSchemaType<typeof BillingPeriodSchema>;

export const BillingPeriodModel: Model<BillingPeriod> =
  (mongoose.models.BillingPeriod as Model<BillingPeriod>) ||
  mongoose.model<BillingPeriod>("BillingPeriod", BillingPeriodSchema);
