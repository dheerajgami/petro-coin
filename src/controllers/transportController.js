import {
    getDashboardData,
    getRoutesData,
    validateTokenData,
    processPaymentData
} from "../services/transportService.js";

// ─── 1. Get Transport Dashboard ──────────────────────────────────────────────
export const getDashboard = async (req, res) => {
    try {
        const data = await getDashboardData(req.user.id);
        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Transport Dashboard Error:", error);
        if (error.message === "Transport operator not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── 2. Get Predefined Transport Routes ──────────────────────────────────────
export const getRoutes = async (req, res) => {
    try {
        const data = getRoutesData();
        return res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("Get Routes Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── 3. Validate Token Details (Step 1) ─────────────────────────────────────────
export const validateToken = async (req, res) => {
    try {
        const { tokenUid } = req.body;
        const data = await validateTokenData(req.user.id, tokenUid);
        
        return res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Validate Token Error:", error);
        if (error.message === "Token UID is required") {
            return res.status(400).json({ success: false, message: error.message });
        }
        if (error.message === "Invalid Token or Token not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        if (error.message.includes("Token is not active")) {
            return res.status(400).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── 4. Process Token Scan Payment (Atomic DB Transfer) ──────────────────────
export const processPayment = async (req, res) => {
    try {
        const { tokenUid, boardingPoint, destination, fare } = req.body;
        const data = await processPaymentData(req.user.id, tokenUid, boardingPoint, destination, fare);

        return res.status(200).json({
            success: true,
            message: "Payment paid successfully",
            data
        });
    } catch (error) {
        console.error("Process Payment Error:", error);
        if (error.message === "Token UID and Fare are required" || error.message === "Fare must be a positive number") {
            return res.status(400).json({ success: false, message: error.message });
        }
        if (error.message === "Token not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        if (error.message.includes("Token status is")) {
            return res.status(400).json({ success: false, message: error.message });
        }
        if (error.message.startsWith("Insufficient passenger token balance|")) {
            const parts = error.message.split("|");
            const errData = JSON.parse(parts[1]);
            return res.status(400).json({
                success: false,
                message: parts[0],
                data: errData
            });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};
