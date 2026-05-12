import mongoose from "mongoose";

const slaughterSchema = new mongoose.Schema(
  {
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      required: true,
    },
    batchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Batch",
    },
    staffId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    date: {
      type: Date,
      required: true,
    },
    count: {
      type: Number,
      min: [0, "Count cannot be negative"],
      required: true,
    },
    meatWeight: {
      type: Number,
      default: 0,
    },
    skinsCount: {
      type: Number,
      default: 0,
    },
    payeCount: {
      type: Number,
      default: 0,
    },

  },
  {
    timestamps: true,
  },
);

slaughterSchema.index({ branchId: 1 });
slaughterSchema.index({ batchId: 1 });
slaughterSchema.index({ date: -1 });
slaughterSchema.index({ createdAt: -1 });

const Slaughter = mongoose.model("Slaughter", slaughterSchema);

export default Slaughter;
