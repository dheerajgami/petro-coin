import {
    searchCustomerData,
    verifyTokenData,
    createTransferRequestData,
    getPendingTransferRequestsData,
    respondToTransferData,
    getRecentTransfersData,
    payMerchantData
} from "../services/transferService.js";

// ─────────────────────────────────────────────────────────────────────────────
// NEW STEP — POST /api/customer/verify-token
// Sender taps a token and verifies its details (denomination, status).
// ─────────────────────────────────────────────────────────────────────────────
export const verifyToken = async (req, res) => {
    try {
        const { tokenUid } = req.body;
        const result = await verifyTokenData(tokenUid, req.user.id);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error("Verify Token Error:", error);
        if (error.status) {
            return res.status(error.status).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// STEP 1 — POST /api/customer/search-customer
// Sender searches for a receiver by their CUS-prefixed customer ID.
// ─────────────────────────────────────────────────────────────────────────────
export const searchCustomer = async (req, res) => {
    try {
        const { customerId } = req.body;
        const result = await searchCustomerData(customerId, req.user.id);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error("Search Customer Error:", error);
        if (error.status) {
            return res.status(error.status).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};


// ─────────────────────────────────────────────────────────────────────────────
// STEP 3 — POST /api/customer/create-transfer-request
// Two modes:
//   Mode A (tokenUid): { receiverCustomerId, tokenUid: "TKN-20240601-001" }
//   Mode B (tokens[]):  { receiverCustomerId, tokens: [{ value, quantity }] }
// Wallet is NOT updated here — only a PENDING request is created.
// ─────────────────────────────────────────────────────────────────────────────
export const createTransferRequest = async (req, res) => {
    try {
        const { receiverCustomerId, tokens, tokenUid } = req.body;
        const result = await createTransferRequestData(receiverCustomerId, tokens, req.user.id, tokenUid);

        return res.status(201).json({
            success: true,
            message: "Transfer request created successfully",
            data: result
        });
    } catch (error) {
        console.error("Create Transfer Request Error:", error);
        if (error.status) {
            return res.status(error.status).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// STEP 4 — GET /api/customer/pending-transfer-requests
// Receiver lists all PENDING requests addressed to them.
// ─────────────────────────────────────────────────────────────────────────────
export const getPendingTransferRequests = async (req, res) => {
    try {
        const requests = await getPendingTransferRequestsData(req.user.id);

        return res.status(200).json({
            success: true,
            data: requests
        });
    } catch (error) {
        console.error("Get Pending Requests Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ───────────────────────────────────────────────────────────────────────────────
// STEP 5 — POST /api/customer/transfer-response
// Receiver accepts or rejects a pending transfer.
// Tokens are AUTO-LOADED from the sender's request — receiver does NOT send tokens.
// Accept → atomic wallet debit/credit + transaction records.
// ───────────────────────────────────────────────────────────────────────────────
export const respondToTransfer = async (req, res) => {
    try {
        // Receiver only sends: transferRequestId + action (ACCEPT or REJECT)
        // Token details are auto-read from the sender's saved request in DB
        const { transferRequestId, action } = req.body;
        const result = await respondToTransferData(transferRequestId, action, req.user.id);

        return res.status(200).json({
            success: true,
            message: result.message,
            data: {
                transferRequestId: result.transferRequestId,
                senderCustomerId: result.senderCustomerId,
                receiverCustomerId: result.receiverCustomerId,
                totalAmount: result.totalAmount,
                status: result.status,
                transaction: result.transaction
            }
        });
    } catch (error) {
        console.error("Transfer Response Error:", error);
        if (error.status) {
            return res.status(error.status).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/customer/recent-transfers
// Returns dashboard stats (totals) + last 20 transfers.
// ─────────────────────────────────────────────────────────────────────────────
export const getRecentTransfers = async (req, res) => {
    try {
        const result = await getRecentTransfersData(req.user.id);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        console.error("Recent Transfers Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/customer/pay-merchant
// Directly transfers tokens from a customer to a merchant using their Merchant ID (e.g. MER101)
// ─────────────────────────────────────────────────────────────────────────────
export const payMerchant = async (req, res) => {
    try {
        const { merchantId, amount } = req.body;
        const result = await payMerchantData(merchantId, amount, req.user.id);

        return res.status(200).json({
            success: true,
            message: "Payment to merchant completed successfully",
            data: result
        });
    } catch (error) {
        console.error("Pay Merchant Error:", error);
        if (error.status) {
            return res.status(error.status).json({ success: false, message: error.message });
        }
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

