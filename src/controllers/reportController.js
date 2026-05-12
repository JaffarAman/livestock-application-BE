import Allocation from "../models/Allocation.js";
import Batch from "../models/Batch.js";
import Inventory from "../models/inventoryModel.js";
import { Processing } from "../models/processingModel.js";
import Slaughter from "../models/slaughterModel.js";
import { sendCsv } from "../utils/csv.js";

const buildDateFilter = (field, startDate, endDate) => {
  if (!startDate || !endDate) return {};
  return {
    [field]: {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    },
  };
};

const resolveDateRange = ({ range, startDate, endDate }) => {
  if (startDate && endDate) {
    return { startDate, endDate };
  }

  const now = new Date();
  const start = new Date(now);
  const normalized = String(range || "").toLowerCase();

  if (normalized === "daily" || normalized === "today") {
    start.setHours(0, 0, 0, 0);
    return { startDate: start.toISOString(), endDate: now.toISOString() };
  }

  if (normalized === "weekly" || normalized === "thisweek") {
    const day = start.getDay();
    start.setDate(start.getDate() - day);
    start.setHours(0, 0, 0, 0);
    return { startDate: start.toISOString(), endDate: now.toISOString() };
  }

  if (normalized === "monthly" || normalized === "thismonth") {
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    return { startDate: start.toISOString(), endDate: now.toISOString() };
  }

  return { startDate: null, endDate: null };
};

const getRowsByType = async ({ type, branchId, startDate, endDate }) => {
  if (type === "allocations") {
    const filter = {
      ...(branchId ? { branchId } : {}),
      ...buildDateFilter("createdAt", startDate, endDate),
    };
    const allocations = await Allocation.find(filter)
      .populate("batchId", "BatchNum")
      .populate("branchId", "name")
      .sort({ createdAt: -1 });

    return allocations.map((a) => ({
      AllocationId: a._id.toString(),
      Batch: a.batchId?.BatchNum || "N/A",
      Branch: a.branchId?.name || "N/A",
      Quantity: a.quantity,
      ReceivedAnimals: a.receivedAnimals || 0,
      Status: a.status,
      Date: a.createdAt?.toISOString(),
    }));
  }

  if (type === "batches") {
    const filter = buildDateFilter("createdAt", startDate, endDate);
    const batches = await Batch.find(filter).sort({ createdAt: -1 });

    return batches.map((b) => ({
      BatchId: b.BatchNum,
      Category: b.Category,
      TotalAnimals: b.TotalAnimals,
      RemainingAnimals: b.remainingAnimals,
      ArrivalDate: b.ArrivalDate?.toISOString(),
      CreatedAt: b.createdAt?.toISOString(),
    }));
  }

  if (type === "inventory") {
    const filter = {
      ...(branchId ? { branchId } : {}),
      ...buildDateFilter("createdAt", startDate, endDate),
    };
    const inventories = await Inventory.find(filter)
      .populate("branchId", "name location")
      .sort({ createdAt: -1 });

    return inventories.map((i) => ({
      Branch: i.branchId?.name || "N/A",
      Location: i.branchId?.location || "N/A",
      TotalReceived: i.totalAnimalsReceived,
      TotalSlaughtered: i.totalSlaughtered,
      MeatStock: i.meatStock,
      SkinStock: i.skinStock,
      PayeStock: i.payeStock,
      RemainingStock: Math.max(0, (i.totalAnimalsReceived || 0) - (i.totalSlaughtered || 0)),
      UpdatedAt: i.updatedAt?.toISOString(),
    }));
  }

  if (type === "processing") {
    const filter = {
      ...(branchId ? { branchId } : {}),
      ...buildDateFilter("createdAt", startDate, endDate),
    };
    const slaughters = await Slaughter.find(filter)
      .populate("branchId", "name")
      .populate("batchId", "BatchNum")
      .sort({ createdAt: -1 });

    return slaughters.map((s) => ({
      Date: s.createdAt?.toISOString(),
      Branch: s.branchId?.name || "N/A",
      Batch: s.batchId?.BatchNum || "N/A",
      Animals: s.count,
      MeatWeightKg: s.meatWeight || 0,
      Skins: s.skinsCount || 0,
      Paye: s.payeCount || 0,
    }));
  }

  if (type === "slaughter") {
    const filter = {
      ...(branchId ? { branchId } : {}),
      ...buildDateFilter("date", startDate, endDate),
    };
    const slaughters = await Slaughter.find(filter)
      .populate("branchId", "name")
      .populate("batchId", "BatchNum")
      .populate("staffId", "username")
      .sort({ date: -1 });

    return slaughters.map((s) => ({
      Date: s.date?.toISOString(),
      Branch: s.branchId?.name || "N/A",
      Batch: s.batchId?.BatchNum || "N/A",
      Count: s.count,
      MeatWeightKg: s.meatWeight || 0,
      Skins: s.skinsCount || 0,
      Paye: s.payeCount || 0,
      Staff: s.staffId?.username || "N/A",
    }));
  }

  return null;
};

export const exportReport = async (req, res) => {
  try {
    const type = String(req.query.type || "").toLowerCase();
    const { branchId, range } = req.query;
    const { startDate, endDate } = resolveDateRange(req.query);
    const fileName = `${type}-report-${new Date().toISOString().split("T")[0]}`;
    const rows = await getRowsByType({ type, branchId, range, startDate, endDate });
    if (!rows) return res.status(400).json({ success: false, message: "Invalid report type" });
    return sendCsv(res, fileName, rows);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getReportData = async (req, res) => {
  try {
    const type = String(req.params.type || "").toLowerCase();
    const { branch: branchId, range } = req.query;
    const { startDate, endDate } = resolveDateRange(req.query);
    const rows = await getRowsByType({ type, branchId, range, startDate, endDate });

    if (!rows) {
      return res.status(400).json({ success: false, message: "Invalid report type" });
    }

    return res.status(200).json({
      success: true,
      data: rows,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

