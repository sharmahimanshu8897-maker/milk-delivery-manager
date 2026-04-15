import mongoose, { Schema, type InferSchemaType, type Model } from "mongoose";

const CustomerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },

    milkQuantityPerDay: { type: Number, required: true, min: 0 },
    pricePerUnit: { type: Number, required: true, min: 0 },
    startDate: { type: Date, required: true },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
      index: true,
    },

    isDeleted: { type: Boolean, default: false, index: true },
  },
  { timestamps: true },
);

export type Customer = InferSchemaType<typeof CustomerSchema>;

export const CustomerModel: Model<Customer> =
  (mongoose.models.Customer as Model<Customer>) ||
  mongoose.model<Customer>("Customer", CustomerSchema);
