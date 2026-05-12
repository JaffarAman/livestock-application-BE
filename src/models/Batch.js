import mongoose from "mongoose";

const BatchSchema = new mongoose.Schema(
  {
    BatchNum: {
      type: String,
      required: true,
      trim: true,
    },
    TotalAnimals: {
      type: Number,
      required: true,
      min: [0, "Animals cannot be negative"],
    },
    remainingAnimals: {
      type: Number,
      required: true,
    },
    Category: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      enum: ["cow", "goat"],
    },
    ArrivalDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true },
);

BatchSchema.index({ BatchNum: 1 });
BatchSchema.index({ Category: 1 });
BatchSchema.index({ createdAt: -1 });

const Batch = mongoose.model("Batch", BatchSchema);

export default Batch;
