import express from "express";
import {
    getDashboard,
    verifyFuelToken,
    completeTransaction,
    disputeTransaction,
    getTodaySettlement,
    submitTransactionReview,
    getFuelManagement,
    getStationDetails,
    updateStation,
    requestFuelRestock
} from "../controllers/fuelController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { getAdminInventory, exportSettlementsPDF } from "../controllers/adminController.js";

const router = express.Router();

// Dashboard
router.get("/fuel/dashboard", verifyToken, getDashboard);

// Token Verification
router.post("/token/verify", verifyToken, verifyFuelToken);

// Transaction Management
router.post("/transaction/complete", verifyToken, completeTransaction);
router.post("/transaction/dispute", verifyToken, disputeTransaction);
router.patch("/fuel/transactions/:txnId/review", verifyToken, submitTransactionReview);

// Settlement
router.get("/fuel/settlement/today", verifyToken, getTodaySettlement);
router.get("/settlement/today", verifyToken, getTodaySettlement); // Backward compatibility alias

// Fuel Station Management
router.get("/fuel/management", verifyToken, getFuelManagement);
router.get("/fuel/management/:stationId", verifyToken, getStationDetails);
router.put("/fuel/management/:stationId", verifyToken, updateStation);

// Fuel Inventory
router.get("/fuel/inventory", verifyToken, getAdminInventory);
router.post("/fuel/restock", verifyToken, requestFuelRestock);

// Settlement Export (PDF)
router.get("/fuel/settlements/export", verifyToken, exportSettlementsPDF);

export default router;
