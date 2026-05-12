import Allocation from "../models/Allocation.js";
import Branch from "../models/Branch.js";
import User from "../models/User.js";
import Inventory from "../models/inventoryModel.js";
import { Processing } from "../models/processingModel.js";
import Slaughter from "../models/slaughterModel.js";

// -----------------Create Branch--------------------------
export const createBranchController = async (req, res) => {
  try {
    const { name, location, capacity } = req.body;

    if (!name || !location) {
      return res.status(400).json({
        success: false,
        message: "Branch name aur location dena zaroori hai!",
      });
    }

    const existingBranch = await Branch.findOne({ name });
    if (existingBranch) {
      return res.status(400).json({
        success: false,
        message: "Is naam ki branch pehle se majood hai!",
      });
    }

    const newBranch = await Branch.create({
      name,
      location,
      capacity: capacity || 500,
    });

    res.status(201).json({
      success: true,
      message: "Branch successfully create ho gayi!",
      data: newBranch,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// -----------------Get Branch--------------------------
export const getBranchController = async (req, res) => {
  try {
    const branches = await Branch.find().lean();
    const managers = await User.find({ role: "manager" }).select("username branchId").lean();

    const branchesWithManagers = branches.map((branch) => {
      const branchManager = managers.find(
        (m) => m.branchId?.toString() === branch._id.toString()
      );
      return {
        ...branch,
        manager: branchManager ? branchManager.username : "Unassigned",
      };
    });

    res.status(200).json({
      success: true,
      branches: branchesWithManagers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// -----------------Update Branch--------------------------
export const updateBranchController = async (req, res) => {
  try {
    const { id } = req.params; 
    const { name, location, capacity } = req.body; 

    
    const branch = await Branch.findById(id);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Branch nahi mili!",
      });
    }

    
    const updatedBranch = await Branch.findByIdAndUpdate(
      id,
      {
        $set: {
          name: name || branch.name,
          location: location || branch.location,
          capacity: capacity || branch.capacity,
        },
      },
      { new: true } 
    );

    res.status(200).json({
      success: true,
      message: "Branch details update ho gayi hain",
      data: updatedBranch,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Branch update karne mein error aya",
      error: error.message,
    });
  }
};

// -----------------Delete Branch--------------------------
export const deleteBranchController = async (req, res) => {
  try {
    const { id } = req.params;

    const hasAllocations = await Allocation.findOne({ branchId: id });
    if (hasAllocations) {
      return res.status(400).json({
        success: false,
        message: "Pehle is branch ki allocations delete karein, phir branch delete hogi."
      });
    }

    await Branch.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Branch deleted successfully"
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// -----------------Get Branch Capacity--------------------------
export const getBranchCapacityController = async (req, res) => {
  try {
    const branches = await Branch.find({}, 'name capacity');
    const allocations = await Allocation.aggregate([
      {
        $group: {
          _id: "$branchId",
          totalAllocated: { $sum: "$quantity" }
        }
      }
    ]);

    const capacityData = branches.map(branch => {
      const allocation = allocations.find(a => a._id.toString() === branch._id.toString());
      return {
        _id: branch._id,
        name: branch.name,
        capacity: branch.capacity || 500,
        allocated: allocation ? allocation.totalAllocated : 0
      };
    });

    res.status(200).json({
      success: true,
      data: capacityData
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getBranchDetailController = async (req, res) => {
  try {
    const { id } = req.params;

    const branch = await Branch.findById(id);
    if (!branch) {
      return res.status(404).json({
        success: false,
        message: "Branch not found",
      });
    }

    const [manager, staff, inventory, slaughterRecords, processingRecords] = await Promise.all([
      User.findOne({ branchId: id, role: "manager" }).select("-password"),
      User.find({ branchId: id, role: "staff" }).select("-password"),
      Inventory.findOne({ branchId: id }),
      Slaughter.find({ branchId: id })
        .populate("batchId", "BatchNum Category")
        .populate("staffId", "username")
        .sort({ createdAt: -1 }),
          Processing.find({ branchId: id })
        .populate("slaughterId")
        .sort({ createdAt: -1 }),
    ]);

    const totalAnimalsReceived = (inventory?.cowReceived || 0) + (inventory?.goatReceived || 0);
    const totalSlaughtered = (inventory?.cowSlaughtered || 0) + (inventory?.goatSlaughtered || 0);

    return res.status(200).json({
      success: true,
      data: {
        branch,
        manager,
        staff,
        totalAnimalsReceived,
        totalSlaughtered,
        remainingStock: Math.max(0, totalAnimalsReceived - totalSlaughtered),
        meatStock: inventory?.meatStock || 0,
        skinStock: inventory?.skinStock || 0,
        payeStock: inventory?.payeStock || 0,
        slaughterRecords, // Renamed from processingRecords for clarity, but frontend might expect processingRecords
        processingRecords: slaughterRecords, // Keep alias for frontend compatibility
        allProcessingRecords: processingRecords,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};



