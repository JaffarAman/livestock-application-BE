import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema({
    branchId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Branch",
        required: true,
        unique: true
    },

    // Animals tracking (Cow)
    cowReceived: {
        type: Number,
        default: 0
    },
    cowSlaughtered: {
        type: Number,
        default: 0
    },

    // Animals tracking (Goat)
    goatReceived: {
        type: Number,
        default: 0
    },
    goatSlaughtered: {
        type: Number,
        default: 0
    },

    // Stock tracking
    meatStock: {
        type: Number,
        default: 0
    },
    skinStock: {
        type: Number,
        default: 0
    },
    payeStock: {
        type: Number,
        default: 0
    }

}, { timestamps: true });


inventorySchema.index({ branchId: 1 });

const Inventory = mongoose.model("Inventory", inventorySchema);

export default Inventory;