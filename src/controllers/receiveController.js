import Allocation from "../models/Allocation.js";
import Inventory from "../models/inventoryModel.js";

// reciveController.js
export const receivedAnimals = async (req, res) => {
  try {
    const { allocationId } = req.params;
    const { receivedAnimals, status } = req.body;
    const allocation = await Allocation.findById(allocationId);
    
    if (!allocation) {
      return res.status(404).send({
        success: false,
        message: "Allocation not found",
      });
    }

    if (allocation.status === "Received") {
      return res.status(400).send({
        success: false,
        message: "Animals already received for this allocation",
      });
    }

    const branchId = allocation.branchId;
    const userBranchId = req.user.branchId?._id || req.user.branchId;
    if (userBranchId?.toString() !== branchId.toString()) {
      return res.status(403).send({
        success: false,
        message: "You can only receive stock for your own branch",
      });
    }

    const count = Number(receivedAnimals) || allocation.quantity;

    if (!count || count <= 0) {
      return res.status(400).send({
        success: false,
        message: "Received animals must be greater than 0",
      });
    }

    if (count > allocation.quantity) {
      return res.status(400).send({
        success: false,
        message: `Received animals cannot exceed allocated quantity (${allocation.quantity})`,
      });
    }

    // Populate batch to check category
    await allocation.populate('batchId');
    if (!allocation.batchId) {
        return res.status(400).send({ success: false, message: "Invalid batch association" });
    }
    const category = allocation.batchId.Category?.toLowerCase();

    allocation.receivedAnimals = count;
    allocation.status = status || "Received";
    await allocation.save();

    // Update branch inventory
    let inventory = await Inventory.findOne({ branchId });
    if (!inventory) {
      inventory = new Inventory({
        branchId,
        cowReceived: 0,
        goatReceived: 0,
        cowSlaughtered: 0,
        goatSlaughtered: 0,
        meatStock: 0,
        skinStock: 0,
        payeStock: 0
      });
    }
    
    if (category === "cow") {
        inventory.cowReceived += count;
    } else {
        inventory.goatReceived += count;
    }
    
    await inventory.save();

    res.status(200).send({
      success: true,
      message: "Animals received successfully and inventory updated",
      data: allocation,
    });
  } catch (error) {
    return res.status(500).send({
      success: false,
      message: "Error receiving Animals",
      error: error.message,
    });
  }
};

