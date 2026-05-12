import mongoose from "mongoose";
import Allocation from "../models/Allocation.js";
import Slaughter from "../models/slaughterModel.js";
import Inventory from "../models/inventoryModel.js";
import { Processing } from "../models/processingModel.js";


// Create slaughter record
export const createSlaughter = async (req, res) => {
  try {
    const { count, meatWeight, skinsCount, payeCount, animalType } = req.body;
    const branchId = req.user.branchId;
    const staffId = req.user._id;

    if (!branchId) return res.status(400).send({ success: false, message: "Branch ID required" });
    if (!animalType || !['cow', 'goat'].includes(animalType.toLowerCase())) {
        return res.status(400).send({ success: false, message: "Valid animalType ('cow' or 'goat') is required" });
    }
    
    const category = animalType.toLowerCase();
    const requestedCount = Number(count);
    if (isNaN(requestedCount) || requestedCount <= 0) {
      return res.status(400).send({ success: false, message: "Valid animal count is required" });
    }

    // 1. Get all received allocations for this branch, populated with batch
    const allAllocations = await Allocation.find({ branchId, status: "Received" })
      .populate('batchId')
      .sort({ createdAt: 1 });

    // Filter allocations by requested animalType
    const allocations = allAllocations.filter(a => a.batchId && a.batchId.Category && a.batchId.Category.toLowerCase() === category);

    if (!allocations || allocations.length === 0) {
      return res.status(400).send({ success: false, message: `No received stock available for ${category} in this branch.` });
    }

    // 2. Calculate true availability for each batch
    const batchesWithAvailability = await Promise.all(allocations.map(async (all) => {
      const slaughtered = await Slaughter.aggregate([
        { 
          $match: { 
            branchId: new mongoose.Types.ObjectId(branchId.toString()), 
            batchId: new mongoose.Types.ObjectId(all.batchId._id.toString()) 
          } 
        },
        { $group: { _id: null, total: { $sum: "$count" } } }
      ]);
      const alreadySlaughtered = slaughtered[0]?.total || 0;
      return {
        batchId: all.batchId._id,
        available: Math.max(0, (all.receivedAnimals || 0) - alreadySlaughtered)
      };
    }));

    const availableBatches = batchesWithAvailability.filter(b => b.available > 0);
    const totalSystemAvailable = availableBatches.reduce((sum, b) => sum + b.available, 0);

    if (totalSystemAvailable < requestedCount) {
      return res.status(400).send({
        success: false,
        message: `Insufficient stock. Total ${category} available: ${totalSystemAvailable}.`,
      });
    }

    // 3. Process FIFO Deduction
    const createdRecords = [];
    let remaining = requestedCount;

    for (const b of availableBatches) {
      if (remaining <= 0) break;
      const take = Math.min(b.available, remaining);
      const ratio = take / requestedCount;

      const record = await Slaughter.create({
        branchId,
        batchId: b.batchId,
        staffId,
        date: new Date(),
        count: take,
        meatWeight: Number((Number(meatWeight || 0) * ratio).toFixed(2)),
        skinsCount: Math.round(Number(skinsCount || 0) * ratio),
        payeCount: Math.round(Number(payeCount || 0) * ratio)
      });

      // Create processing record for each slaughter
      await Processing.create({
        branchId,
        slaughterId: record._id,
        meatWeight: record.meatWeight,
        skins: record.skinsCount,
        paye: record.payeCount
      });

      createdRecords.push(record);
      remaining -= take;
    }

    // 4. Atomic Inventory Update
    const updateQuery = {
      $inc: {
        meatStock: Number(meatWeight || 0),
        skinStock: Number(skinsCount || 0),
        payeStock: Number(payeCount || 0)
      }
    };
    
    if (category === 'cow') {
        updateQuery.$inc.cowSlaughtered = requestedCount;
    } else {
        updateQuery.$inc.goatSlaughtered = requestedCount;
    }

    await Inventory.findOneAndUpdate(
      { branchId },
      updateQuery,
      { upsert: true, new: true }
    );

    return res.status(201).send({
      success: true,
      message: `Successfully slaughtered ${requestedCount} ${category}s. Inventory updated.`,
      data: createdRecords
    });

  } catch (error) {
    console.error("Slaughter Error:", error);
    return res.status(500).send({
      success: false,
      message: "Error creating slaughter record",
      error: error.message,
    });
  }
};





// Update slaughter record
export const updateSlaughterRecord = async (req, res) => {
  try {
    const { count, meatWeight, skinsCount, payeCount } = req.body;
    const branchId = req.user.branchId;

    const slaughterRecord = await Slaughter.findById(id);

    if (!slaughterRecord) {
      return res.status(404).send({
        success: false,
        message: "Slaughter record not found",
      });
    }

    if (req.user.role !== 'admin' && slaughterRecord.branchId.toString() !== branchId?.toString()) {
      return res.status(403).send({
        success: false,
        message: "Unauthorized",
      });
    }

    const hasProcessing = await Processing.exists({ slaughterId: slaughterRecord._id });
    if (hasProcessing) {
      return res.status(400).send({
        success: false,
        message: "Cannot update slaughter after processing is recorded for it",
      });
    }


    if (count !== undefined && count <= 0) {
      return res.status(400).send({
        success: false,
        message: "Valid count is required",
      });
    }

    const targetBranchId = slaughterRecord.branchId;
    
    // Check capacity only if count is increasing
    if (count !== undefined && count > slaughterRecord.count) {
        const allocations = await Allocation.aggregate([
          {
            $match: {
              branchId: new mongoose.Types.ObjectId(targetBranchId),
              batchId: new mongoose.Types.ObjectId(slaughterRecord.batchId),
              status: "Received",
            },
          },
          {
            $group: {
              _id: null,
              totalReceived: { $sum: { $ifNull: ["$receivedAnimals", "$quantity"] } },
            },
          },
        ]);

        const totalReceived = allocations[0]?.totalReceived || 0;

        const totalSlaughter = await Slaughter.aggregate([
          {
            $match: {
              branchId: new mongoose.Types.ObjectId(targetBranchId),
              batchId: new mongoose.Types.ObjectId(slaughterRecord.batchId),
            },
          },
          {
            $group: {
              _id: null,
              total: { $sum: "$count" },
            },
          },
        ]);

        const currentTotal = totalSlaughter[0]?.total || 0;
        const adjustedTotal = currentTotal - slaughterRecord.count + count;

        if (adjustedTotal > totalReceived) {
          return res.status(400).send({
            success: false,
            message: "Slaughter exceeds available animals for this batch",
          });
        }
    }

    let inventory = await Inventory.findOne({ branchId: targetBranchId });

    if (inventory) {
      if (count !== undefined) {
          inventory.totalSlaughtered = inventory.totalSlaughtered - slaughterRecord.count + count;
      }
      if (meatWeight !== undefined) {
          inventory.meatStock = inventory.meatStock - slaughterRecord.meatWeight + meatWeight;
      }
      if (skinsCount !== undefined) {
          inventory.skinStock = inventory.skinStock - slaughterRecord.skinsCount + skinsCount;
      }
      if (payeCount !== undefined) {
          inventory.payeStock = inventory.payeStock - slaughterRecord.payeCount + payeCount;
      }

      if (inventory.totalSlaughtered < 0) inventory.totalSlaughtered = 0;
      if (inventory.meatStock < 0) inventory.meatStock = 0;
      if (inventory.skinStock < 0) inventory.skinStock = 0;
      if (inventory.payeStock < 0) inventory.payeStock = 0;
      
      await inventory.save();
    }

    if (count !== undefined) slaughterRecord.count = count;
    if (meatWeight !== undefined) slaughterRecord.meatWeight = meatWeight;
    if (skinsCount !== undefined) slaughterRecord.skinsCount = skinsCount;
    if (payeCount !== undefined) slaughterRecord.payeCount = payeCount;
    
    await slaughterRecord.save();

    res.status(200).send({
      success: true,
      message: "Slaughter record updated successfully",
      data: slaughterRecord,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Error updating slaughter record",
      error: error.message,
    });
  }
};

//  Get single slaughter record
export const getSingleSlaughter = async (req, res) => {
    try {
        const {id} = req.params
        console.log("Params ID ===>", id);
        
        const branchId = req.user.branchId;
        console.log(branchId);
        
        const slaughter = await Slaughter.findById(id);
        
        
        if(!slaughter){
            return res.status(404).send({
                success :false,
                message : "slaughter record not found"
            })
        }

        if (req.user.role !== 'admin' && slaughter.branchId.toString() !== branchId?.toString()) {
            return res.status(403).send({
                success :false,
                message: "access deneid! you are not authorized to view this slaughter record"
            })
        }

        res.status(200).send({
            success : true,
            message : "slaughter record fetched successfully",
            data: slaughter
        })

        
    } catch (error) {
        return res.status(500).send({
            success : false,
            message : "Error fetching slaghter record",
            error : error.message
        })
        
    }
}

// Get all slaughter records for a branch
export const getAllSlaughters = async (req, res) => {
    try {
        const branchId = req.user.branchId;
        const requestedBranchId = req.query.branchId;
        const isAdmin = req.user.role === 'admin';

        if (!isAdmin && !branchId) {
            return res.status(400).send({
                success: false,
                message: "Branch ID not associated with user",
            });
        }

        let query = {};
        if (isAdmin && requestedBranchId) {
            query = { branchId: requestedBranchId };
        } else if (!isAdmin) {
            query = { branchId };
        }
        const slaughters = await Slaughter.find(query)
            .populate('batchId', 'BatchNum Category')
            .populate('staffId', 'username')
            .populate('branchId', 'name')
            .sort({ createdAt: -1 });


        console.log(slaughters);
        res.status(200).send({
            success : true,
            message : "slaughter records fetched sucessfully",
            data: slaughters
        })
        
    } catch (error) {
        return res.status(500).send({
            success : false,
            message : "errorfetching slaughter data",
            error : error.message
        })
        
    }
}



// Delete slaughter record
export const deleteSlaughterRecord = async (req, res) => {
    try {
        const {id} = req.params;
        const branchId = req.user.branchId; 
        const slaughterRecord = await Slaughter.findById(id);

        if(!slaughterRecord){
            return res.status(404).send({
                success : false,
                message : "slaughter record not found"
            })
        }

        if (req.user.role !== 'admin' && slaughterRecord.branchId.toString() !== branchId?.toString()) {
            return res.status(403).send({
                success : false,
                message : "access denied! you are not authorized to delete this slaughter record"
            })
        }

        let inventory = await Inventory.findOne({ branchId: slaughterRecord.branchId });
        if (inventory) {
            inventory.totalSlaughtered = Math.max(0, (inventory.totalSlaughtered || 0) - slaughterRecord.count);
            inventory.meatStock = Math.max(0, (inventory.meatStock || 0) - (slaughterRecord.meatWeight || 0));
            inventory.skinStock = Math.max(0, (inventory.skinStock || 0) - (slaughterRecord.skinsCount || 0));
            inventory.payeStock = Math.max(0, (inventory.payeStock || 0) - (slaughterRecord.payeCount || 0));
            await inventory.save();
        }

        await slaughterRecord.deleteOne();

        res.status(200).send({
            success : true,
            message : "slaughter record deleted successfully"
        })

    } catch (error) {
        return res.status(500).send({
            success : false,
            message : "error deleting slaughter record",
            error : error.message
        })
    }
}
