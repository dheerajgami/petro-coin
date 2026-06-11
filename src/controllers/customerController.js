import {
    getCustomerProfile,
    updateCustomerProfile,
    updateCustomerPhoto,
    deleteCustomerPhoto,
    changeCustomerPassword,
    getCustomerDashboard,
    getCustomerNotificationsData,
    getCustomerTransactionsData,
    getCustomerLocateStationsData,
    getCustomerTransportTransactionsData,
    getCustomerP2PTransactionsData,
    getCustomerFAQsData,
    upsertCustomerFAQData,
    submitCustomerKYCData,
    getCustomerKYCStatusData
} from "../services/customerService.js";

// GET — Customer profile
export const getProfile = async (req, res) => {
    try {
        const user = await getCustomerProfile(req.user.id);
        res.status(200).json({ user });
    } catch (error) {
        console.error("Get Profile Error:", error);
        if (error.message === "User not found") {
            return res.status(404).json({ error: error.message });
        }
        res.status(500).json({ error: "Internal server error" });
    }
};

// PUT — Update profile fields: mobile_number, date_of_birth, gender, location
export const updateProfile = async (req, res) => {
    try {
        const updated = await updateCustomerProfile(req.user.id, req.body);
        res.status(200).json({
            message: "Profile updated successfully",
            user: updated,
        });
    } catch (error) {
        console.error("Update Profile Error:", error);
        if (error.message === "At least one field is required to update") {
            return res.status(400).json({ error: error.message });
        }
        if (error.message === "User not found") {
            return res.status(404).json({ error: error.message });
        }
        res.status(500).json({ error: "Internal server error" });
    }
};

// PUT — Upload/update profile photo
export const updateProfilePhoto = async (req, res) => {
    try {
        const updated = await updateCustomerPhoto(req.user.id, req.file);
        res.status(200).json({
            message: "Profile photo updated successfully",
            user: updated,
        });
    } catch (error) {
        console.error("Update Photo Error:", error);
        if (error.message === "No photo uploaded") {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: "Internal server error" });
    }
};

// DELETE — Remove profile photo
export const deleteProfilePhoto = async (req, res) => {
    try {
        const updated = await deleteCustomerPhoto(req.user.id);
        res.status(200).json({
            message: "Profile photo deleted successfully",
            user: updated,
        });
    } catch (error) {
        console.error("Delete Photo Error:", error);
        if (error.message === "No profile photo to delete") {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: "Internal server error" });
    }
};

// PUT — Change password: current_password, new_password, confirm_password
export const changePassword = async (req, res) => {
    try {
        const { current_password, new_password, confirm_password } = req.body;
        await changeCustomerPassword(req.user.id, current_password, new_password, confirm_password);
        res.status(200).json({ message: "Password changed successfully" });
    } catch (error) {
        console.error("Change Password Error:", error);
        if (error.message.includes("are required") || error.message.includes("do not match") || error.message.includes("at least 6 characters") || error.message.includes("must be different")) {
            return res.status(400).json({ error: error.message });
        }
        if (error.message === "User not found") {
            return res.status(404).json({ error: error.message });
        }
        if (error.message === "Current password is incorrect") {
            return res.status(401).json({ error: error.message });
        }
        res.status(500).json({ error: "Internal server error" });
    }
};

// GET — Customer dashboard data
export const getDashboard = async (req, res) => {
    try {
        const dashboardData = await getCustomerDashboard(req.user.id);
        res.status(200).json({
            success: true,
            data: dashboardData
        });
    } catch (error) {
        console.error("Get Dashboard Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET — Customer notifications
export const getCustomerNotifications = async (req, res) => {
    try {
        const data = await getCustomerNotificationsData(req.user.id);
        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Get Notifications Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET — Customer transactions
export const getCustomerTransactions = async (req, res) => {
    try {
        const data = await getCustomerTransactionsData(req.user.id);
        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Get Transactions Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET — Customer locate fuel stations
export const getCustomerLocateStations = async (req, res) => {
    try {
        const { latitude, longitude } = req.query;
        const data = await getCustomerLocateStationsData(latitude, longitude);
        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Get Locate Stations Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET — Customer transport transactions
export const getCustomerTransportTransactions = async (req, res) => {
    try {
        const data = await getCustomerTransportTransactionsData(req.user.id);
        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Get Transport Transactions Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET — Customer P2P (Peer-to-Peer) transactions only — customer to customer transfers
export const getCustomerP2PTransactions = async (req, res) => {
    try {
        const data = await getCustomerP2PTransactionsData(req.user.id);
        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Get P2P Transactions Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET — Customer Help & Support FAQs
export const getCustomerFAQs = async (req, res) => {
    try {
        const data = await getCustomerFAQsData();
        res.status(200).json({
            success: true,
            data
        });
    } catch (error) {
        console.error("Get Customer FAQs Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// POST — Customer Help & Support FAQs (Insert or Update)
export const upsertCustomerFAQ = async (req, res) => {
    try {
        const { id, question, answer } = req.body;
        const data = await upsertCustomerFAQData(id, question, answer);

        res.status(200).json({
            success: true,
            message: id ? "FAQ updated successfully" : "FAQ created successfully",
            data
        });
    } catch (error) {
        console.error("Upsert Customer FAQ Error:", error);
        if (error.message === "question and answer are required") {
            return res.status(400).json({ success: false, message: error.message });
        }
        if (error.message === "FAQ not found for update") {
            return res.status(404).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// POST — Submit / Re-submit Customer KYC
export const submitCustomerKYC = async (req, res) => {
    try {
        const data = await submitCustomerKYCData(req.user.id, req.body, req.files);
        res.status(200).json({
            success: true,
            message: "KYC submitted successfully. Pending admin review.",
            data
        });
    } catch (error) {
        console.error("Submit Customer KYC Error:", error);
        if (error.message.includes("is required") || error.message.includes("must be")) {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// GET — Get Customer KYC Status
export const getCustomerKYCStatus = async (req, res) => {
    try {
        const data = await getCustomerKYCStatusData(req.user.id);
        if (!data) {
            return res.status(200).json({
                success: true,
                message: "No KYC submitted yet",
                data: null
            });
        }
        res.status(200).json({ success: true, data });
    } catch (error) {
        console.error("Get Customer KYC Status Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};
