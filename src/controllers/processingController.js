import { Processing } from "../models/processingModel.js";
import Inventory from "../models/inventoryModel.js";
import Slaughter from "../models/slaughterModel.js";

export const createProcessing = async (req, res) => {
    try {
        const branchId = req.user.branchId;
        
        if (!branchId) {
            return res.status(400).send({
                success: false,
                message: "Branch is required for processing",
            });
        }

        const {slaughterId} = req.params;
        const { meatWeight, skins , paye} = req.body;

        if(!slaughterId){
            return res.status(400).send({
                success : false,
                message : "slaughterId is required"
            })
        }

        if(meatWeight === undefined || skins === undefined || paye === undefined){
            return res.status(400).send({
                success : false,
                message : "meat weight, skins and paye are required"
            })
        }

        if(meatWeight <= 0 || skins <= 0 || paye <= 0){
            return res.status(400).send({
                success : false,
                message : "meat weight must be greater than 0 and skins and paye cannot be negative"
            })
        }

        const checkSlaughter = await Slaughter.findById(slaughterId);
        if(!checkSlaughter){
            return res.status(404).send({
                success : false,
                message : "slaughter record not found"
            })
        }

        if (checkSlaughter.branchId.toString() !== branchId.toString()) {
            return res.status(403).send({
                success: false,
                message: "Unauthorized",
            });
        }

        const existingProcessing = await Processing.findOne({ slaughterId });
        if (existingProcessing) {
            return res.status(400).send({
                success: false,
                message: "Processing already recorded for this slaughter",
            });
        }

        const exitistingAnimals = checkSlaughter.count;

        const matchSkins = skins === exitistingAnimals;
        
        if(!matchSkins){
            return res.status(400).send({
                success : false,
                message : `number of skins must match the number of animals slaughtered which is ${exitistingAnimals}`
            })
        }
           
        const matchPaye = paye === exitistingAnimals * 4;    
        if(!matchPaye){
            return res.status(400).send({
                success : false,
                message : `paye must be equal to animals × 4 which is ${exitistingAnimals * 4}`
            })
        }

        const processing = await Processing.create({
            branchId: branchId,
            slaughterId,
            meatWeight,
            skins,
            paye
        });

        let inventory = await Inventory.findOne({branchId});
        if(!inventory){
            inventory = await Inventory.create({
                branchId,
                meatStock: meatWeight, 
                skinStock: skins,
                payeStock: paye
            });
        } else {
            inventory.meatStock += meatWeight;
            inventory.skinStock += skins;
            inventory.payeStock += paye;
        }
        await inventory.save();


        res.status(201).send({
            success : true,
            message : "processing record created successfully"
        })
        
    } catch (error) {
        return res.status(500).send({
            success : false,
            message : "Error creating processing record",
            error:  error.message
        })
        
    }
}

// Get single processing record
export const getSingleProcess = async (req, res) => {
    try {
        const {id} = req.params;
        console.log("Params ID ===>", id);
        const branchId = req.user.branchId;
        console.log("BranchId ===>", branchId);
        const processingRecord = await Processing.findById(id)
        .populate({
            path: "slaughterId",
            populate: [
              { path: "batchId", select: "BatchNum Category" },
              { path: "staffId", select: "username" },
            ],
        })
        console.log("Processing Record ===>", processingRecord);
        

        if(!processingRecord){
            return res.status(404).send({
                success: false,
                message : "processing record not found",

            })

        }
        if (req.user.role !== 'admin' && processingRecord.branchId.toString() !== branchId?.toString()) {
            return res.status(403).send({
                success : false,
                message :" access denied! you are not authorized to view this processing record"
            })
        }


         res.status(200).send({
            success: true,
            message : "process record fetched succesfully",
            data : processingRecord
         })
        
    } catch (error) {
        return res.status(500).send({
            success : false,
            message : "error fetching processing reord",
            error : error.message
        })
        
    }
}


// Get all processing records for a branch
export const getAllprocessRecords = async (req, res) => {
    try {
        const branchId = req.user.branchId;
        const query = req.user.role === 'admin' ? {} : { branchId };
        const processingRecords = await Processing.find(query)
          .populate({
            path: "slaughterId",
            populate: [
              { path: "batchId", select: "BatchNum Category" },
              { path: "staffId", select: "username" },
            ],
          })
          .sort({createdAt: -1})

        
        if(processingRecords.length === 0){
            return res.status(200).send({
                success : true,
                message : "no processing records found for this branch",
                data : []
             })
        }

        res.status(200).send({
            success : true,
            message : "processing records fetched successfullly",
            data : processingRecords
        })
    } catch (error) {
        return res.status(500).send({
            success : false,
            message :"Error fetching processing reccords",
            error: error.message
        })
        
    }
}


// Update processing record
export const updateProcessingRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const { meatWeight, skins, paye } = req.body;
    const branchId = req.user.branchId;

    const record = await Processing.findById(id);

    if (!record) {
      return res.status(404).send({ success: false, message: "Processing not found" });
    }

    if (req.user.role !== 'admin' && record.branchId.toString() !== branchId?.toString()) {
      return res.status(403).send({ success: false, message: "Unauthorized" });
    }


    const slaughter = await Slaughter.findById(record.slaughterId);

    if (!slaughter) {
      return res.status(404).send({
        success: false,
        message: "Slaughter record not found",
      });
    }

    const animals = slaughter.count;

    if (skins !== animals) {
      return res.status(400).send({
        success: false,
        message: `skins must be ${animals}`,
      });
    }

    if (paye !== animals * 4) {
      return res.status(400).send({
        success: false,
        message: `paye must be ${animals * 4}`,
      });
    }

    if (meatWeight <= 0 || skins <= 0 || paye <= 0){
            return res.status(400).send({
                success : false,
                message : "meat weight, skins and paye must be greater than 0"
             })
        }
        

    const oldMeat = record.meatWeight;
    const oldSkin = record.skins;
    const oldPaye = record.paye;


    record.meatWeight = meatWeight;
    record.skins = skins;
    record.paye = paye;

    await record.save();


    let inventory = await Inventory.findOne({ branchId: record.branchId });

    if (inventory) {
      inventory.meatStock = inventory.meatStock - oldMeat + meatWeight;
      inventory.skinStock = inventory.skinStock - oldSkin + skins;
      inventory.payeStock = inventory.payeStock - oldPaye + paye;

      inventory.meatStock = Math.max(0, inventory.meatStock);
      inventory.skinStock = Math.max(0, inventory.skinStock);
      inventory.payeStock = Math.max(0, inventory.payeStock);

      await inventory.save();
    }

    res.status(200).send({
      success: true,
      message: "Processing updated successfully",
      data: record,
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Error updating processing",
      error: error.message,
    });
  }
};

// Delete processing record
export const deleteProcessingRecord = async (req, res) => {
  try {
    const { id } = req.params;
    const branchId = req.user.branchId;

    const record = await Processing.findById(id);

    if (!record) {
      return res.status(404).send({ success: false, message: "Processing not found" });
    }

    if (req.user.role !== 'admin' && record.branchId.toString() !== branchId?.toString()) {
      return res.status(403).send({ success: false, message: "Unauthorized" });
    }


    let inventory = await Inventory.findOne({ branchId: record.branchId });

    if (inventory) {
      inventory.meatStock -= record.meatWeight;
      inventory.skinStock -= record.skins;
      inventory.payeStock -= record.paye;

      inventory.meatStock = Math.max(0, inventory.meatStock);
      inventory.skinStock = Math.max(0, inventory.skinStock);
      inventory.payeStock = Math.max(0, inventory.payeStock);

      await inventory.save();
    }

    await record.deleteOne();

    res.status(200).send({
      success: true,
      message: "Processing deleted successfully",
    });
  } catch (error) {
    res.status(500).send({
      success: false,
      message: "Error deleting processing",
      error: error.message,
    });
  }
};


// Date range filter for processing records
export const filterProcessingByDate = async (req, res) => {
    try {
        const branchId = req.user.branchId;
        const { startDate, endDate } = req.query;
        const query = {
            createdAt: { $gte: new Date(startDate), $lte: new Date(endDate) }
        };

        if (req.user.role !== "admin") {
            query.branchId = branchId;
        } else if (req.query.branchId) {
            query.branchId = req.query.branchId;
        }

        const records = await Processing.find(query).populate("slaughterId").sort({createdAt: -1});
        res.status(200).send({
            success : true,
            message : "Processing records fetched successfully",
            data : records
        });
    } catch (error) {
        return res.status(500).send({
            success : false,    
            message : "Error fetching processing records",
            error : error.message
        })
    }
}
