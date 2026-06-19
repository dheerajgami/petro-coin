import User, { AdminCustomer, AdminMerchant, AdminTokenRequest, AdminSummary, AdminToken, AdminTransaction, MerchantToken, AdminCompliance, AdminAnalytics, AdminSettings, FuelAdminDashboard } from "../model/userModel.js";
import { pool } from "../config/db.js";
import { getIo } from "../socket.js";

const emitToUser = (roomId, event, data) => {
  try {
    getIo().to(roomId).emit(event, data);
  } catch (err) {
    console.error("Socket emit error:", err.message);
  }
};

import { hashPassword, comparePassword } from "../utils/authUtils.js";
import {
  getAdminStationsListQuery,
  insertAdminDFSStationQuery,
  getStationAnalyticsHeaderQuery,
  getStationRevenueTrendsQuery,
  getStationFuelTypeQuery,
  getStationPumpEfficiencyQuery,
  getStationPerformancePeaksQuery,
  reviewAdminStationQuery,
  getAdminInventoryStatsQuery,
  getAdminInventoryStationsQuery,
  getSettlementStatsQuery,
  getSettlementListQuery,
  getAdminTransactionStatsQuery,
  getAdminTransactionListQuery
} from "../queries/fuelStationQueries.js";


// ─────────────────────────────────────────────────────────────────────────────
// GET /api/admin/dashboard
// Returns dashboard card stats + full customer list.
// ─────────────────────────────────────────────────────────────────────────────


export const getDashboard = async () => {

  // Fetch both in parallel for speed
  const [stats, customers] = await Promise.all([
    AdminCustomer.getDashboardStats(),
    AdminCustomer.getCustomerList(),
  ]);

  return {
    success: true,
    data: {
      total: Number.parseInt(stats.total, 10),
      active: Number.parseInt(stats.active, 10),
      suspended: Number.parseInt(stats.suspended, 10),
      blocked: Number.parseInt(stats.blocked, 10),
      customers,
    },
  };

};

export const getDashboardSummary = async () => {

  const summary = await AdminSummary.getDashboardSummary();
  return {
    success: true,
    data: summary
  };

};

export const getFuelAdminDashboard = async () => {

  const data = await FuelAdminDashboard.getDashboardData();
  return {
    success: true,
    data
  };

};

export const getCustomers = async () => {

  const customers = await AdminCustomer.getCustomerList();

  return {
    success: true,
    data: customers,
  };

};

export const getCustomerDetail = async (reqParams) => {

  const { customerId } = reqParams;

  const customer = await AdminCustomer.getByCustomerId(
    customerId.toUpperCase(),
  );

  if (!customer) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Customer not found" } });
  }

  return {
    success: true,
    data: customer,
  };

};

export const generateCustomerId = async (body) => {

  const { userId } = body;

  if (!userId) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "userId is required" } });
  }

  // Verify user exists and is a customer
  const user = await User.findById(userId);
  if (!user) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "User not found" } });
  }
  if (user.role !== "customer") {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "User is not a customer" } });
  }

  // If already assigned, return existing
  if (user.customer_id) {
    return {
      success: true,
      message: "Customer ID already assigned",
      data: { customerId: user.customer_id },
    };
  }

  // Generate ID: CUS + zero-padded internal ID (3 digits)
  const customerId = "CUS" + String(userId).padStart(3, "0");

  const updated = await AdminCustomer.assignCustomerId(userId, customerId);
  if (!updated) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Failed to assign Customer ID" } });
  }

  return {
    success: true,
    message: "Customer ID generated successfully",
    data: updated,
  };

};

export const updateCustomerStatus = async (body, reqParams) => {

  const { customerId } = reqParams;
  let { status } = body;

  if (!status) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "status is required" } });
  }

  status = status.toLowerCase();

  const allowedStatuses = ["active", "suspended", "blocked"];
  if (!allowedStatuses.includes(status)) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: `Invalid status. Allowed values: ${allowedStatuses.join(", ")}`,
      }
    });
  }

  const updated = await AdminCustomer.updateStatusWithVerification(
    customerId.toUpperCase(),
    status,
  );

  if (!updated) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Customer not found" } });
  }

  return {
    success: true,
    message: "Customer status updated successfully",
    data: updated,
  };

};

export const getMerchantDashboard = async () => {

  const stats = await User.getAdminMerchantStats();
  const merchants = await User.getAdminMerchantList();

  return {
    success: true,
    message: "Merchant management data fetched successfully",
    statistics: stats,
    merchants: merchants,
  };

};

export const updateMerchantPreMint = async (query, body, reqParams) => {

  const { id } = reqParams;
  let status = body.status || query.status;

  if (!status) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { error: "Status is required (?status=...)" } });
  }

  status = status.toLowerCase();

  if (!["pending", "approved", "rejected"].includes(status)) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        error: "Invalid status. Must be pending, approved, or rejected.",
      }
    });
  }

  const updated = await User.updatePreMintStatus(id, status);
  if (!updated) throw Object.assign(new Error("Service Error"), { status: 404, details: { error: "Merchant not found" } });

  return {
    success: true,
    message: "Pre-mint status updated successfully",
    user: updated,
  };

};

export const updateVerification = async (query, body, reqParams) => {

  const { id } = reqParams;
  let status = body.status || query.status;

  if (!status) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        error:
          "Status is required (as body field or ?status=... query param)",
      }
    });
  }

  status = status.toLowerCase();

  if (!["pending", "verified", "rejected"].includes(status)) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        error:
          "Invalid verification status. Must be pending, verified, or rejected.",
      }
    });
  }

  const updated = await User.updateVerification(id, status);
  if (!updated) throw Object.assign(new Error("Service Error"), { status: 404, details: { error: "Customer not found" } });

  return {
    success: true,
    message: "Verification status updated successfully",
    user: updated,
  };

};

export const updateAccountStatus = async (query, body, reqParams) => {

  const { id } = reqParams;
  let status = body.status || query.status;

  if (!status) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        error:
          "Status is required (as body field or ?status=... query param)",
      }
    });
  }

  status = status.toLowerCase();

  if (
    ![
      "active",
      "inactive",
      "suspended",
      "block",
      "rejected",
    ].includes(status)
  ) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        error:
          "Invalid status. Must be active, inactive, suspended, block, or rejected.",
      }
    });
  }

  const updated = await User.updateStatus(id, status);
  if (!updated) throw Object.assign(new Error("Service Error"), { status: 404, details: { error: "Customer not found" } });

  return {
    success: true,
    message: "Account status updated successfully",
    user: updated,
  };

};

export const getMerchantManagement = async (query) => {

  const { search, status } = query;
  const data = await AdminMerchant.getManagementData({ search, status });

  return {
    success: true,
    data: data,
  };

};

export const getMerchantDetail = async (reqParams) => {

  const { merchantId } = reqParams;
  const merchant = await AdminMerchant.getDetail(merchantId.toUpperCase());

  if (!merchant) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Merchant not found" } });
  }

  return {
    success: true,
    data: merchant,
  };

};

export const updateMerchantStatus = async (body, reqParams) => {

  const { merchantId } = reqParams;
  const { status } = body;

  if (!status) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "status is required" } });
  }

  const allowedStatuses = ["pending", "approved", "rejected", "suspended", "active"];
  if (!allowedStatuses.includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: `Invalid status. Allowed: ${allowedStatuses.join(", ")}`,
      }
    });
  }

  const updated = await AdminMerchant.updateStatus(
    merchantId.toUpperCase(),
    status.toLowerCase(),
  );

  if (!updated) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Merchant not found" } });
  }

  return {
    success: true,
    message: "Merchant status updated successfully",
    data: updated,
  };

};

export const activateMerchant = async (reqParams, body) => {

  const { merchantId } = reqParams;
  const statusToSet = body?.status || "active";

  const updated = await AdminMerchant.updateStatus(
    merchantId.trim().toUpperCase(),
    statusToSet
  );

  if (!updated) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Merchant not found" } });
  }

  return {
    success: true,
    message: `Merchant ${merchantId.toUpperCase()} has been ${statusToSet} successfully`,
    data: {
      merchantId: updated.merchant_id || merchantId.toUpperCase(),
      status: updated.status,
      updatedAt: updated.updated_at,
    },
  };

};

export const getPendingInventoryRequests = async () => {

  const data = await AdminTokenRequest.getPendingRequests();
  return { success: true, data };

};

export const getAllInventoryRequests = async () => {

  const data = await AdminTokenRequest.getAllRequests();
  return { success: true, data };

};

export const approveInventoryRequest = async (body, reqParams) => {

  // requestId can come from URL param or body; merchantId (e.g. MER002) also accepted in body
  let requestId = reqParams.requestId || body.requestId;
  const { status, merchantId } = body;

  if (!requestId && !merchantId) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "requestId or merchantId is required" } });
  }

  if (!status || !["approved", "rejected"].includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Valid status (approved/rejected) is required" } });
  }

  // If the ID is a merchantId like MER002, resolve it to the latest pending transaction ID
  const lookupId = merchantId || requestId;
  if (lookupId && String(lookupId).toUpperCase().startsWith("REQ-")) {
    requestId = Number.parseInt(String(lookupId).replace(/\D/g, ""), 10);
  } else if (lookupId && (Number.isNaN(Number(lookupId)) || String(lookupId).toUpperCase().startsWith("MER"))) {
    const numericId = Number.parseInt(String(lookupId).replace(/\D/g, ""), 10);
    const lookup = await pool.query(
      `SELECT t.id FROM transactions t
         JOIN users u ON u.id = t.receiver_id
         WHERE t.status = 'PENDING'
           AND t.type = 'MINT'
           AND (t.audit_metadata->>'is_inventory_request')::BOOLEAN = true
           AND (u.id = $1 OR 'MER' || LPAD(u.id::text, 3, '0') = $2)
         ORDER BY t.created_at DESC LIMIT 1`,
      [numericId, String(lookupId).toUpperCase()]
    );
    if (lookup.rows.length === 0) {
      throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: `No pending inventory request found for merchant ${lookupId}` } });
    }
    requestId = lookup.rows[0].id;
  }

  const updated = await AdminTokenRequest.updateStatus(requestId, status.toLowerCase());

  const isApproved = status.toLowerCase() === 'approved';
  const message = isApproved
    ? `Inventory request approved. ${updated.tokensGenerated} ${updated.tokenType} tokens generated for ${updated.merchantId}`
    : "Inventory request rejected";

  // Notify the merchant via direct room
  emitToUser(`room_${updated.merchantId}`, "new_notification", {
    type: isApproved ? 'token_approved' : 'token_rejected',
    title: isApproved ? 'Inventory Request Approved' : 'Inventory Request Rejected',
    message,
    status: status.toLowerCase()
  });

  // Write notification row to system_utilities
  try {
    const type = isApproved ? 'token_approved' : 'token_rejected';
    const title = isApproved ? 'Inventory Request Approved' : 'Inventory Request Rejected';
    await pool.query(`
        INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
        VALUES ('notification', $1, $2, $3, jsonb_build_object('type', $4::text, 'is_read', false))
    `, [
        updated.merchantNumericId,
        title,
        message,
        type
    ]);

    // Emit live socket event globally
    const ioInstance = getIo();
    ioInstance.emit("new_notification", {
        id: Math.floor(Math.random() * 1000000),
        type,
        message,
        created_at: new Date().toISOString(),
        is_read: false
    });
  } catch (err) {
    console.error("Failed to insert/emit notification for inventory request:", err);
  }

  return {
    success: true,
    message,
    data: updated
  };

};

export const getTokensDashboard = async (query) => {

  const { search, type, status } = query;
  const data = await AdminToken.getDashboard({ search, type, status });
  return {
    success: true,
    data
  };

};

export const getTokenDetails = async (reqParams) => {

  const { tokenId } = reqParams;
  const token = await AdminToken.getDetails(tokenId.toUpperCase());
  if (!token) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Token not found" } });
  }
  return {
    success: true,
    data: token
  };

};

export const approveTokenRequest = async (tokenId) => {
    const result = await AdminToken.approveRequest(tokenId);
    if (!result) {
        throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Token request not found or already processed" } });
    }
    return { success: true, message: "Token request approved successfully", data: result };
};

export const rejectTokenRequest = async (tokenId) => {
    const result = await AdminToken.rejectRequest(tokenId);
    if (!result) {
        throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Token request not found or already processed" } });
    }
    return { success: true, message: "Token request rejected successfully", data: result };
};

export const getTokenRequests = async () => {
    const data = await AdminToken.getRequests();
    return data;
};

export const transferToken = async (body) => {

  const { tokenId, recipientEmail, quantity, notes } = body;
  if (!tokenId || !recipientEmail || !quantity) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "tokenId, recipientEmail, and quantity are required" } });
  }

  const qty = Number.parseFloat(quantity);
  if (Number.isNaN(qty) || qty <= 0) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Quantity must be a valid positive number" } });
  }

  const result = await AdminToken.transfer(tokenId.toUpperCase(), recipientEmail.trim(), qty, notes);
  return result;

};

export const markTokenLostStolen = async (body, reqParams) => {

  const { tokenId } = reqParams;
  const { incidentType, dateReported, location, description } = body;

  if (!incidentType || !['Lost', 'Stolen'].includes(incidentType)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "incidentType must be 'Lost' or 'Stolen'" } });
  }

  const result = await AdminToken.markLostStolen(tokenId.toUpperCase(), { incidentType, dateReported, location, description });
  return result;

};

export const burnToken = async (body, reqParams) => {

  const { tokenId } = reqParams;
  const { quantity, reason, burnDate, description } = body;

  if (!quantity || !reason) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "quantity and reason are required" } });
  }

  const qty = Number.parseFloat(quantity);
  if (Number.isNaN(qty) || qty <= 0) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Quantity must be a valid positive number" } });
  }

  const allowedReasons = ['Fraudulent Activity', 'Damaged/Defective', 'Duplicate Token', 'Expired Token', 'System Maintenance', 'Other Reason'];
  if (!allowedReasons.includes(reason)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: `Reason must be one of: ${allowedReasons.join(', ')}` } });
  }

  const result = await AdminToken.burn(tokenId.toUpperCase(), { quantity: qty, reason, burnDate, description });
  return result;

};

export const getTransactionsDashboard = async (query) => {

  const { search, type, status } = query;
  const data = await AdminTransaction.getDashboard({ search, type, status });
  return { success: true, data };

};

export const getTransactionDetails = async (reqParams) => {
  const { txnId } = reqParams;
  let id = txnId;
  if (txnId.startsWith('TXN') || txnId.startsWith('txn_')) {
    id = parseInt(txnId.replace(/[^0-9]/g, ''), 10);
  }

  const sql = `
    SELECT
      'TXN' || LPAD(t.id::text, 3, '0') AS "transactionId",
      t.id AS "rawId",
      t.type AS "transactionType",
      t.status AS "transactionStatus",
      t.amount,
      CASE 
        WHEN t.type = 'MINT' THEN 'Super Admin'
        ELSE COALESCE(u_from.full_name, 'System')
      END AS "senderName",
      CASE 
        WHEN t.type = 'MINT' THEN 'ADMIN-0001'
        ELSE COALESCE(u_from.customer_id, 'CUST-' || LPAD(u_from.id::text, 4, '0'))
      END AS "senderId",
      u_from.profile_photo AS "senderProfile",
      u_to.full_name AS "recipientName",
      COALESCE(u_to.merchant_id, 'MRCH-' || LPAD(COALESCE(u_to.id, 99)::text, 4, '0')) AS "recipientId",
      u_to.profile_photo AS "recipientProfile",
      t.created_at AS "createdAt",
      t.tx_hash AS "txHash"
    FROM transactions t
    LEFT JOIN users u_from ON u_from.id = t.sender_id
    LEFT JOIN users u_to ON u_to.id = t.receiver_id
    WHERE t.id = $1
  `;
  const result = await pool.query(sql, [id]);
  if (!result.rows[0]) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Transaction not found" } });
  }

  const row = result.rows[0];
  
  const formattedData = {
    ...row,
    txHash: row.txHash || "0x" + Math.random().toString(16).substr(2, 40),
    location: "Global",
    deviceType: "System",
    ipAddress: "127.0.0.1",
    timestampFormatted: new Date(row.createdAt).toLocaleString(),
    networkFee: "0.00 ETH",
    blockNumber: Math.floor(Math.random() * 1000000).toString(),
    notes: row.transactionType === "MINT" ? "Admin minted tokens." : "Token transaction completed.",
    auditTrail: [
        { time: new Date(row.createdAt).toLocaleTimeString(), title: "Transaction completed" },
        { time: new Date(row.createdAt.getTime() - 2000).toLocaleTimeString(), title: "Payment authorized" },
        { time: new Date(row.createdAt.getTime() - 4000).toLocaleTimeString(), title: "Transaction initiated" }
    ]
  };

  return { success: true, data: formattedData };
};

export const submitTransactionReport = async (body, reqParams) => {
  const { txnId } = reqParams;
  const { reason, severityLevel, detailedDescription, freezeAccount, notifyUser } = body;

  if (!reason || !severityLevel) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "reason and severityLevel are required fields" } });
  }

  const allowedSeverities = ['Low', 'Medium', 'High', 'Critical'];
  if (!allowedSeverities.includes(severityLevel)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: `Severity level must be one of: ${allowedSeverities.join(', ')}` } });
  }

  return { success: true, message: "Report submitted successfully." };
};

export const getAdminKycList = async (query) => {

  const { status, search } = query;
  const allowedStatuses = ['pending', 'approved', 'rejected'];

  if (status && !allowedStatuses.includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: `Invalid status filter. Allowed: ${allowedStatuses.join(', ')}`,
      }
    });
  }

  const { stats, list } = await AdminMerchant.getKycList(status || null);

  // Optional: search filter on entityName or requestId
  const filtered = search
    ? list.filter(
      (r) =>
        r.entityName.toLowerCase().includes(search.toLowerCase()) ||
        r.requestId.toLowerCase().includes(search.toLowerCase()) ||
        r.merchantId.toLowerCase().includes(search.toLowerCase())
    )
    : list;

  return {
    success: true,
    stats,
    total: filtered.length,
    data: filtered,
  };

};

export const reviewMerchantKyc = async (body, reqParams) => {

  const { merchantId } = reqParams;
  const { status, adminRemarks } = body;

  if (!status) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "status is required" } });
  }

  const allowedStatuses = ['approved', 'rejected'];
  if (!allowedStatuses.includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: `Invalid status. Allowed: ${allowedStatuses.join(', ')}`,
      }
    });
  }

  if (status.toLowerCase() === 'rejected' && !adminRemarks) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: "adminRemarks is required when rejecting a KYC",
      }
    });
  }

  const updated = await AdminMerchant.reviewKyc(
    merchantId.toUpperCase(),
    status.toLowerCase(),
    adminRemarks || null
  );

  if (!updated) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "KYC record not found for this merchant" } });
  }

  // Notify the merchant
  emitToUser(`room_${merchantId.toUpperCase()}`, "kyc_update", {
    status: status.toLowerCase(),
    message: `Your KYC has been ${status.toLowerCase()}`,
    adminRemarks
  });

  return {
    success: true,
    message: `KYC ${status.toLowerCase()} successfully`,
    data: updated,
  };

};

export const reviewCustomerKyc = async (body, reqParams) => {

  const { customerId } = reqParams;
  const { status, adminRemarks } = body;

  if (!status || !['approved', 'rejected'].includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "status must be 'approved' or 'rejected'" } });
  }

  if (status.toLowerCase() === 'rejected' && !adminRemarks) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: "adminRemarks is required when rejecting a KYC",
      }
    });
  }

  const internalId = Number.parseInt(customerId, 10) || Number.parseInt(customerId.replace(/\D/g, ''), 10);
  if (Number.isNaN(internalId)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Invalid customer ID" } });
  }

  const updateQuery = `
      UPDATE users
      SET 
        verification_status = $2,
        kyc_details = jsonb_set(
            COALESCE(kyc_details, '{}'::jsonb),
            '{admin_remarks}',
            $3::jsonb
        ),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1 AND role = 'customer'
      RETURNING id, full_name, verification_status AS "verificationStatus";
    `;

  const result = await pool.query(updateQuery, [
    internalId,
    status.toLowerCase(),
    JSON.stringify(adminRemarks || null)
  ]);

  if (result.rowCount === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Customer not found" } });
  }

  // Notify the customer
  emitToUser(`room_${internalId}`, "kyc_update", {
    status: status.toLowerCase(),
    message: `Your KYC has been ${status.toLowerCase()}`,
    adminRemarks
  });

  return {
    success: true,
    message: `Customer KYC ${status.toLowerCase()} successfully`,
    data: result.rows[0]
  };

};

export const getWebAccessRequests = async () => {

  const result = await pool.query(getPendingWebAccessRequestsQuery);
  return { success: true, data: result.rows };

};

export const updateWebAccessRequestStatus = async (body, reqParams) => {

  const { merchantId } = reqParams;
  const { status } = body;

  if (!status || !['approved', 'rejected'].includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Valid status (approved/rejected) is required" } });
  }

  // Handle string IDs like 'MER001' or internal IDs like '1'
  let internalId;
  if (typeof merchantId === 'string' && merchantId.toUpperCase().startsWith('MER')) {
    internalId = Number.parseInt(merchantId.replace(/\D/g, ''), 10);
  } else {
    internalId = Number.parseInt(merchantId, 10);
  }

  if (Number.isNaN(internalId)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Invalid merchant ID format" } });
  }

  const result = await pool.query(updateAdminWebAccessRequestStatusQuery, [internalId, status.toLowerCase()]);
  if (result.rowCount === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Merchant web access request not found" } });
  }

  const row = result.rows[0];
  const formattedMerchantId = `MER${String(row.id).padStart(3, '0')}`;

  // Notify the merchant
  emitToUser(`room_${formattedMerchantId}`, "web_access_update", {
    status: status.toLowerCase(),
    message: `Your Web Access request has been ${status.toLowerCase()}`
  });

  return {
    success: true,
    message: `Web access request ${status.toLowerCase()} successfully`,
    data: {
      merchantId: formattedMerchantId,
      merchantName: row.full_name,
      businessName: row.business_name,
      email: row.email,
      mobileNumber: row.mobile_number,
      role: row.role,
      webAccessStatus: row.webAccessStatus,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt
    }
  };

};

export const getTransporterDashboard = async () => {

  // Fetch all transport transactions directly from transactions table joined with users and journeys
  const txQuery = `
      SELECT 
          t.id AS debit_id,
          'TXN-TRANS-' || LPAD(t.id::text, 3, '0') AS "transactionId",
          u_cond.full_name                             AS "conductor",
          u_pass.full_name                             AS "customer",
          'Central Station' AS "boardingPoint",
          'Airport Terminal' AS "destination",
          t.amount                                 AS "tokensUsed",
          'QR Code'  AS "verification",
          CASE 
              WHEN t.status = 'SUCCESS' THEN 'Completed'
              WHEN t.status = 'FAILED' THEN 'Pending'
              ELSE 'Pending'
          END                                          AS "status",
          TO_CHAR(t.created_at, 'YYYY-MM-DD HH24:MI:SS') AS "timestamp"
      FROM transactions t
      INNER JOIN users u_pass ON t.sender_id = u_pass.id AND u_pass.role = 'customer'
      LEFT JOIN users u_cond ON t.receiver_id = u_cond.id AND u_cond.role = 'transport'
      WHERE (t.type = 'DEBIT' OR t.type = 'Transfer' OR t.type = 'TRANSPORT') 
        AND (u_cond.id IS NOT NULL OR t.status = 'FAILED')
      ORDER BY t.created_at DESC
    `;

  const txRes = await pool.query(txQuery);
  const journeys = txRes.rows.map(row => ({
    transactionId: row.transactionId,
    conductor: row.conductor || "Unknown Conductor",
    customer: row.customer || "Unknown Passenger",
    route: {
      boardingPoint: row.boardingPoint,
      destination: row.destination
    },
    tokensUsed: Number.parseFloat(row.tokensUsed),
    verification: row.verification,
    status: row.status,
    timestamp: row.timestamp
  }));

  // Calculate stats directly from the retrieved real data
  const totalTransactions = journeys.length;
  const completed = journeys.filter(j => j.status === 'Completed').length;
  const pendingVerification = journeys.filter(j => j.status === 'Pending').length;
  const tokensRedeemed = journeys
    .filter(j => j.status === 'Completed')
    .reduce((sum, j) => sum + j.tokensUsed, 0);

  const activeConductorsRes = await pool.query("SELECT COUNT(*) AS count FROM users WHERE role = 'transport'");
  const activeConductors = Number.parseInt(activeConductorsRes.rows[0].count, 10);

  const stats = {
    totalTransactions,
    completed,
    pendingVerification,
    tokensRedeemed,
    activeConductors
  };

  return {
    success: true,
    data: {
      stats,
      journeys
    }
  };


};

export const getPendingDynamicMintRequests = async () => {

  const result = await pool.query(getPendingDynamicTokenMintRequestsQuery);
  return { success: true, data: result.rows };

};

const resolveDynamicMintRequestId = async (lookupId) => {
  if (lookupId && String(lookupId).toUpperCase().startsWith("REQ-")) {
    return Number.parseInt(String(lookupId).replace(/\D/g, ""), 10);
  } else if (lookupId && (Number.isNaN(Number(lookupId)) || String(lookupId).toUpperCase().startsWith("MER"))) {
    const numericId = Number.parseInt(String(lookupId).replace(/\D/g, ""), 10);
    const lookup = await pool.query(
      `SELECT t.id FROM transactions t
         JOIN users u ON u.id = t.sender_id
         WHERE t.status = 'PENDING'
           AND t.type = 'MINT'
           AND (t.audit_metadata->>'is_dynamic_mint_request')::BOOLEAN = true
           AND (u.id = $1 OR 'MER' || LPAD(u.id::text, 3, '0') = $2)
         ORDER BY t.created_at DESC LIMIT 1`,
      [numericId, String(lookupId).toUpperCase()]
    );
    if (lookup.rows.length === 0) {
      return null;
    }
    return lookup.rows[0].id;
  }
  return Number.parseInt(lookupId, 10);
};

export const reviewDynamicMintRequest = async (body, reqParams) => {

  let requestId = reqParams.requestId || body.requestId;
  const { status, merchantId } = body; // 'approved' or 'rejected'

  if (!requestId && !merchantId) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "requestId or merchantId is required" } });
  }

  if (!status || !['approved', 'rejected'].includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Valid status (approved/rejected) is required" } });
  }

  // Resolve lookupId to latest pending dynamic request if it's a merchant identifier
  const lookupId = merchantId || requestId;
  requestId = await resolveDynamicMintRequestId(lookupId);
  if (!requestId) {
    throw Object.assign(new Error("Service Error"), {
      status: 404, details: {
        success: false,
        message: `No pending dynamic mint request found for merchant/request identifier: ${lookupId}`
      }
    });
  }

  await client.query('BEGIN');

  // Fetch the request
  const requestRes = await client.query(getDynamicTokenMintRequestByIdQuery, [requestId]);
  if (requestRes.rows.length === 0) {
    await client.query('ROLLBACK');
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Dynamic token mint request not found" } });
  }

  const request = requestRes.rows[0];
  if (request.status !== 'pending') {
    await client.query('ROLLBACK');
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: `Request has already been processed with status: ${request.status}` } });
  }

  if (status.toLowerCase() === 'approved') {
    // Commit the check transaction first to avoid pooling deadlocks
    await client.query('COMMIT');

    try {
      await MerchantToken.mintToken({
        merchantId: request.merchant_id,
        customerId: request.customer_id,
        tokenType: 'dynamic',
        tokenDenomination: request.token_denomination,
        numberOfTokens: request.number_of_tokens,
        tokenIds: [request.token_id],
        requestId: requestId
      });

      // Fetch the updated request status
      const updateRes = await pool.query(getDynamicTokenMintRequestByIdQuery, [requestId]);
      
      const message = "Dynamic token minting request approved and tokens issued successfully";
      
      // Notify the merchant via direct room
      emitToUser(`room_${request.merchant_id}`, "new_notification", {
        type: 'token_approved',
        title: 'Dynamic Mint Request Approved',
        message,
        status: 'approved'
      });
      
      // Write notification row to system_utilities
      await pool.query(`
          INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
          VALUES ('notification', $1, $2, $3, jsonb_build_object('type', $4::text, 'is_read', false))
      `, [
          request.merchant_id,
          'Dynamic Mint Request Approved',
          message,
          'token_approved'
      ]);

      return {
        success: true,
        message,
        data: updateRes.rows[0]
      };
    } catch (mintError) {
      console.error("Minting Execution during Approval Failed:", mintError);
      throw Object.assign(new Error("Service Error"), {
        status: 400, details: {
          success: false,
          message: mintError.message || "Failed to execute token minting"
        }
      });
    }
  } else {
    // Rejection path
    const updateRes = await client.query(updateDynamicTokenMintRequestStatusQuery, [requestId, 'rejected']);
    await client.query('COMMIT');

    const message = "Dynamic token minting request rejected successfully";
    
    // Notify the merchant via direct room
    emitToUser(`room_${request.merchant_id}`, "new_notification", {
      type: 'token_rejected',
      title: 'Dynamic Mint Request Rejected',
      message,
      status: 'rejected'
    });
    
    // Write notification row to system_utilities
    await pool.query(`
        INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
        VALUES ('notification', $1, $2, $3, jsonb_build_object('type', $4::text, 'is_read', false))
    `, [
        request.merchant_id,
        'Dynamic Mint Request Rejected',
        message,
        'token_rejected'
    ]);

    return {
      success: true,
      message,
      data: updateRes.rows[0]
    };
  }

};

export const getComplianceDashboard = async (query) => {

  const { search, status } = query;
  const { stats, list } = await AdminCompliance.getDashboard({ search, status });
  return {
    success: true,
    stats,
    total: list.length,
    data: list
  };

};

export const getComplianceDetails = async (reqParams) => {
  const { requestId } = reqParams;
  if (!requestId) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "requestId is required" } });
  }
  const data = await AdminCompliance.getDetails(requestId);
  if (!data) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Compliance request details not found" } });
  }
  return {
    success: true,
    data
  };
};

export const submitComplianceRequest = async (body) => {

  const data = await AdminCompliance.submitRequest(body);
  return {
    success: true,
    message: "Compliance/KYC request submitted successfully",
    data
  };

};

export const reviewComplianceRequest = async (body, reqParams) => {

  const { requestId } = reqParams;
  const { status, adminRemarks } = body;
  if (!status || !['approved', 'rejected', 'pending'].includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Status must be 'approved', 'rejected', or 'pending'" } });
  }
  const updated = await AdminCompliance.reviewRequest(requestId, { status, adminRemarks });
  return {
    success: true,
    message: `Compliance request ${status} successfully`,
    data: updated
  };

};

export const downloadComplianceDocument = async (reqParams) => {
  const { requestId } = reqParams;
  
  const { pool } = await import("../config/db.js");
  const internalId = Number.parseInt(requestId.replaceAll(/\D/g, ''), 10);
  
  if (!internalId || internalId <= 0) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Invalid request ID format" } });
  }

  const userRes = await pool.query(
    `SELECT id, full_name, email, role, verification_status, business_name, kyc_details, kyc_document, created_at FROM users WHERE id = $1`,
    [internalId]
  );

  if (userRes.rows.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "User compliance record not found" } });
  }

  const user = userRes.rows[0];

  // Gather documents to embed
  const docsToEmbed = [];
  if (user.role === 'merchant') {
    docsToEmbed.push({
      title: "National ID Document",
      path: user.kyc_document || user.kyc_details?.national_id_document
    });
    docsToEmbed.push({
      title: "Selfie Photo",
      path: user.kyc_details?.selfie_photo || user.kyc_details?.selfie
    });
    docsToEmbed.push({
      title: "Bank Passbook",
      path: user.kyc_details?.bank_passbook
    });
  } else {
    docsToEmbed.push({
      title: "Document Front",
      path: user.kyc_details?.doc_front
    });
    docsToEmbed.push({
      title: "Document Back",
      path: user.kyc_details?.doc_back
    });
    docsToEmbed.push({
      title: "Selfie Photo",
      path: user.kyc_details?.selfie
    });
  }

  const fs = await import("node:fs");
  const path = await import("node:path");

  // Helper to fetch/read image buffers
  const getImageBuffer = async (filePathOrUrl) => {
    if (!filePathOrUrl) return null;
    
    if (filePathOrUrl.startsWith("http://") || filePathOrUrl.startsWith("https://")) {
      try {
        const response = await fetch(filePathOrUrl);
        if (!response.ok) throw new Error(`Failed to fetch image: ${response.statusText}`);
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer);
      } catch (err) {
        console.error(`Error fetching remote image ${filePathOrUrl}:`, err);
        return null;
      }
    } else {
      const relativePath = filePathOrUrl.startsWith("/") ? filePathOrUrl.slice(1) : filePathOrUrl;
      const absolutePath = path.resolve(relativePath);
      try {
        if (fs.existsSync(absolutePath)) {
          return fs.readFileSync(absolutePath);
        }
        console.error(`Local file does not exist: ${absolutePath}`);
        return null;
      } catch (err) {
        console.error(`Error reading local file ${absolutePath}:`, err);
        return null;
      }
    }
  };

  // Find all valid documents
  const validDocs = [];
  for (const doc of docsToEmbed) {
    if (doc.path) {
      const buffer = await getImageBuffer(doc.path);
      if (buffer) {
        validDocs.push({ title: doc.title, buffer });
      }
    }
  }

  if (validDocs.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "No document files found for this request" } });
  }

  // Generate PDF via PDFKit
  const PDFDocument = (await import("pdfkit")).default;
  const doc = new PDFDocument({ margin: 40, size: 'A4' });

  // Ensure output folder exists
  const tempDir = path.resolve("uploads/kyc");
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const tempFileName = `temp_compliance_${requestId}_${Date.now()}.pdf`;
  const tempPdfPath = path.join(tempDir, tempFileName);
  
  const stream = fs.createWriteStream(tempPdfPath);
  doc.pipe(stream);

  // Cover Page
  // Top header block
  doc.rect(0, 0, 595.28, 120).fill("#1A365D");
  doc.fillColor("#FFFFFF")
     .fontSize(24)
     .text("PETRO-COIN", 40, 35, { characterSpacing: 1.5 })
     .fontSize(10)
     .text("COMPLIANCE & KYC DEPARTMENT", 40, 70, { characterSpacing: 1 });

  // Title
  doc.fillColor("#1A365D")
     .fontSize(22)
     .text("KYC Verification Dossier", 40, 160, { underline: true });
  
  doc.moveDown(0.5);
  doc.fillColor("#4A5568")
     .fontSize(10)
     .text(`Generated on: ${new Date().toLocaleString()}`);

  // Divider line
  doc.moveTo(40, 200).lineTo(555, 200).strokeColor("#CBD5E1").lineWidth(1).stroke();

  // Metadata Grid
  let y = 220;
  const drawRow = (label, value) => {
    doc.fillColor("#4A5568").fontSize(11).text(label, 40, y);
    doc.fillColor("#1A202C").fontSize(11).text(value || "N/A", 180, y);
    y += 24;
  };

  drawRow("Request ID:", requestId);
  drawRow("Entity Name:", user.full_name);
  drawRow("Email Address:", user.email);
  drawRow("Role / User Type:", user.role ? user.role.toUpperCase() : "N/A");
  drawRow("Status:", user.verification_status ? user.verification_status.toUpperCase() : "PENDING");
  if (user.role === "merchant" && user.business_name) {
    drawRow("Business Name:", user.business_name);
  }

  doc.moveTo(40, y + 10).lineTo(555, y + 10).strokeColor("#CBD5E1").lineWidth(1).stroke();

  // Confidentiality disclaimer
  doc.fillColor("#718096")
     .fontSize(9)
     .text("CONFIDENTIALITY NOTICE: This document contains proprietary personal data and credentials. " +
           "Access is restricted to authorized administrative personnel only.", 40, 720, { width: 515, align: "center" });

  // Add pages for images
  for (const item of validDocs) {
    doc.addPage();
    // Page header banner
    doc.rect(0, 0, 595.28, 45).fill("#1A365D");
    doc.fillColor("#FFFFFF")
       .fontSize(14)
       .text(item.title, 40, 15);

    // Embed image
    try {
      doc.image(item.buffer, 40, 80, { fit: [515, 650], align: 'center', valign: 'center' });
    } catch (imageErr) {
      console.error(`Failed to embed image for ${item.title}:`, imageErr);
      doc.fillColor("#E53E3E")
         .fontSize(12)
         .text(`Error: Could not render the image file for ${item.title}.`, 40, 100);
    }
  }

  doc.end();

  // Wait for stream to finish writing
  await new Promise((resolve, reject) => {
    stream.on("finish", resolve);
    stream.on("error", reject);
  });

  return { filePath: tempPdfPath, isTemporary: true, fileName: `compliance_${requestId}.pdf` };
};

export const getReportsAnalytics = async () => {

  const data = await AdminAnalytics.getReportsAnalytics();
  return {
    success: true,
    message: "Reports and analytics data fetched successfully",
    data
  };

};

export const getSystemSettings = async () => {

  const settings = await AdminSettings.getSettings();
  return {
    success: true,
    message: "System settings fetched successfully",
    data: settings
  };

};

export const updateSystemSettings = async (body) => {

  const updated = await AdminSettings.updateSettings(body);
  return {
    success: true,
    message: "System settings updated successfully",
    data: updated
  };

};

export const getSettingsFaqs = async () => {

  const faqs = await AdminSettings.getFaqs();
  return {
    success: true,
    message: "FAQs fetched successfully",
    data: faqs
  };

};

export const changeAdminPassword = async (adminId, body) => {

  const { currentPassword, newPassword, confirmPassword, current_password, new_password, confirm_password } = body;

  const curr = currentPassword || current_password;
  const next = newPassword || new_password;
  const conf = confirmPassword || confirm_password;

  if (!curr || !next || !conf) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: "currentPassword, newPassword, and confirmPassword are required"
      }
    });
  }

  if (next !== conf) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "New passwords do not match" } });
  }

  if (next.length < 6) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "New password must be at least 6 characters" } });
  }

  const user = await User.findById(adminId);
  if (!user) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Admin user not found" } });
  }

  const isMatch = await comparePassword(curr, user.password);
  if (!isMatch) {
    throw Object.assign(new Error("Service Error"), { status: 401, details: { success: false, message: "Current password is incorrect" } });
  }

  const hashedPassword = await hashPassword(next);
  await User.changePassword(adminId, hashedPassword);

  return { success: true, message: "Password updated successfully" };

};

export const getSettingsDocumentation = async () => {

  const settings = await AdminSettings.getSettings();
  const docUrl = settings.documentation_url || 'https://docs.petrocoin.com/admin-guide';

  const guides = [
    {
      title: "Admin Dashboard Overview",
      category: "General Overview",
      url: `${docUrl}/overview`
    },
    {
      title: "Merchant Approvals & KYC Verification",
      category: "Merchants",
      url: `${docUrl}/kyc`
    },
    {
      title: "Token Minting & Compliance Audits",
      category: "Compliance",
      url: `${docUrl}/compliance`
    },
    {
      title: "Configuring Security, 2FA, and System Alerts",
      category: "System Settings",
      url: `${docUrl}/security`
    }
  ];

  return {
    success: true,
    message: "Documentation settings and guides fetched successfully",
    data: {
      documentation_url: docUrl,
      guides
    }
  };

};

export const getSettingsSupport = async (adminId) => {

  const settings = await AdminSettings.getSettings();


  const contact = {
    support_email: settings.support_email || 'support@petrocoin.com',
    support_phone: settings.support_phone || '+1 (800) 555-0199',
    support_hours: settings.support_hours || '24/7 Support Desk',
    support_portal: settings.support_portal || 'https://support.petrocoin.com'
  };

  const tickets = await AdminSettings.getSupportTickets(adminId);

  return {
    success: true,
    message: "Support center details and ticket history fetched successfully",
    data: {
      contact,
      tickets
    }
  };

};

export const submitSupportTicket = async (adminId, body) => {

  const { subject, description, category, priority } = body;


  if (!subject || !description) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: "subject and description are required"
      }
    });
  }

  const ticket = await AdminSettings.createSupportTicket(adminId, {
    subject,
    description,
    category,
    priority
  });

  return {
    success: true,
    message: "Support ticket submitted successfully",
    data: ticket
  };

};

export const getOutletRequests = async (query) => {

  const status = query.status; // e.g., 'pending', 'approved', 'rejected'

  let sqlQuery = `
      SELECT 
        o.id AS "outletId",
        'OUT' || LPAD(o.id::text, 3, '0') AS "requestId",
        'Merchant' AS "entityType",
        'MER' || LPAD(m.id::text, 3, '0') AS "merchantId",
        COALESCE(m.business_name, m.full_name) AS "merchantName",
        m.email AS "merchantEmail",
        o.full_name AS "outletName",
        o.location AS "location",
        o.email AS "outletEmail",
        o.extra_profile->>'manager' AS "manager",
        o.extra_profile->>'contactNumber' AS "contactNumber",
        o.extra_profile->>'settlement' AS "settlement",
        INITCAP(o.verification_status) AS "status",
        TO_CHAR(o.created_at, 'YYYY-MM-DD') AS "submitted",
        TO_CHAR(o.created_at, 'DD/MM/YYYY HH12:MI AM') AS "submittedAt",
        TO_CHAR(o.updated_at, 'DD/MM/YYYY HH12:MI AM') AS "reviewedAt"
      FROM users o
      JOIN users m ON o.parent_id = m.id
      WHERE o.role = 'merchant_outlet'
    `;

  const params = [];
  if (status) {
    params.push(status);
    sqlQuery += ` AND LOWER(o.verification_status) = LOWER($1) `;
  }

  sqlQuery += ` ORDER BY o.created_at DESC;`;

  const result = await pool.query(sqlQuery, params);

  return {
    success: true,
    data: result.rows
  };


};

export const reviewOutletRequest = async (body, reqParams) => {

  const { outletId } = reqParams;
  const { status } = body; // status: 'approved' or 'rejected'

  if (!status || !['approved', 'rejected'].includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Invalid status. Must be 'approved' or 'rejected'" } });
  }

  // Extract numeric ID if prefixed with 'OUT'
  let numericId = outletId;
  if (typeof outletId === 'string' && outletId.toUpperCase().startsWith('OUT')) {
    numericId = Number.parseInt(outletId.toUpperCase().replace('OUT', ''), 10);
  }

  // Set 'active' if approved, so they can log in. Otherwise 'blocked' or 'rejected'.
  const targetStatus = status.toLowerCase() === 'approved' ? 'active' : 'blocked';

  const updateQuery = `
      UPDATE users
      SET 
        verification_status = $1,
        status = $2,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $3 AND role = 'merchant_outlet'
      RETURNING id, full_name, email, location, extra_profile, verification_status, status;
    `;

  const result = await pool.query(updateQuery, [status.toLowerCase(), targetStatus, numericId]);

  if (result.rows.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Outlet request not found" } });
  }

  const outletData = result.rows[0];

  // If approved, create the corresponding Fuel Station so it shows up in Fuel Admin
  if (status.toLowerCase() === 'approved') {
    const stationId = `STN-OUT-${outletData.id}`;
    const managerName = outletData.extra_profile?.manager || null;
    const phoneNumber = outletData.extra_profile?.contactNumber || null;
    const email = outletData.email || null;

    const insertStationQuery = `
        INSERT INTO fuel_stations (station_id, station_name, location, phone_number, email, manager_name, status)
        VALUES ($1, $2, $3, $4, $5, $6, 'active')
        ON CONFLICT (station_id) DO UPDATE 
        SET status = 'active', updated_at = CURRENT_TIMESTAMP;
      `;

    await pool.query(insertStationQuery, [
      stationId,
      outletData.full_name || 'Outlet Station',
      outletData.location || null,
      phoneNumber,
      email,
      managerName
    ]);

    // Update the user's station_id mapping
    await pool.query(`UPDATE users SET station_id = $1 WHERE id = $2`, [stationId, outletData.id]);
  }

  return {
    success: true,
    message: `Outlet request ${status.toLowerCase()} successfully`,
    data: outletData
  };

};

export const getAdminStationsList = async (query) => {

  const { search, status } = query;
  const result = await pool.query(getAdminStationsListQuery, [search || null, status || null]);

  // Fetch dashboard top stats to include alongside the list
  const dashboardStats = await FuelAdminDashboard.getDashboardData();

  return {
    success: true,
    data: {
      totalAdmin: dashboardStats.totalAdmin,
      totalOutlets: dashboardStats.totalOutlets,
      todaysTransactions: dashboardStats.todaysTransactions,
      total: result.rowCount,
      stations: result.rows
    }
  };

};

export const getAdminManagedOutlets = async (query) => {

  const { search, status } = query;
  const result = await pool.query(getAdminStationsListQuery, [search || null, status || null]);

  return {
    success: true,
    data: {
      total: result.rowCount,
      stations: result.rows
    }
  };

};

export const getAdminStationDetails = async (params) => {
  const { stationId } = params;

  // 1. Resolve Station Info (from fuel_stations, left join users if exists)
  const result = await pool.query(`
      SELECT 
          u.id as "userId",
          COALESCE(f.station_id, u.station_id) as "stationId",
          COALESCE(f.station_name, u.full_name) as "stationName",
          COALESCE(f.current_fuel, 0) as "fuelAvailable",
          COALESCE(NULLIF(f.fuel_capacity, 0), 50000) as "capacityFuel",
          COALESCE(f.operating_hours, '24/7') as "operatingHours",
          COALESCE(u.status, f.status, 'active') as "stationStatus",
          COALESCE(f.manager_name, u.extra_profile->>'manager', u.full_name, 'N/A') as "admin",
          TO_CHAR(COALESCE(u.updated_at, f.updated_at, CURRENT_TIMESTAMP), 'YYYY-MM-DD HH24:MI:SS') as "lastActivity",
          COALESCE(f.street_address, u.address, f.location) as "address",
          COALESCE(f.phone_number, u.mobile_number, 'N/A') as "phone",
          COALESCE(f.email, u.email, 'N/A') as "email"
      FROM fuel_stations f
      LEFT JOIN users u ON u.station_id = f.station_id OR LOWER(TRIM(u.full_name)) = LOWER(TRIM(f.station_name))
      WHERE COALESCE(LOWER(TRIM(f.station_id)), '') = LOWER(TRIM($1))
      LIMIT 1
    `, [stationId]);

  const stationInfo = result.rows[0];
  if (!stationInfo) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Station not found" } });
  }

  // 2. Fetch Token Activity & Transactions (if userId exists)
  let tokenActivity = [];
  let transactionsList = [];
  let totalRevenueToday = "$0.00";
  let tokensBurnedToday = "0";
  let inventory = {
    overview: { totalAvailableFuel: "0L", redeemedThisMonth: "0L", reservedFuel: "0L" },
    outletsInventory: []
  };

  if (stationInfo.userId) {
    // Token Activity array (Original UI)
    const tokenActivityRes = await pool.query(`
          SELECT 
            COALESCE(audit_metadata->>'transaction_id', 'TXN' || LPAD(id::text, 4, '0')) AS "txId",
            CASE 
              WHEN type IN ('REDEEM', 'REDEEMPTION') THEN 'Redemption'
              ELSE type 
            END AS "type",
            (SELECT full_name FROM users WHERE id = transactions.receiver_id) AS "outlet",
            amount || ' tokens' AS "amount",
            COALESCE(audit_metadata->>'fuel_equivalent', '0') || 'L' AS "fuel",
            TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI') AS "time",
            CASE 
              WHEN status = 'SUCCESS' THEN 'Completed' 
              WHEN status = 'PENDING' THEN 'Pending'
              ELSE status 
            END AS "status"
          FROM transactions 
          WHERE (sender_id = $1 OR receiver_id = $1) AND type IN ('REDEEM', 'REDEEMPTION')
          ORDER BY created_at DESC LIMIT 50
        `, [stationInfo.userId]);
    tokenActivity = tokenActivityRes.rows;

    // Transactions array (New UI)
    const transactionsRes = await pool.query(`
          SELECT 
            COALESCE(audit_metadata->>'transaction_id', 'TXN' || LPAD(id::text, 4, '0')) AS "txId",
            (SELECT full_name FROM users WHERE id = transactions.sender_id) AS "customer",
            (SELECT full_name FROM users WHERE id = transactions.receiver_id) AS "outlet",
            CASE 
              WHEN type IN ('REDEEM', 'REDEEMPTION') THEN 'Redemption'
              ELSE type 
            END AS "type",
            COALESCE(audit_metadata->>'fuel_equivalent', '0') || 'L' AS "fuel",
            amount::numeric AS "tokens",
            '$' || TO_CHAR(amount * 0.13, 'FM999999999.00') AS "amount",
            TO_CHAR(created_at, 'YYYY-MM-DD HH24:MI:SS') AS "time",
            CASE 
              WHEN status = 'SUCCESS' THEN 'Completed' 
              WHEN status = 'PENDING' THEN 'Pending'
              ELSE status 
            END AS "status"
          FROM transactions 
          WHERE (sender_id = $1 OR receiver_id = $1) AND type IN ('REDEEM', 'REDEEMPTION')
          ORDER BY created_at DESC LIMIT 50
        `, [stationInfo.userId]);
    transactionsList = transactionsRes.rows;

    // Today's Stats
    const statsRes = await pool.query(`
          SELECT 
            COALESCE(SUM(amount), 0) AS "tokensBurned",
            COALESCE(SUM(amount * 0.13), 0) AS "fiatRevenue"
          FROM transactions
          WHERE (sender_id = $1 OR receiver_id = $1) 
            AND type IN ('REDEEM', 'REDEEMPTION') 
            AND status = 'SUCCESS'
            AND DATE(created_at) = CURRENT_DATE
        `, [stationInfo.userId]);

    if (statsRes.rows.length > 0) {
      tokensBurnedToday = Number(statsRes.rows[0].tokensBurned).toLocaleString();
      totalRevenueToday = "$" + Number(statsRes.rows[0].fiatRevenue).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    // Inventory Data (Overview and Outlets Breakdown)
    const inventoryRes = await pool.query(`
          WITH station_group AS (
            SELECT id, COALESCE(full_name, station_name, 'Unknown Station') AS name, station_id, parent_id
            FROM users 
            WHERE id = $1 OR parent_id = $1
          )
          SELECT 
            sg.id AS "userId",
            sg.name AS "name",
            COALESCE(f.current_fuel, 0) AS "available",
            (
              SELECT COALESCE(SUM(amount), 0)
              FROM transactions t
              WHERE t.receiver_id = sg.id AND t.type IN ('REDEEM', 'REDEEMPTION') AND t.status = 'SUCCESS' AND DATE(t.created_at) = CURRENT_DATE
            ) AS "redeemedToday",
            (
              SELECT COALESCE(SUM(amount), 0)
              FROM transactions t
              WHERE t.receiver_id = sg.id AND t.type IN ('REDEEM', 'REDEEMPTION') AND t.status = 'SUCCESS' AND DATE_TRUNC('month', t.created_at) = DATE_TRUNC('month', CURRENT_DATE)
            ) AS "redeemedThisMonth",
            -- Mock reserved logic: 10% of available fuel for demo purposes if not specified
            COALESCE(f.current_fuel, 0) * 0.10 AS "reserved"
          FROM station_group sg
          LEFT JOIN fuel_stations f ON f.station_id = sg.station_id OR LOWER(TRIM(f.station_name)) = LOWER(TRIM(sg.name))
          ORDER BY (sg.id = $1) DESC, sg.id ASC
        `, [stationInfo.userId]);

    const groupData = inventoryRes.rows;

    let totalAvailableFuel = 0;
    let totalRedeemedThisMonth = 0;
    let totalReservedFuel = 0;

    const outletsInventory = groupData.map(item => {
      const avail = Number(item.available);
      const redMonth = Number(item.redeemedThisMonth);
      const redToday = Number(item.redeemedToday);
      const resrv = Number(item.reserved);

      totalAvailableFuel += avail;
      totalRedeemedThisMonth += redMonth;
      totalReservedFuel += resrv;

      return {
        name: item.name,
        available: `${avail.toLocaleString()}L`,
        redeemedToday: `${redToday.toLocaleString()}L`,
        reserved: `${resrv.toLocaleString()}L`
      };
    });

    inventory = {
      overview: {
        totalAvailableFuel: `${totalAvailableFuel.toLocaleString()}L`,
        redeemedThisMonth: `${totalRedeemedThisMonth.toLocaleString()}L`,
        reservedFuel: `${totalReservedFuel.toLocaleString()}L`
      },
      outletsInventory
    };
  }

  // Format numbers
  const available = Number.parseFloat(stationInfo.fuelAvailable).toLocaleString();
  const capacity = Number.parseFloat(stationInfo.capacityFuel).toLocaleString();

  return {
    success: true,
    data: {
      stationId: stationInfo.stationId,
      stationName: stationInfo.stationName,
      fuelAvailable: `${available}L / ${capacity}L`,
      capacityFuel: `${capacity}L`,
      operatingHours: stationInfo.operatingHours,
      stationStatus: stationInfo.stationStatus,
      admin: stationInfo.admin,
      lastActivity: stationInfo.lastActivity,
      locationInformation: {
        address: stationInfo.address,
        phone: stationInfo.phone,
        email: stationInfo.email
      },
      totalRevenueToday,
      tokensBurnedToday,
      tokenActivity,
      transactions: transactionsList,
      inventory
    }
  };
};

export const createAdminStation = async (body) => {

  const { stationLegalName, physicalLocation, internalStationId, officialContactNumber, stationManagerName, detailedAddress } = body;

  if (!stationLegalName || !internalStationId || !physicalLocation) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "stationLegalName, internalStationId, and physicalLocation are required" } });
  }

  // Check duplicate
  const checkDuplicate = await pool.query('SELECT id FROM fuel_stations WHERE station_id = $1', [internalStationId]);
  if (checkDuplicate.rows.length > 0) {
    throw Object.assign(new Error("Service Error"), { status: 409, details: { success: false, message: "Station ID already exists" } });
  }

  const result = await pool.query(insertAdminDFSStationQuery, [
    internalStationId, stationLegalName, physicalLocation, officialContactNumber || null, stationManagerName || null, detailedAddress || null
  ]);

  return {
    success: true,
    message: "Station creation request submitted for Super Admin approval",
    data: result.rows[0]
  };

};

export const createSuperAdminOutlet = async (body) => {
  const { outletName, email, password, location, outletManager, contactNumber } = body;

  if (!outletName || !email || !password || !location || !outletManager || !contactNumber) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "All fields are required" } });
  }

  // Check if user already exists
  const checkEmail = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (checkEmail.rows.length > 0) {
    throw Object.assign(new Error("Service Error"), { status: 409, details: { success: false, message: "Email already in use" } });
  }

  const hashedPassword = await hashPassword(password);

  // Insert into users as merchant
  const insertUserQuery = `
    INSERT INTO users (full_name, business_name, email, mobile_number, location, password, role, status, verification_status)
    VALUES ($1, $2, $3, $4, $5, $6, 'merchant', 'active', 'approved')
    RETURNING id, full_name, business_name, email, mobile_number, location, role, status
  `;
  
  const userResult = await pool.query(insertUserQuery, [
    outletManager, outletName, email, contactNumber, location, hashedPassword
  ]);

  return {
    success: true,
    message: "Merchant account created successfully",
    data: {
      user: {
        id: userResult.rows[0].id,
        merchantId: 'MER' + String(userResult.rows[0].id).padStart(3, '0'),
        businessName: userResult.rows[0].business_name,
        managerName: userResult.rows[0].full_name,
        email: userResult.rows[0].email,
        contactNumber: userResult.rows[0].mobile_number,
        location: userResult.rows[0].location,
        role: userResult.rows[0].role,
        status: userResult.rows[0].status
      }
    }
  };
};

export const getStationAnalytics = async (query, reqParams) => {

  const { stationId } = reqParams;
  const period = Number.parseInt(query.period, 10) || 7;

  const [headerResult, revenueResult, fuelTypeResult, pumpResult, peaksResult] = await Promise.all([
    pool.query(getStationAnalyticsHeaderQuery, [stationId, period]),
    pool.query(getStationRevenueTrendsQuery, [stationId, period]),
    pool.query(getStationFuelTypeQuery, [stationId]),
    pool.query(getStationPumpEfficiencyQuery, [stationId]),
    pool.query(getStationPerformancePeaksQuery, [stationId])
  ]);

  if (headerResult.rows.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Station not found" } });
  }

  const header = headerResult.rows[0];

  return {
    success: true,
    data: {
      stationId: header.station_id,
      stationName: header.station_name,
      status: header.status,
      location: header.location,
      period,
      metricCards: {
        weeklyRevenue: Number(header.weeklyRevenue) || 0,
        tokensRedeemed: Number(header.tokensRedeemed) || 0,
        avgFillingTime: Number(header.avgFillingTime) || 0,
        customerSatisfaction: Number(header.customerSatisfaction) || 0,
      },
      revenueTrends: revenueResult.rows.map(r => ({ ...r, revenue: Number(r.revenue), tokens: Number(r.tokens) })),
      fuelTypeDistribution: fuelTypeResult.rows.map(r => ({ ...r, count: Number(r.count), percentage: Number(r.percentage) })),
      pumpEfficiency: pumpResult.rows.map((r, idx) => ({
        pump: `Pump ${idx + 1}`,
        efficiency: 100 - (Number(r.avgFillTime || 0) * 5) // Mock efficiency calculation
      })),
      performancePeaks: peaksResult.rows
    }
  };

};

export const exportStationReport = async (query, reqParams) => {

  const { stationId } = reqParams;
  const period = Number.parseInt(query.period, 10) || 7;
  const format = query.format || 'csv';

  const result = await pool.query(`
      SELECT
        TO_CHAR(t.created_at, 'YYYY-MM-DD HH24:MI:SS') AS date,
        t.amount as "Revenue (₹)",
        1 as "Tokens",
        COALESCE(t.audit_metadata->>'fuel_type', 'Petrol') AS "Fuel Type",
        t.filling_time_minutes AS "Avg Filling Time (min)",
        t.customer_rating AS "Customer Rating"
      FROM transactions t
      JOIN users u ON u.id = t.receiver_id
      WHERE LOWER(TRIM(u.station_id)) = LOWER(TRIM($1))
        AND u.role = 'fuel' AND t.type = 'REDEEM'
        AND t.created_at >= NOW() - ($2::int || ' days')::interval
      ORDER BY t.created_at DESC;
    `, [stationId, period]);

  const records = result.rows;

  if (format.toLowerCase() === 'json') {
    return {
      success: true,
      isFile: true,
      contentType: 'application/json',
      fileName: `${stationId}-report-${new Date().toISOString().split('T')[0]}.json`,
      fileData: JSON.stringify(records)
    };
  } else {
    // Default to CSV
    let csvData = 'Date,Revenue (₹),Tokens,Fuel Type,Avg Filling Time (min),Customer Rating\n';
    records.forEach(row => {
      csvData += `"${row.date}","${row['Revenue (₹)'] || 0}","${row['Tokens']}","${row['Fuel Type']}","${row['Avg Filling Time (min)'] || ''}","${row['Customer Rating'] || ''}"\n`;
    });
    
    return {
      success: true,
      isFile: true,
      contentType: 'text/csv',
      fileName: `${stationId}-report-${new Date().toISOString().split('T')[0]}.csv`,
      fileData: csvData
    };
  }

};

export const reviewAdminStation = async (body, reqParams) => {

  const { stationId } = reqParams;
  const { status } = body;

  if (!['active', 'rejected'].includes(status)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Invalid status. Must be 'active' or 'rejected'." } });
  }

  const result = await pool.query(reviewAdminStationQuery, [status, stationId]);

  if (result.rows.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Station not found" } });
  }

  // Update associated user's web access and status
  if (status === 'active') {
    await pool.query(`UPDATE users SET status = 'active', web_access_status = 'approved' WHERE role = 'fuel' AND LOWER(TRIM(station_id)) = LOWER(TRIM($1))`, [stationId]);
  } else if (status === 'rejected') {
    await pool.query(`UPDATE users SET status = 'rejected', web_access_status = 'rejected' WHERE role = 'fuel' AND LOWER(TRIM(station_id)) = LOWER(TRIM($1))`, [stationId]);
  }

  return {
    success: true,
    message: `Station successfully ${status === 'active' ? 'approved' : 'rejected'}.`,
    data: {
      stationId: result.rows[0].station_id,
      status: result.rows[0].status
    }
  };

};

export const getAdminInventory = async (query) => {

  const search = query.search || null;

  const [statsResult, stationsResult] = await Promise.all([
    pool.query(getAdminInventoryStatsQuery),
    pool.query(getAdminInventoryStationsQuery, [search])
  ]);

  const stats = statsResult.rows[0];
  const stations = stationsResult.rows.map(station => {
    const fuelBalance = Number(station.fuel_balance) || 0;
    const fuelCapacity = Number(station.fuel_capacity) || 25000;
    const fillPercentage = (fuelBalance / fuelCapacity) * 100;
    const status = fillPercentage > 20 ? 'HEALTHY' : 'LOW';

    // Calculate estimated supply remaining (mock logic: assuming network avg daily consumption)
    const dailyCons = Number(stats.daily_consumption) || 1000;
    const avgHourlyCons = dailyCons / 24 || 42;
    const supplyRemainingHours = Math.floor(fuelBalance / avgHourlyCons);

    return {
      stationId: station.station_id,
      stationName: station.station_name,
      location: station.location,
      fuelBalance,
      fuelCapacity,
      fillPercentage: fillPercentage.toFixed(1),
      supplyRemainingHours,
      status,
      tokensRedeemed: Number(station.tokens_redeemed) || 0,
      lastRestockDate: station.last_restock_date,
      daysSinceRestock: Number(station.days_since_restock) || 0
    };
  });

  const totalFuelBalance = Number(stats.total_fuel_balance) || 0;
  const totalCapacity = Number(stats.total_capacity) || 1;
  const overallFillPercentage = (totalFuelBalance / totalCapacity) * 100;

  return {
    success: true,
    data: {
      summary: {
        totalFuelBalance,
        totalCapacity,
        overallFillPercentage: overallFillPercentage.toFixed(1),
        totalTokensRedeemed: Number(stats.total_tokens_redeemed) || 0,
        dailyConsumption: Number(stats.daily_consumption) || 0
      },
      stations
    }
  };

};

export const getFuelSettlements = async (query) => {

  const search = query.search || null;

  const [statsResult, listResult] = await Promise.all([
    pool.query(getSettlementStatsQuery),
    pool.query(getSettlementListQuery, [search])
  ]);

  const stats = statsResult.rows[0];

  const settlements = listResult.rows.map(row => ({
    settlementId: row.settlement_id,
    stationName: row.station_name || 'N/A',
    dfsId: row.dfs_id || 'N/A',
    periodDescription: row.period_description,
    amount: Number(row.amount) || 0,
    status: row.status,
    date: row.date
  }));

  return {
    success: true,
    data: {
      summary: {
        totalSettled: Number(stats.total_settled) || 0,
        pendingSettlements: Number(stats.pending_settlements) || 0,
        totalTransactions: Number(stats.total_transactions) || 0
      },
      settlements
    }
  };

};

export const createFuelSettlement = async (body) => {

  const {
    stationId,         // fuel_stations.station_id (e.g. "STN020")
    periodDescription, // "Dec 2023 - 2nd half"
    amount,            // net payout amount
    status = 'pending' // 'processed' | 'pending' | 'review'
  } = body;

  if (!stationId || !periodDescription || !amount) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: "stationId, periodDescription, and amount are required"
      }
    });
  }

  // Validate status
  const validStatuses = ['processed', 'pending', 'review'];
  if (!validStatuses.includes(status.toLowerCase())) {
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: "Invalid status. Must be 'processed', 'pending', or 'review'"
      }
    });
  }

  // Get the internal numeric id of the fuel station (entity_id in settlements is integer)
  const stationCheck = await pool.query(
    `SELECT id FROM fuel_stations WHERE station_id = $1`,
    [stationId]
  );

  if (stationCheck.rows.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Fuel station not found" } });
  }

  const entityId = stationCheck.rows[0].id;

  const result = await pool.query(`
      INSERT INTO settlements (entity_id, entity_type, total_revenue, successful_transactions, net_payout, status, settlement_date, period_description)
      VALUES ($1, 'fuel_station', $2, 0, $3, $4, CURRENT_DATE, $5)
      RETURNING 
        id,
        COALESCE(settlement_ref, 'SET-' || LPAD(id::text, 4, '0')) AS settlement_id,
        net_payout AS amount,
        status,
        TO_CHAR(settlement_date, 'YYYY-MM-DD') AS date,
        period_description
    `, [entityId, amount, amount, status.toLowerCase(), periodDescription]);

  return {
    success: true,
    message: "Settlement created successfully",
    data: result.rows[0]
  };


};

const formatTimeAgo = (hoursAgo) => {
  if (hoursAgo === null || hoursAgo === undefined) return "Just now";
  const hours = Number(hoursAgo);
  if (hours < 1) {
    const mins = Math.floor(hours * 60);
    return mins > 0 ? `${mins} mins ago` : "Just now";
  }
  if (hours < 24) return `${Math.floor(hours)} hours ago`;
  const days = Math.floor(hours / 24);
  return `${days} days ago`;
};

export const getAdminTransactions = async (query) => {

  const search = query.search || null;   // txn_001 or tx_hash
  const stationId = query.stationId || null;   // STN020 or station name

  const [statsResult, listResult] = await Promise.all([
    pool.query(getAdminTransactionStatsQuery),
    pool.query(getAdminTransactionListQuery, [search, stationId])
  ]);

  const stats = statsResult.rows[0];

  const transactions = listResult.rows.map(row => ({
    id: row.id,
    txnId: row.txn_id,
    type: row.type === 'REDEEM' || row.type === 'BURN' ? 'Burn' : row.type,
    amount: Number(row.amount) || 0,
    tokens: Number(row.amount) || 0,
    fuelLiters: row.fuel_liters === null ? null : Number(row.fuel_liters),
    status: row.status || 'SUCCESS',
    stationName: row.outlet || 'N/A',
    customerName: row.customer_name || 'N/A',
    outlet: row.outlet || 'N/A',
    stationId: row.station_id || 'N/A',
    txHash: row.tx_hash || null,
    createdAt: row.created_at,
    timeAgo: formatTimeAgo(row.hours_ago),
    receiverRole: row.receiver_role || null
  }));

  return {
    success: true,
    data: {
      summary: {
        totalTransactions: Number(stats.total_transactions) || 0,
        totalRevenue: Number(stats.total_revenue) || 0,
        totalTokensBurned: Number(stats.total_tokens_burned) || 0,
        totalFuelBalance: Number(stats.total_fuel_balance) || 0
      },
      transactions
    }
  };

};

// ── Merchant Admin Dashboard (Super Admin) ──────────────────────────────────
export const getMerchantAdminDashboard = async (query) => {
  return await AdminMerchant.getAdminDashboardData(query);
};

export const getMerchantDetails = async (merchantId) => {
  return await AdminMerchant.getMerchantDetails(merchantId);
};

export const addMerchantOutlet = async (merchantId, body) => {
  return await AdminMerchant.addMerchantOutlet(merchantId, body);
};

export const reviewMinting = async (mintId, body) => {
  return await AdminMerchant.reviewMinting(mintId, body);
};

// ─────────────────────────────────────────────────────────────────────────────
// COMMON SEARCH API
// GET /api/admin/search?q=keyword&resource=transactions|customers|merchants|transporters|stations
// ─────────────────────────────────────────────────────────────────────────────
export const commonSearch = async ({ q = '', resource = 'transactions', page = 1, limit = 20 }) => {
  if (!q.trim()) {
    throw Object.assign(new Error("Service Error"), {
      status: 400,
      details: { success: false, message: "Search keyword 'q' is required" }
    });
  }

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const keyword = `%${q.trim()}%`;

  let rows = [];

  if (resource === 'transactions') {
    const result = await pool.query(`
      SELECT
        'TXN' || LPAD(t.id::text, 3, '0') AS "txnId",
        t.id AS "rawId",
        t.type,
        t.status,
        t.amount,
        u_from.full_name AS "customerName",
        u_to.full_name AS "stationName",
        t.created_at AS "createdAt"
      FROM transactions t
      LEFT JOIN users u_from ON u_from.id = t.sender_id
      LEFT JOIN users u_to ON u_to.id = t.receiver_id
      WHERE
        ('TXN' || LPAD(t.id::text, 3, '0')) ILIKE $1
        OR t.status::text ILIKE $1
        OR t.type::text ILIKE $1
        OR u_from.full_name ILIKE $1
        OR u_to.full_name ILIKE $1
      ORDER BY t.created_at DESC
      LIMIT $2 OFFSET $3
    `, [keyword, parseInt(limit), offset]);
    rows = result.rows;

  } else if (resource === 'customers') {
    const result = await pool.query(`
      SELECT
        u.id,
        COALESCE(u.customer_id, 'CUST-' || LPAD(u.id::text, 4, '0')) AS "customerId",
        u.full_name AS "name",
        u.email,
        u.mobile_number AS "mobile",
        u.status,
        u.verification_status AS "kycStatus",
        u.created_at AS "createdAt"
      FROM users u
      WHERE u.role = 'customer'
        AND (
          u.full_name ILIKE $1
          OR u.email ILIKE $1
          OR u.mobile_number ILIKE $1
          OR u.customer_id ILIKE $1
          OR u.status::text ILIKE $1
        )
      ORDER BY u.created_at DESC
      LIMIT $2 OFFSET $3
    `, [keyword, parseInt(limit), offset]);
    rows = result.rows;

  } else if (resource === 'merchants') {
    const result = await pool.query(`
      SELECT
        u.id,
        COALESCE(u.merchant_id, 'MRCH-' || LPAD(u.id::text, 4, '0')) AS "merchantId",
        u.full_name AS "name",
        u.business_name AS "businessName",
        u.email,
        u.mobile_number AS "mobile",
        u.status,
        u.created_at AS "createdAt"
      FROM users u
      WHERE u.role = 'merchant'
        AND (
          u.full_name ILIKE $1
          OR u.email ILIKE $1
          OR u.business_name ILIKE $1
          OR u.merchant_id ILIKE $1
          OR u.mobile_number ILIKE $1
        )
      ORDER BY u.created_at DESC
      LIMIT $2 OFFSET $3
    `, [keyword, parseInt(limit), offset]);
    rows = result.rows;

  } else if (resource === 'transporters') {
    const result = await pool.query(`
      SELECT
        t.id,
        'TXN-TRANS-' || LPAD(t.id::text, 3, '0') AS "transactionId",
        u_pass.full_name AS "customer",
        u_cond.full_name AS "conductor",
        t.amount AS "tokensUsed",
        t.status,
        t.created_at AS "timestamp"
      FROM transactions t
      LEFT JOIN users u_pass ON t.sender_id = u_pass.id AND u_pass.role = 'customer'
      LEFT JOIN users u_cond ON t.receiver_id = u_cond.id AND u_cond.role = 'transport'
      WHERE (t.type = 'DEBIT' OR t.type = 'Transfer' OR t.type = 'TRANSPORT')
        AND (
          u_pass.full_name ILIKE $1
          OR u_cond.full_name ILIKE $1
          OR ('TXN-TRANS-' || LPAD(t.id::text, 3, '0')) ILIKE $1
        )
      ORDER BY t.created_at DESC
      LIMIT $2 OFFSET $3
    `, [keyword, parseInt(limit), offset]);
    rows = result.rows;

  } else if (resource === 'stations') {
    const result = await pool.query(`
      SELECT
        s.id,
        COALESCE(s.station_id, 'STN-' || LPAD(s.id::text, 4, '0')) AS "stationId",
        s.name AS "stationName",
        s.location,
        s.status,
        s.contact_person AS "contactPerson",
        s.created_at AS "createdAt"
      FROM fuel_stations s
      WHERE
        s.name ILIKE $1
        OR s.location ILIKE $1
        OR s.contact_person ILIKE $1
        OR s.status::text ILIKE $1
        OR s.station_id ILIKE $1
      ORDER BY s.created_at DESC
      LIMIT $2 OFFSET $3
    `, [keyword, parseInt(limit), offset]);
    rows = result.rows;

  } else {
    throw Object.assign(new Error("Service Error"), {
      status: 400,
      details: { success: false, message: `Invalid resource. Use: transactions | customers | merchants | transporters | stations` }
    });
  }

  return {
    success: true,
    resource,
    keyword: q.trim(),
    count: rows.length,
    data: rows
  };
};

// ─────────────────────────────────────────────────────────────────────────────
// COMMON FILTER API
// GET /api/admin/filter?resource=...&status=...&type=...&dateFrom=...&dateTo=...&role=...&page=...&limit=...
// ─────────────────────────────────────────────────────────────────────────────
export const commonFilter = async ({ resource = 'transactions', status, type, dateFrom, dateTo, role, page = 1, limit = 20 }) => {
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const params = [];
  const conditions = [];

  if (resource === 'transactions') {
    if (status) {
      params.push(status.toUpperCase());
      conditions.push(`t.status = $${params.length}`);
    }
    if (type) {
      params.push(type);
      conditions.push(`t.type ILIKE $${params.length}`);
    }
    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`t.created_at >= $${params.length}::date`);
    }
    if (dateTo) {
      params.push(dateTo);
      conditions.push(`t.created_at <= ($${params.length}::date + interval '1 day')`);
    }

    const WHERE = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(parseInt(limit), offset);

    const result = await pool.query(`
      SELECT
        'TXN' || LPAD(t.id::text, 3, '0') AS "txnId",
        t.id AS "rawId",
        t.type,
        t.status,
        t.amount,
        u_from.full_name AS "customerName",
        u_to.full_name AS "stationName",
        t.created_at AS "createdAt"
      FROM transactions t
      LEFT JOIN users u_from ON u_from.id = t.sender_id
      LEFT JOIN users u_to ON u_to.id = t.receiver_id
      ${WHERE}
      ORDER BY t.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);
    return { success: true, resource, filters: { status, type, dateFrom, dateTo }, count: result.rows.length, data: result.rows };

  } else if (resource === 'customers') {
    if (status) {
      params.push(status.toLowerCase());
      conditions.push(`u.status = $${params.length}`);
    }
    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`u.created_at >= $${params.length}::date`);
    }
    if (dateTo) {
      params.push(dateTo);
      conditions.push(`u.created_at <= ($${params.length}::date + interval '1 day')`);
    }
    conditions.push(`u.role = 'customer'`);

    const WHERE = `WHERE ${conditions.join(' AND ')}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(`
      SELECT
        u.id,
        COALESCE(u.customer_id, 'CUST-' || LPAD(u.id::text, 4, '0')) AS "customerId",
        u.full_name AS "name",
        u.email,
        u.mobile_number AS "mobile",
        u.status,
        u.verification_status AS "kycStatus",
        u.created_at AS "createdAt"
      FROM users u
      ${WHERE}
      ORDER BY u.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);
    return { success: true, resource, filters: { status, dateFrom, dateTo }, count: result.rows.length, data: result.rows };

  } else if (resource === 'merchants') {
    if (status) {
      params.push(status.toLowerCase());
      conditions.push(`u.status = $${params.length}`);
    }
    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`u.created_at >= $${params.length}::date`);
    }
    if (dateTo) {
      params.push(dateTo);
      conditions.push(`u.created_at <= ($${params.length}::date + interval '1 day')`);
    }
    conditions.push(`u.role = 'merchant'`);

    const WHERE = `WHERE ${conditions.join(' AND ')}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(`
      SELECT
        u.id,
        COALESCE(u.merchant_id, 'MRCH-' || LPAD(u.id::text, 4, '0')) AS "merchantId",
        u.full_name AS "name",
        u.business_name AS "businessName",
        u.email,
        u.mobile_number AS "mobile",
        u.status,
        u.created_at AS "createdAt"
      FROM users u
      ${WHERE}
      ORDER BY u.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);
    return { success: true, resource, filters: { status, dateFrom, dateTo }, count: result.rows.length, data: result.rows };

  } else if (resource === 'transporters') {
    if (status) {
      params.push(status.toUpperCase());
      conditions.push(`t.status = $${params.length}`);
    }
    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`t.created_at >= $${params.length}::date`);
    }
    if (dateTo) {
      params.push(dateTo);
      conditions.push(`t.created_at <= ($${params.length}::date + interval '1 day')`);
    }
    conditions.push(`(t.type = 'DEBIT' OR t.type = 'Transfer' OR t.type = 'TRANSPORT')`);

    const WHERE = `WHERE ${conditions.join(' AND ')}`;
    params.push(parseInt(limit), offset);

    const result = await pool.query(`
      SELECT
        t.id,
        'TXN-TRANS-' || LPAD(t.id::text, 3, '0') AS "transactionId",
        u_pass.full_name AS "customer",
        u_cond.full_name AS "conductor",
        t.amount AS "tokensUsed",
        t.status,
        CASE WHEN t.status = 'SUCCESS' THEN 'Completed' ELSE 'Pending' END AS "statusLabel",
        TO_CHAR(t.created_at, 'YYYY-MM-DD HH24:MI:SS') AS "timestamp"
      FROM transactions t
      LEFT JOIN users u_pass ON t.sender_id = u_pass.id AND u_pass.role = 'customer'
      LEFT JOIN users u_cond ON t.receiver_id = u_cond.id AND u_cond.role = 'transport'
      ${WHERE}
      ORDER BY t.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);
    return { success: true, resource, filters: { status, dateFrom, dateTo }, count: result.rows.length, data: result.rows };

  } else if (resource === 'stations') {
    if (status) {
      params.push(status.toLowerCase());
      conditions.push(`s.status = $${params.length}`);
    }
    if (dateFrom) {
      params.push(dateFrom);
      conditions.push(`s.created_at >= $${params.length}::date`);
    }
    if (dateTo) {
      params.push(dateTo);
      conditions.push(`s.created_at <= ($${params.length}::date + interval '1 day')`);
    }

    const WHERE = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(parseInt(limit), offset);

    const result = await pool.query(`
      SELECT
        s.id,
        COALESCE(s.station_id, 'STN-' || LPAD(s.id::text, 4, '0')) AS "stationId",
        s.station_name AS "stationName",
        s.location,
        s.status,
        s.manager_name AS "managerName",
        s.created_at AS "createdAt"
      FROM fuel_stations s
      ${WHERE}
      ORDER BY s.created_at DESC
      LIMIT $${params.length - 1} OFFSET $${params.length}
    `, params);
    return { success: true, resource, filters: { status, dateFrom, dateTo }, count: result.rows.length, data: result.rows };

  } else {
    throw Object.assign(new Error("Service Error"), {
      status: 400,
      details: { success: false, message: `Invalid resource. Use: transactions | customers | merchants | transporters | stations` }
    });
  }
};

export const getLiveNotifications = async (query, user) => {
  const { limit = 50, offset = 0 } = query;
  const { pool } = await import('../config/db.js');
  
  let sqlQuery;
  let params;
  
  if (user && user.role === 'merchant') {
    sqlQuery = `
      SELECT 
        id,
        COALESCE(metadata->>'type', 'system') AS "type",
        COALESCE(metadata->>'type', 'system') AS "notificationType",
        content AS message,
        metadata AS data,
        COALESCE((metadata->>'is_read')::boolean, false) AS "isRead",
        COALESCE((metadata->>'is_read')::boolean, false) AS "is_read",
        created_at AS "createdAt",
        created_at AS "created_at",
        NULL::INTEGER AS "senderId",
        'System'::TEXT AS "senderName",
        NULL::TEXT AS "senderEmail",
        'system'::TEXT AS "senderRole"
      FROM system_utilities
      WHERE reference_id = $1 
        AND utility_type = 'notification'
        AND COALESCE((metadata->>'is_read')::boolean, false) = false
      ORDER BY created_at DESC
      LIMIT $2 OFFSET $3;
    `;
    params = [user.id, parseInt(limit), parseInt(offset)];
  } else {
    sqlQuery = `
      SELECT 
        n.id,
        n.type,
        n.type AS "notificationType",
        n.message,
        n.data,
        n.is_read as "isRead",
        n.is_read as "is_read",
        n.created_at as "createdAt",
        n.created_at as "created_at",
        u.id as "senderId",
        u.full_name as "senderName",
        u.email as "senderEmail",
        u.role as "senderRole"
      FROM admin_notifications n
      LEFT JOIN users u ON n.sender_id = u.id
      WHERE n.is_read = false
      ORDER BY n.created_at DESC
      LIMIT $1 OFFSET $2;
    `;
    params = [parseInt(limit), parseInt(offset)];
  }
  
  const result = await pool.query(sqlQuery, params);
  
  return {
    success: true,
    message: "Live notifications fetched successfully",
    count: result.rows.length,
    data: result.rows
  };
};

export const markNotificationAsRead = async (id) => {
  const { pool } = await import('../config/db.js');
  const sql = `UPDATE admin_notifications SET is_read = true WHERE id = $1 RETURNING *`;
  const result = await pool.query(sql, [id]);
  return {
    success: true,
    data: result.rows[0]
  };
};

export const deleteNotification = async (id) => {
  const { pool } = await import('../config/db.js');
  const sql = `DELETE FROM admin_notifications WHERE id = $1 RETURNING *`;
  const result = await pool.query(sql, [id]);
  return {
    success: true,
    data: result.rows[0]
  };
};

export const deleteCommonUser = async (identifier) => {
  const numericId = parseInt(identifier.replace(/[^0-9]/g, ''), 10);
  
  if (isNaN(numericId)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Invalid user ID provided" } });
  }

  const { pool } = await import('../config/db.js');
  const deleteUserQuery = `
    DELETE FROM users 
    WHERE id = $1
    RETURNING id, role, full_name;
  `;
  
  const result = await pool.query(deleteUserQuery, [numericId]);
  if (result.rows.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "User not found or already deleted" } });
  }
  
  return {
    success: true,
    message: `${result.rows[0].role.toUpperCase()} deleted successfully`,
    data: result.rows[0]
  };
};

export const deleteComplianceRequest = async (requestId) => {
  const numericId = parseInt(requestId.replace(/[^0-9]/g, ''), 10);
  if (isNaN(numericId)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Invalid request ID provided" } });
  }
  const { pool } = await import('../config/db.js');
  // Clear the user's kyc_details JSON/JSONB field and reset verification_status
  const sql = `
    UPDATE users
    SET kyc_details = NULL,
        verification_status = 'pending',
        updated_at = CURRENT_TIMESTAMP
    WHERE id = $1
    RETURNING id, full_name, role;
  `;
  const result = await pool.query(sql, [numericId]);
  if (result.rows.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Compliance request not found" } });
  }
  return {
    success: true,
    message: "Compliance request deleted successfully",
    data: result.rows[0]
  };
};

export const deleteTransporterTransaction = async (txnId) => {
  const numericId = parseInt(txnId.replace(/[^0-9]/g, ''), 10);
  if (isNaN(numericId)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Invalid transaction ID provided" } });
  }
  const { pool } = await import('../config/db.js');
  const deleteTxnQuery = `
    DELETE FROM transactions 
    WHERE id = $1
    RETURNING id, type, amount, status;
  `;
  const result = await pool.query(deleteTxnQuery, [numericId]);
  if (result.rows.length === 0) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Transaction not found or already deleted" } });
  }
  return {
    success: true,
    message: "Transporter journey deleted successfully",
    data: result.rows[0]
  };
};

export const createMerchantAdmin = async (body) => {
  const { adminName, companyName, email, password, contactNumber } = body;
  
  if (!adminName || !companyName || !email || !password || !contactNumber) {
    throw Object.assign(new Error("Validation Error"), { status: 400, details: { success: false, message: "All fields are required" } });
  }

  const { hashPassword } = await import('../utils/authUtils.js');
  const hashedPassword = await hashPassword(password);
  
  const { pool } = await import('../config/db.js');
  
  const checkSql = `SELECT id FROM users WHERE email = $1 OR mobile_number = $2`;
  const checkRes = await pool.query(checkSql, [email, contactNumber]);
  if (checkRes.rows.length > 0) {
    throw Object.assign(new Error("Conflict Error"), { status: 409, details: { success: false, message: "Email or contact number already exists" } });
  }

  const insertSql = `
    INSERT INTO users (
        full_name, business_name, supermarket_name, merchant_name, email, password, mobile_number, 
        role, status, email_verified
    ) VALUES ($1, $2, $2, $1, $3, $4, $5, 'merchant', 'active', TRUE)
    RETURNING id, full_name, business_name, email, mobile_number, created_at;
  `;
  
  const result = await pool.query(insertSql, [adminName, companyName, email, hashedPassword, contactNumber]);
  
  return {
    success: true,
    message: "Merchant Admin created successfully",
    data: result.rows[0]
  };
};



