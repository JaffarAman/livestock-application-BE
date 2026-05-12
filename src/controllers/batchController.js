import Batch from "../models/Batch.js";

// -----------------Create Batch--------------------------
export const createBatchController = async (req, res) => {
  try {
    const { BatchNum, TotalAnimals, Category, ArrivalDate } = req.body;

    if (!BatchNum || !TotalAnimals || !Category) {
      return res.status(400).json({
        success: false,
        message: "All field Required!",
      });
    }

    const existing = await Batch.findOne({ BatchNum });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: "Batch number already exists",
      });
    }

    const createBatch = await Batch.create({
      BatchNum,
      TotalAnimals,
      Category: Category?.toLowerCase(),
      remainingAnimals: TotalAnimals,
      ArrivalDate: ArrivalDate ? new Date(ArrivalDate) : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Create Batch Successfully!",
      data: createBatch,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// -----------------Update Batch--------------------------
export const updateBatchController = async (req, res) => {
  try {
    const { updateId } = req.params;
    const { BatchNum, TotalAnimals, Category } = req.body;

    const existingBatch = await Batch.findById(updateId);
    if (!existingBatch) {
      return res.status(404).json({
        success: false,
        message: "Batch not found",
      });
    }

    
    let updateFields = {};
    if (BatchNum !== undefined) updateFields.BatchNum = BatchNum;
    if (Category !== undefined) updateFields.Category = Category?.toLowerCase();

    if (TotalAnimals !== undefined) {
  
      const allocatedAnimals = existingBatch.TotalAnimals - existingBatch.remainingAnimals;

  
  
      if (TotalAnimals < allocatedAnimals) {
        return res.status(400).json({
          success: false,
          message: `Cannot reduce total below ${allocatedAnimals} because they are already allocated.`,
        });
      }

      
      updateFields.TotalAnimals = TotalAnimals;
      updateFields.remainingAnimals = TotalAnimals - allocatedAnimals;
    }
  

    const update = await Batch.findByIdAndUpdate(
      updateId,
      { $set: updateFields },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: "Batch and Remaining Stock Updated Successfully",
      data: update,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// -----------------Get Batch Categories--------------------------
export const getBatchCategories = async (req, res) => {
  try {
    const enumValues = Batch.schema.path("Category").enumValues;
    res.status(200).json({
      success: true,
      data: enumValues,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// -----------------Get All Batches--------------------------
export const getAllBatchesController = async (req, res) => {
  try {
    const batches = await Batch.find().sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      data: batches,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
