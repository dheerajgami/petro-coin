import {
    getFuelStationDashboard as getFuelStationDashboardData,
    addStation,
    updateStation as updateStationService,
    deleteStation as deleteStationService,
    getFuelManagementData,
    getStationDetailsData,
    updateStationData,
    getDashboardData,
    verifyTokenData,
    completeTokenTransaction,
    disputeTokenTransaction,
    submitReview,
    restockFuelData,
    createRestockRequest
} from "../services/fuelService.js";

// POST /api/fuel/restock
export const requestFuelRestock = async (req, res) => {
    try {
        const { amount } = req.body;
        const stationId = req.user?.station_id || req.body.stationId; // fallback if needed

        if (!stationId) {
            return res.status(400).json({ success: false, message: "Station ID is required" });
        }
        if (!amount || amount <= 0) {
            return res.status(400).json({ success: false, message: "Valid amount is required" });
        }

        const userId = req.user?.id || null;
        const data = await createRestockRequest(stationId, amount, userId);

        res.status(200).json({
            success: true,
            message: "Restock request submitted for approval",
            data
        });
    } catch (error) {
        console.error("Fuel Restock Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET /api/fuel/dashboard
export const getDashboard = async (req, res) => {
    try {
        const userId = req.user?.id || 1;
        const data = await getDashboardData(userId);

        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Fuel Dashboard Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// POST /api/token/verify
export const verifyFuelToken = async (req, res) => {
    try {
        const { tokenUid } = req.body;
        const result = await verifyTokenData(tokenUid);

        if (!result.success && result.message === "Token not found") {
            return res.status(404).json(result);
        }

        res.status(200).json(result);
    } catch (error) {
        console.error("Token Verify Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// POST /api/transaction/complete
export const completeTransaction = async (req, res) => {
    try {
        const { tokenUid, fuelType } = req.body;
        const fuelStationId = req.user?.id || 13;
        const fuelStationName = req.user?.name || "Fuel Station";

        const data = await completeTokenTransaction(tokenUid, fuelType, fuelStationId, fuelStationName);

        res.status(200).json({
            success: true,
            message: "Fuel dispensing completed",
            data
        });
    } catch (error) {
        console.error("Complete Transaction Error:", error);
        if (error.message === "Token not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        if (error.message.includes("Only pre-minted") || error.message.includes("Invalid or already used")) {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// POST /api/transaction/dispute
export const disputeTransaction = async (req, res) => {
    try {
        const { tokenUid, reason } = req.body;
        const data = await disputeTokenTransaction(tokenUid, reason);

        res.status(200).json({
            success: true,
            message: "Transaction marked as disputed",
            data
        });
    } catch (error) {
        console.error("Dispute Transaction Error:", error);
        if (error.message === "Token not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET /api/settlement/today
export const getTodaySettlement = async (req, res) => {
    try {
        const userId = req.user?.id || 17;
        const data = await getSettlementData(userId);

        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Settlement Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// PATCH /api/fuel/transactions/:txnId/review
export const submitTransactionReview = async (req, res) => {
    try {
        const { txnId } = req.params;
        const { fillingTimeMinutes, customerRating } = req.body;

        const data = await submitReview(txnId, fillingTimeMinutes, customerRating);

        return res.status(200).json({
            success: true,
            message: "Transaction review submitted successfully",
            data
        });
    } catch (error) {
        console.error("Submit Transaction Review Error:", error);
        if (error.message.includes("Rating must be between 1 and 5")) {
            return res.status(400).json({ success: false, message: error.message });
        }
        if (error.message === "Transaction not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};


// --- From fuelStationController ---

// GET — Fuel Station Dashboard (Stats + Station List combined)
export const getFuelStationDashboard = async (req, res) => {
    try {
        const dashboardData = await getFuelStationDashboardData();
        res.status(200).json(dashboardData);
    } catch (error) {
        console.error("Fuel Station Dashboard Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// POST — Add a new fuel station
export const addFuelStation = async (req, res) => {
    try {
        const station = await addStation(req.body);
        res.status(201).json({
            success: true,
            message: "Fuel station added successfully",
            data: station
        });
    } catch (error) {
        console.error("Add Fuel Station Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// PATCH — Update fuel station by ID
export const updateFuelStation = async (req, res) => {
    try {
        const { id } = req.params;
        const station = await updateStationService(id, req.body);
        if (!station) {
            return res.status(404).json({ success: false, message: "Station not found" });
        }
        res.status(200).json({
            success: true,
            message: "Fuel station updated successfully",
            data: station
        });
    } catch (error) {
        console.error("Update Fuel Station Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// DELETE — Delete fuel station by ID
export const deleteFuelStation = async (req, res) => {
    try {
        const { id } = req.params;
        const station = await deleteStationService(id);
        if (!station) {
            return res.status(404).json({ success: false, message: "Station not found" });
        }
        res.status(200).json({
            success: true,
            message: "Fuel station deleted successfully"
        });
    } catch (error) {
        console.error("Delete Fuel Station Error:", error);
        res.status(500).json({ success: false, message: error.message });
    }
};

// --- From fuelStationManagementController ---

// GET /api/fuel/management
export const getFuelManagement = async (req, res) => {
    try {
        const { search, status } = req.query;

        const data = await getFuelManagementData({ search, status });

        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Get Fuel Management Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET /api/fuel/management/:stationId
export const getStationDetails = async (req, res) => {
    try {
        const { stationId } = req.params;
        const station = await getStationDetailsData(stationId);

        if (!station) {
            return res.status(404).json({ success: false, message: "Station not found" });
        }

        res.status(200).json({
            success: true,
            data: station
        });
    } catch (error) {
        console.error("Get Station Details Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// PUT /api/fuel/management/:stationId
export const updateStation = async (req, res) => {
    try {
        const { stationId } = req.params;
        const updatedDetails = await updateStationData(stationId, req.body);

        if (!updatedDetails) {
            return res.status(404).json({ success: false, message: "Station not found" });
        }

        res.status(200).json({
            success: true,
            message: "Fuel station updated successfully",
            data: updatedDetails
        });
    } catch (error) {
        console.error("Update Station Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};