import Allocation from "../models/Allocation.js";
import Batch from "../models/Batch.js";

// -----------------Create Allocation--------------------------
export const allocationController = async (req, res) => {
  try {
    const { batchId, branchId, quantity } = req.body;

    if (!batchId || !branchId || !quantity) {
      return res.status(404).json({
        success: false,
        message: "All field Requied!",
      });
    }

    const batch = await Batch.findById(batchId);
    console.log(batch);

    if (!batch) {
      return res.status(403).json({
        success: false,
        message: "Batch Id Invalid",
      });
    }
    if (batch.remainingAnimals < quantity) {
      return res.status(400).json({
        success: false,
        message: "itne bakre stock me nahi hai!",
      });
    }

    batch.remainingAnimals -= quantity;
    await batch.save();

    const allocation = await Allocation.create({
      batchId,
      branchId,
      quantity,
      status: "Pending",
    });
    res.status(200).json({
      success: true,
      message: "Create Allocation Successfully!",
      data: allocation,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// -----------------delete Allocation--------------------------
export const deleteAllocation = async (req, res) => {
  try {
    const { id } = req.params;


    const allocation = await Allocation.findById(id);
    console.log(allocation);

    if (!allocation) {
      return res.status(404).json({ success: false, message: "Allocation not found" });
    }


    if (allocation.status === "Received") {
      return res.status(400).json({
        success: false,
        message: "Cannot delete! Manager has already received these animals.",
      });
    }



    await Batch.findByIdAndUpdate(allocation.batchId, {
      $inc: { remainingAnimals: allocation.quantity }
    });


    await Allocation.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Allocation cancelled and stock returned to Batch successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllAllocations = async (req, res) => {
  try {
    const query = {};
    if (req.user.role !== "admin") {
      query.branchId = req.user.branchId;
    }

    const allocations = await Allocation.find(query)
      .populate('batchId', 'BatchNum')
      .populate('branchId', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: allocations,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
