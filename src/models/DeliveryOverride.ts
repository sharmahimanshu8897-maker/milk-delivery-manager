import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const DeliveryOverrideSchema = new Schema(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
      index: true,
    },
    // YYYY-MM-DD (lexicographically sortable)
    date: { type: String, required: true, index: true },
    quantity: { type: Number, required: true, min: 0 },
    note: { type: String, trim: true },
  },
  { timestamps: true },
);

DeliveryOverrideSchema.index({ customerId: 1, date: 1 }, { unique: true });

export type DeliveryOverride = InferSchemaType<typeof DeliveryOverrideSchema>;

export const DeliveryOverrideModel: Model<DeliveryOverride> =
  (mongoose.models.DeliveryOverride as Model<DeliveryOverride>) ||
  mongoose.model<DeliveryOverride>("DeliveryOverride", DeliveryOverrideSchema);
