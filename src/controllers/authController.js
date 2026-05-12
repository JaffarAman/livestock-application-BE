import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import Branch from "../models/Branch.js";
import Inventory from "../models/inventoryModel.js";
import Allocation from "../models/Allocation.js";
import Batch from "../models/Batch.js";
import Slaughter from "../models/slaughterModel.js";
import { sendOtpMail } from "../Email/sendOtpMail.js";
import { sendCredentialsMail } from "../Email/sendCredentialsMail.js";

// ----------------------Login--------------------------
export const loginUserController = async (req, res) => {
  try {

    const { email, password, role } = req.body;
    const requestedRole = role?.toLowerCase();
    const user = await User.findOne({ email }).populate("branchId");

    if (!user)
      return res.status(404).json({
        success: false,
        message: "User not found",
      });

    if (!requestedRole || user.role.toLowerCase() !== requestedRole)
      return res.status(403).json({
        success: false,
        message: `Invalid role. You are not a ${role}.`,
      });

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is deactivated. Please contact your manager.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(403).json({
        success: false,
        message: "Wrong Password",
      });

    const payload = { id: user._id, role: user.role };

    const token = jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.cookie("token", token, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      success: true,
      message: "Login Successfully!",
      token,
      role: user.role,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
        branchId: user.branchId,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const forgetPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(404).json({
        message: "user not found",
        success: false,
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000);

    user.otp = otp;
    user.otpExpiry = expiry;
    await user.save();

    await sendOtpMail(email, otp);

    return res.status(200).json({
      success: true,
      message: "OTP sent successfully",
    });
  } catch (error) {
    res.status(404).json({
      message: error.message,
      success: false,
    });
  }
};

export const verifyOtp = async (req, res) => {
  const { otp } = req.body;
  const email = req.params.email;

  if (!otp) {
    return res.status(400).json({
      message: "OTP is required",
      success: false,
    });
  }

  try {
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
        success: false,
      });
    }
    if (!otp || !user.otpExpiry) {
      return res.status(400).json({
        message: "OTP not generated or already verified",
        success: false,
      });
    }

    if (user.otpExpiry < new Date()) {
      return res.status(400).json({
        message: "OTP has expired please request a new one",
        success: false,
      });
    }
    if (otp !== user.otp) {
      return res.status(400).json({
        message: "OTP invalid",
        success: false,
      });
    }

    ((user.otp = null), (user.otpExpiry = null));

    await user.save();

    res.status(200).json({
      message: "OTP verified successfully!",
      success: true,
    });
  } catch (error) {
    res.status(500).json({
      message: "Internal server error",
      success: false,
    });
  }
};

export const changePassword = async (req, res) => {
  const { newPassword, confirmPassword } = req.body;
  const email = req.params.email;

  if (!newPassword || !confirmPassword) {
    return res.status(400).json({
      message: "All fields are required",
      success: false,
    });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({
      message: "Password and confirm password does not match",
      success: false,
    });
  }

  try {
    let user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({
        message: "User not found",
        success: false,
      });
    }

    const hashPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashPassword;

    user.save();

    return res.status(200).json({
      message: "Password Change Successfully!",
      success: true,
    });
  } catch (error) {
    return res.status(500).json({
      message: "internal server error",
      success: false,
    });
  }
};

// ----------------------Logout--------------------------
export const logoutUserController = async (req, res) => {
  try {
    res.clearCookie("token");

    return res.status(200).json({
      success: true,
      message: "Logged out successfully!",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error during logout",
    });
  }
};
// ----------------------Create manager------------------
export const createUserController = async (req, res) => {
  try {
    const { username, email, password, role, branchId } = req.body;
    const normalizedRole = role?.toLowerCase();
    const requester = req.user;

    console.log(username, email, password, role);

    if (!username || !email || !password) {
      return res.status(404).json({
        success: false,
        message: "All fields required",
      });
    }

    if (!normalizedRole || !["admin", "manager", "staff"].includes(normalizedRole)) {
      return res.status(400).json({
        success: false,
        message: "Valid role is required",
      });
    }

    if (requester?.role === "manager") {
      if (normalizedRole !== "staff") {
        return res.status(403).json({
          success: false,
          message: "Managers can only create staff accounts",
        });
      }
      if (branchId && requester.branchId?.toString() !== branchId.toString()) {
        return res.status(403).json({
          success: false,
          message: "Managers can only assign staff to their own branch",
        });
      }
    }

    if (["manager", "staff"].includes(normalizedRole) && !branchId && requester?.role !== "manager") {
      return res.status(400).json({
        success: false,
        message: "Branch is required for manager/staff",
      });
    }

    let finalBranchId = null;
    if (requester?.role === "manager") {
      finalBranchId = requester.branchId;
    } else if (normalizedRole !== "admin") {
      finalBranchId = branchId;
    }

    const existingUser = await User.findOne({ email });
    console.log(existingUser);

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    // Send credentials email to the user
    // await sendCredentialsMail(email, password);

    const hashedPassword = await bcrypt.hash(password, 10);

    const createUser = await User.create({
      username,
      email,
      password: hashedPassword,
      role: normalizedRole,
      branchId: finalBranchId,
    });

    if (!createUser) {
      return res.status(400).json({
        success: false,
        message: "create user error",
      });
    }

    //  sendCredentialsMail(email, password);
    await sendCredentialsMail(email, password, { username });


    res.status(200).json({
      success: true,
      message: `Create ${username} ${role} Successfully`,
      data: createUser,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ----------------------Get All Data--------------------------
export const getAdminStats = async (req, res) => {
  try {
    const { range } = req.query;
    
    // Determine date filter
    let dateFilter = {};
    const now = new Date();
    
    if (range) {
      const startDate = new Date();
      if (range === 'Today') {
        startDate.setHours(0, 0, 0, 0);
      } else if (range === 'Last 7 Days') {
        startDate.setDate(now.getDate() - 7);
      } else if (range === 'Last 30 Days') {
        startDate.setDate(now.getDate() - 30);
      } else if (range === 'This Year') {
        startDate.setMonth(0, 1);
        startDate.setHours(0, 0, 0, 0);
      }
      
      if (range !== 'All Time') {
        dateFilter = { createdAt: { $gte: startDate } };
      }
    }

    // Current network snapshots (not affected by date filter)
    const batchStats = await Batch.aggregate([
      {
        $group: {
          _id: null,
          totalPurchased: { $sum: "$TotalAnimals" },
          totalRemaining: { $sum: "$remainingAnimals" },
        },
      },
    ]);

    const globalInventorySnapshot = await Inventory.aggregate([
      {
        $group: {
          _id: null,
          totalMeat: { $sum: "$meatStock" },
          totalSkins: { $sum: "$skinStock" },
          totalPaye: { $sum: "$payeStock" },
        },
      },
    ]);

    // Time-filtered metrics (Slaughter operations)
    const slaughterStats = await Slaughter.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalSlaughtered: { $sum: "$count" }
        }
      }
    ]);

    const branchWiseReport = await Inventory.aggregate([
      {
        $lookup: {
          from: "branches",
          localField: "branchId",
          foreignField: "_id",
          as: "branchDetails",
        },
      },
      { $unwind: "$branchDetails" },
      {
        $project: {
          _id: 0,
          branchName: "$branchDetails.name",
          cowSlaughtered: "$cowSlaughtered",
          goatSlaughtered: "$goatSlaughtered",
          cowReceived: "$cowReceived",
          goatReceived: "$goatReceived",
          currentMeatStock: "$meatStock",
          currentSkinStock: "$skinStock",
          currentPayeStock: "$payeStock",
        },
      },
    ]);

    const totalSentOut = branchWiseReport.reduce(
      (acc, curr) => acc + (curr.cowReceived || 0) + (curr.goatReceived || 0),
      0,
    );

    res.status(200).json({
      success: true,
      data: {
        warehouse: {
          totalAnimalsInSystem: batchStats[0]?.totalPurchased || 0,
          availableInMainStock: batchStats[0]?.totalRemaining || 0,
          totalSentToBranches: totalSentOut,
        },
        globalInventory: {
          totalSlaughtered: slaughterStats[0]?.totalSlaughtered || 0,
          totalMeatInStock: globalInventorySnapshot[0]?.totalMeat || 0,
          totalSkinsInStock: globalInventorySnapshot[0]?.totalSkins || 0,
          totalPayeInStock: globalInventorySnapshot[0]?.totalPaye || 0,
        },
        branchWiseReport,
        statusCounts: {
          pending: await Allocation.countDocuments({ status: "Pending", ...dateFilter }),
          received: await Allocation.countDocuments({ status: "Received", ...dateFilter }),
        },
        totalUsers: await User.countDocuments(),
        recentOperations: await Slaughter.find(dateFilter)
          .populate("branchId", "name")
          .sort({ createdAt: -1 })
          .limit(5),
      },
    });


  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getBranchStaffController = async (req, res) => {
  try {
    const branchId = req.user.branchId;
    const staff = await User.find({ branchId, role: "staff" }).select(
      "-password",
    );
    console.log("staff ===> ", staff);
    res.status(200).json({
      success: true,
      message: "Branch staff fetched successfully",
      data: staff,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const getBranchStats = async (req, res) => {
  try {
    const branchId = req.user.branchId?._id || req.user.branchId;
    if (!branchId) {
      return res.status(400).json({ success: false, message: "Branch ID not associated with user" });
    }

    const inventory = await Inventory.findOne({ branchId });
    const pendingAllocations = await Allocation.countDocuments({ branchId, status: "Pending" });
    const receivedAllocations = await Allocation.find({ branchId, status: "Received" })
      .populate("batchId", "BatchNum Category ArrivalDate")
      .sort({ createdAt: -1 });
    
    const staffCount = await User.countDocuments({ branchId, role: "staff" });
    const recentActivities = await Slaughter.find({ branchId })
      .populate("staffId", "username")
      .sort({ createdAt: -1 })
      .limit(5);

    let personalStats = {};
    if (req.user.role === 'staff') {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const slaughters = await Slaughter.find({ 
        staffId: req.user._id, 
        createdAt: { $gte: today } 
      }).sort({ createdAt: -1 });

      personalStats = {
        personalSlaughtered: slaughters.reduce((sum, s) => sum + s.count, 0),
        personalMeatWeight: slaughters.reduce((sum, s) => sum + (Number(s.meatWeight) || 0), 0),
        personalRecentActivities: slaughters.slice(0, 5)
      };
    }

    const remainingCows = Math.max(0, (inventory?.cowReceived || 0) - (inventory?.cowSlaughtered || 0));
    const remainingGoats = Math.max(0, (inventory?.goatReceived || 0) - (inventory?.goatSlaughtered || 0));
    const remainingAnimals = remainingCows + remainingGoats;
    const totalSlaughtered = (inventory?.cowSlaughtered || 0) + (inventory?.goatSlaughtered || 0);

    res.status(200).json({
      success: true,
      data: {
        totalCowReceived: inventory?.cowReceived || 0,
        totalGoatReceived: inventory?.goatReceived || 0,
        cowSlaughtered: inventory?.cowSlaughtered || 0,
        goatSlaughtered: inventory?.goatSlaughtered || 0,
        totalSlaughtered,
        remainingCows,
        remainingGoats,
        remainingAnimals,
        
        meatStock: inventory?.meatStock || 0,
        totalMeatInStock: inventory?.meatStock || 0,
        skinStock: inventory?.skinStock || 0,
        totalSkinInStock: inventory?.skinStock || 0,
        payeStock: inventory?.payeStock || 0,
        totalPayeInStock: inventory?.payeStock || 0,
        pendingConfirmations: pendingAllocations,
        inventoryDetails: receivedAllocations,
        staffCount,
        recentActivities,
        ...personalStats
      }
    });
  } catch (error) {


    res.status(500).json({ success: false, message: error.message });
  }
};

export const getAllUsersController = async (req, res) => {
  try {
    const users = await User.find()
      .populate("branchId", "name")
      .select("-password");
    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ----------------------Update User--------------------------
export const updateUserController = async (req, res) => {
  try {
    const { id } = req.params;
    const { username, email, role, branchId, password, isActive } = req.body;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const requester = req.user;
    const normalizedRole = role ? role.toLowerCase() : user.role;

    if (!["admin", "manager", "staff"].includes(normalizedRole)) {
      return res.status(400).json({ success: false, message: "Valid role is required" });
    }

    if (["manager", "staff"].includes(normalizedRole) && !branchId && !user.branchId) {
      return res.status(400).json({ success: false, message: "Branch is required for manager/staff" });
    }

    if (requester?.role === "manager") {
      if (user.role !== "staff") {
        return res.status(403).json({ success: false, message: "Managers can only update staff accounts" });
      }
      if (user.branchId?.toString() !== requester.branchId?.toString()) {
        return res.status(403).json({ success: false, message: "Managers can only update their own branch staff" });
      }
      if (normalizedRole !== "staff") {
        return res.status(403).json({ success: false, message: "Managers cannot change staff role" });
      }
      if (branchId && branchId.toString() !== requester.branchId?.toString()) {
        return res.status(403).json({ success: false, message: "Managers cannot change staff branch" });
      }
    }

    const emailChanged = email && email !== user.email;
    const passwordChanged = password && password.trim() !== "";

    let hashedPassword = user.password;
    if (passwordChanged) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    const updatedUser = await User.findByIdAndUpdate(
      id,
      {
        $set: {
          username: username || user.username,
          email: email || user.email,
          role: normalizedRole,
          branchId:
            requester?.role === "manager"
              ? requester.branchId
              : normalizedRole === "admin"
                ? null
                : (branchId !== undefined ? branchId : user.branchId),
          ...(typeof isActive === "boolean" ? { isActive } : {}),
          password: hashedPassword,
        },
      },
      { new: true }
    ).select("-password");

    // Send notification email if email or password changed
    if (emailChanged || passwordChanged) {
      const targetEmail = emailChanged ? email : user.email;
      await sendCredentialsMail(targetEmail, passwordChanged ? password : null, {
        username: username || user.username,
        emailChanged,
        passwordChanged,
        oldEmail: emailChanged ? user.email : null,
      });
    }

    res.status(200).json({ success: true, message: "User updated successfully", data: updatedUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// ----------------------Delete User--------------------------
export const deleteUserController = async (req, res) => {
  try {
    const { id } = req.params;

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (req.user?.role === "manager") {
      if (user.role !== "staff") {
        return res.status(403).json({ success: false, message: "Managers can only delete staff accounts" });
      }
      if (user.branchId?.toString() !== req.user.branchId?.toString()) {
        return res.status(403).json({ success: false, message: "Managers can only delete their own branch staff" });
      }
    }

    await User.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
