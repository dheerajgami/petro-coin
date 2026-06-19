import bcrypt from "bcrypt";
import { getIo } from "../socket.js";

const emitToAdmin = (event, data) => {
  try {
    getIo().to("admin_room").emit(event, data);
    getIo().emit("new_notification", data);
  } catch (err) {
    console.error("Socket emit error:", err.message);
  }
};
import User, {
  MerchantToken,
  Transfer,
  MerchantProfile,
  Merchant,
  MerchantOutlet
} from "../model/userModel.js";
import { updateMerchantWebAccessStatusQuery, getMerchantWebAccessStatusQuery } from "../queries/merchantQueries.js";
import { pool } from "../config/db.js";

const normalizeBody = (body) => {
  if (!body || typeof body !== 'object') return {};
  const normalized = {};
  for (const [key, value] of Object.entries(body)) {
    const cleanKey = key.trim();
    const cleanValue = typeof value === 'string' ? value.trim() : value;
    normalized[cleanKey] = cleanValue;
  }
  return normalized;
};

const formatOutletResponse = (outlet) => {
  if (!outlet) return null;
  const allocated = outlet.allocatedTokens ?? outlet.allocated_tokens ?? "0.00";
  const daily = outlet.dailyRevenue ?? outlet.daily_revenue ?? "0";
  const minted = outlet.tokensMinted ?? outlet.tokens_minted ?? "0";
  const email = outlet.email ?? null;
  const manager = outlet.manager ?? null;
  const contactNumber = outlet.contactNumber ?? outlet.contact_number ?? null;

  return {
    id: outlet.id,
    name: outlet.name,
    location: outlet.location,
    status: outlet.status,
    revenueToday: daily,
    dfsTokens: allocated,
    tokensMinted: minted,
    settlement: outlet.settlement,
    manager,
    email,
    contactNumber
  };
};

const parseOutletUpdateBody = (body) => {
  const name = body.name || body.outletName || body.outlet_name;
  const location = body.location || body.outletLocation || body.outlet_location;
  const status = body.status;

  const email = body.email || body.email_id || body.emailId || body.createEmail || body.create_email || body.createEmailId || body.create_email_id;
  const password = body.password || body.createPassword || body.create_password;
  const manager = body.manager || body.outletManager || body.outlet_manager;
  const contactNumber = body.contactNumber || body.contact_number || body.contact || body.contactNo || body.contact_no;

  const rawSettlement = body.settlement ?? body.settlementAmount ?? body.settlement_amount ?? body.settlementPercentage ?? body.settlement_percentage;
  const settlement = rawSettlement === undefined ? undefined : Number(rawSettlement);

  const allocatedTokens = body.allocatedTokens ?? body.allocated_tokens;
  const usedTokens = body.usedTokens ?? body.used_tokens;
  const dailyRevenue = body.dailyRevenue ?? body.daily_revenue;
  const tokensMinted = body.tokensMinted ?? body.tokens_minted;

  return {
    name,
    location,
    status,
    allocatedTokens: allocatedTokens === undefined ? undefined : Number(allocatedTokens),
    usedTokens: usedTokens === undefined ? undefined : Number(usedTokens),
    dailyRevenue: dailyRevenue === undefined ? undefined : Number(dailyRevenue),
    tokensMinted: tokensMinted === undefined ? undefined : Number(tokensMinted),
    email,
    password,
    manager,
    contactNumber,
    settlement
  };
};

const handleDynamicMintRequest = async (merchantId, customerId, tokenDenomination, finalQty, totalValue, tokenId) => {
  const merchant = await User.findById(merchantId);
  if (!merchant) {
    const err = new Error("Merchant not found");
    err.status = 404;
    throw err;
  }
  const dynamicBalance = Number.parseFloat(merchant.dynamic_balance || 0);
  if (dynamicBalance < totalValue) {
    const err = new Error("Insufficient dynamic token limit");
    err.status = 400;
    err.details = { success: false, message: "Insufficient dynamic token limit. Please request dynamic tokens from Admin." };
    throw err;
  }

  const request = await MerchantToken.createDynamicMintRequest({
    merchantId,
    customerId,
    tokenDenomination,
    numberOfTokens: finalQty,
    totalValue,
    tokenId
  });

  const { pool } = await import('../config/db.js');
  const notifQuery = `
      INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
      VALUES ($1, $2, $3, $4, false)
      RETURNING *;
    `;
  const notifMessage = `New dynamic token mint request: ${finalQty} x ${tokenDenomination}`;
  const notifData = JSON.stringify({ requestId: request.id, tokenType: 'dynamic', quantity: finalQty, denomination: tokenDenomination });
  const notifResult = await pool.query(notifQuery, ['dynamic_mint_request', notifMessage, notifData, merchantId]);
  emitToAdmin("new_notification", notifResult.rows[0]);

  return {
    success: true,
    message: "Dynamic token minting request has been submitted to DFS admin for approval.",
    data: {
      id: request.id,
      merchantId,
      customerId,
      tokenDenomination: request.token_denomination,
      numberOfTokens: request.number_of_tokens,
      totalValue: request.total_value,
      tokenId: request.token_id,
      status: request.status
    }
  };
};


export const getMerchantDashboard = async (merchantId) => {


  const stats = await MerchantToken.getDashboardStats(merchantId);

  return {
    success: true,
    data: stats,
  };

};

export const getNotifications = async (merchantId, query) => {


  const limit = Math.min(Number.parseInt(query.limit, 10) || 20, 100);
  const offset = Number.parseInt(query.offset, 10) || 0;
  const type = query.type || 'all'; // all | live | static

  let notifications;
  if (type === 'live') {
    notifications = await Merchant.getLiveNotifications(merchantId, limit, offset);
  } else if (type === 'static') {
    notifications = await Merchant.getNotifications(merchantId, limit, offset);
  } else {
    notifications = await Merchant.getAllNotifications(merchantId, limit, offset);
  }

  const unreadCount = await Merchant.getUnreadCount(merchantId);

  return {
    success: true,
    data: {
      notifications,
      pagination: {
        limit,
        offset,
        count: notifications.length,
      },
      unreadCount,
    },
  };

};

export const getLiveNotifications = async (merchantId, query) => {


  const limit = Math.min(Number.parseInt(query.limit, 10) || 20, 100);
  const offset = Number.parseInt(query.offset, 10) || 0;

  const notifications = await Merchant.getLiveNotifications(merchantId, limit, offset);

  return {
    success: true,
    data: {
      notifications,
      pagination: { limit, offset, count: notifications.length },
    },
  };

};

export const getUnreadNotificationCount = async (merchantId) => {


  const unreadCount = await Merchant.getUnreadCount(merchantId);

  return {
    success: true,
    data: { unreadCount },
  };

};

export const markNotificationAsRead = async (merchantId, reqParams) => {


  const notificationId = Number.parseInt(reqParams.id, 10);

  if (!notificationId || Number.isNaN(notificationId)) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "Valid notification ID is required" } });
  }

  const updated = await Merchant.markAsRead(notificationId, merchantId);

  if (!updated) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Notification not found or already read" } });
  }

  return {
    success: true,
    message: "Notification marked as read",
    data: updated,
  };

};

export const markAllNotificationsAsRead = async (merchantId) => {


  const updatedCount = await Merchant.markAllAsRead(merchantId);

  return {
    success: true,
    message: `${updatedCount} notification(s) marked as read`,
    data: { updatedCount },
  };

};

export const getProfile = async (merchantId) => {


  const profile = await MerchantProfile.getProfile(merchantId);

  if (!profile) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Merchant profile not found" } });
  }

  return {
    success: true,
    data: profile,
  };

};

export const updateProfile = async (merchantId, body) => {


  const { businessName, phoneNumber, businessAddress } = body;
  await MerchantProfile.updateProfile(merchantId, {
    businessName,
    phoneNumber,
    businessAddress,
  });

  // Return full updated profile
  const updatedProfile = await MerchantProfile.getProfile(merchantId);

  return {
    success: true,
    message: "Profile updated successfully",
    data: updatedProfile,
  };

};

export const getTransactions = async (merchantId, query) => {


  const { type, status, search, limit = 50, offset = 0 } = query;

  const data = await MerchantToken.getTransactions(merchantId, { type, status, search, limit, offset });

  return { success: true, data };

};

export const exportTransactions = async (merchantId, query) => {


  const { type, status, search } = query;

  // Fetch all records without limit for export
  const data = await MerchantToken.getTransactions(merchantId, { type, status, search, limit: 10000, offset: 0 });

  return { success: true, data: data.transactions };

};

export const getDailySettlement = async (merchantId) => {


  const settlement = await Merchant.getDailySettlement(merchantId);

  if (!settlement) {
    // Return mock data if no settlement found for today as per requirement
    return {
      success: true,
      data: {
        netPayout: 0,
        processingFees: 0,
        nextSettlement: "Today",
        tokenValue: 50000,
        redeemedTokens: 0,
        revenueGenerated: 0,
        netAmount: 0,
      },
    };
  }

  return {
    success: true,
    data: settlement,
  };

};

export const getSettlementHistory = async (merchantId) => {


  const history = await Merchant.getSettlementHistory(merchantId);

  return {
    success: true,
    data: history,
  };

};

export const getSettlementDashboard = async (merchantId) => {



  // Fetch all three pieces of data in parallel for efficiency
  const [daily, bank, history] = await Promise.all([
    Merchant.getDailySettlement(merchantId),
    Merchant.getBankDetails(merchantId),
    Merchant.getSettlementHistory(merchantId),
  ]);

  const dailyData = daily || {
    netPayout: 0,
    processingFees: 0,
    nextSettlement: "Today",
    tokenValue: 50000,
    redeemedTokens: 0,
    revenueGenerated: 0,
    netAmount: 0,
  };

  // Format bank details for response (use masked account for display)
  const bankData = bank
    ? {
      bankName: bank.bankName,
      accountHolder: bank.accountHolder,
      accountNumber: bank.maskedAccountNumber || bank.accountNumber,
      ifscCode: bank.ifscCode,
    }
    : { bankName: "", accountHolder: "", accountNumber: "", ifscCode: "" };

  return {
    success: true,
    data: {
      dailySettlement: dailyData,
      bankDetails: bankData,
      settlementHistory: history,
    },
  };

};

export const downloadSettlement = async (reqParams) => {

  const { id } = reqParams;
  // Mocking PDF download
  return {
    success: true,
    message: "Settlement report generated successfully",
    downloadUrl: `/api/merchant/reports/settlement_${id}.pdf`,
  };

};

export const getBankDetails = async (merchantId) => {


  const details = await Merchant.getBankDetails(merchantId);

  if (!details) {
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Bank details not found" } });
  }

  return {
    success: true,
    data: details,
  };

};

export const updateBankDetails = async (merchantId, body) => {


  const { bankName, accountHolder, accountNumber, ifscCode } = body;

  if (!bankName || !accountHolder || !accountNumber || !ifscCode) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "All bank fields are required" } });
  }

  await Merchant.updateBankDetails(merchantId, {
    bankName,
    accountHolder,
    accountNumber,
    ifscCode,
  });

  // Return full updated bank details
  const updatedDetails = await Merchant.getBankDetails(merchantId);

  return {
    success: true,
    message: "Bank details updated successfully",
    data: updatedDetails,
  };

};

export const requestInventory = async (merchantId, body) => {

  let { tokenType, denomination, quantity } = body;


  // Default to pre_minted if not provided
  tokenType = tokenType || 'pre_minted';

  if (!['pre_minted', 'dynamic'].includes(tokenType)) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "tokenType must be 'pre_minted' or 'dynamic'" };
    throw err;
  }

  if (!denomination || !quantity || quantity <= 0) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Valid denomination and quantity are required" };
    throw err;
  }

  // Apply conditions based on token type
  if (tokenType === 'pre_minted') {
    const allowedDenominations = [0.05, 0.1, 0.25, 0.5];
    if (!allowedDenominations.includes(Number(denomination))) {
      const err = new Error('Service Error');
      err.status = 400;
      err.details = { success: false, message: "Pre-minted tokens only support denominations: 0.05, 0.10, 0.25, 0.50" };
      throw err;
    }
  } else if (tokenType === 'dynamic') {
    if (Number(quantity) > 70) {
      const err = new Error('Service Error');
      err.status = 400;
      err.details = { success: false, message: "Dynamic tokens can only be requested up to 70 units at a time" };
      throw err;
    }
  }

  const request = await MerchantToken.createInventoryRequest({
    merchantId, tokenType, denomination, quantity
  });

  emitToAdmin("inventory_request", {
    merchantId,
    tokenType: request.token_type || tokenType,
    quantity,
    totalValue: Number(denomination) * Number(quantity)
  });

  const { pool } = await import('../config/db.js');
  const notifQuery = `
      INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
      VALUES ($1, $2, $3, $4, false)
      RETURNING *;
    `;
  const notifMessage = `New inventory request: ${quantity} x ${denomination} (${tokenType})`;
  const notifData = JSON.stringify({ requestId: request.id, tokenType, quantity, denomination });
  const notifResult = await pool.query(notifQuery, ['inventory_request', notifMessage, notifData, merchantId]);
  emitToAdmin("new_notification", notifResult.rows[0]);

  return {
    success: true,
    message: "Inventory request sent to Superadmin successfully",
    data: {
      requestId: request.id,
      tokenType: request.token_type || tokenType,
      denomination: Number(denomination),
      quantity: Number(quantity),
      totalValue: Number(denomination) * Number(quantity),
      status: "pending"
    }
  };

};

export const getAvailableDenominations = async () => {

  // Pre-minted tokens have fixed denominations
  const denominations = [0.05, 0.1, 0.25, 0.5];
  const tokenTypes = [
    { value: "pre_minted", label: "Pre-Minted Token" },
    { value: "dynamic", label: "Dynamic Token" }
  ];

  return {
    success: true,
    data: {
      denominations,
      tokenTypes
    }
  };

};

export const getInventoryRequests = async (merchantId) => {


  const requests = await MerchantToken.getRequests(merchantId);
  return { success: true, data: requests };

};

export const getInventoryRequestDetail = async (merchantId, reqParams) => {

  const { requestId } = reqParams;

  const request = await MerchantToken.getRequestById(requestId);

  if (!request || request.merchantId !== merchantId) {
    const err = new Error('Service Error');
    err.status = 404;
    err.details = { success: false, message: "Inventory request not found" };
    throw err;
  }

  return { success: true, data: request };

};

export const mintToken = async (merchantId, body) => {

  let {
    tokenType,
    tokenDenomination,
    customerId,
    numberOfTokens, // Optional for pre_minted
    tokenIds, // Array of IDs for pre-minted mode
    tokenId, // Specific ID for dynamic mode (from generate-token-id API)
    outletId,
    outlet_id
  } = body;

  if (tokenType === 'pre-minted') {
    tokenType = 'pre_minted';
  }

  if (!tokenType || !tokenDenomination || !customerId || !numberOfTokens) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Missing required fields: tokenType, tokenDenomination, customerId, and numberOfTokens are all required." };
    throw err;
  }

  // ⛔ Enforce KYC check: Merchant cannot issue tokens until KYC is approved
  const kyc = await Merchant.getKycStatus(merchantId);
  if (kyc?.kycStatus !== "approved") {
    const err = new Error('Service Error');
    err.status = 403;
    err.details = {
      success: false,
      message: "Your KYC is not approved yet. You cannot issue tokens.",
    };
    throw err;
  }

  const finalQty = Number.parseInt(numberOfTokens, 10);

  if (tokenType === 'pre_minted') {
    if (!tokenIds || !Array.isArray(tokenIds) || tokenIds.length === 0) {
      // Auto-fetch available token IDs for the merchant
      const availableRes = await MerchantToken.getAvailableTokens(merchantId, {
        denomination: tokenDenomination,
        tokenType: 'pre_minted',
        limit: finalQty
      });
      if (!availableRes.tokens || availableRes.tokens.length < finalQty) {
        const err = new Error('Service Error');
        err.status = 400;
        err.details = { success: false, message: `Insufficient pre-minted tokens available for denomination ${tokenDenomination}. Available: ${availableRes.tokens?.length || 0}, Required: ${finalQty}` };
        throw err;
      }
      tokenIds = availableRes.tokens.map(t => t.tokenUid);
    }
    if (tokenIds.length !== finalQty) {
      const err = new Error('Service Error');
      err.status = 400;
      err.details = { success: false, message: `numberOfTokens (${finalQty}) does not match the number of IDs provided (${tokenIds.length})` };
      throw err;
    }
  } else if (!tokenId) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "tokenId is required for dynamic mode" };
    throw err;
  }

  const customer = await Transfer.findCustomerByCustomerId(String(customerId).trim().toUpperCase());
  if (!customer) {
    const err = new Error('Service Error');
    err.status = 404;
    err.details = { success: false, message: "Customer not found" };
    throw err;
  }

  const totalValue = Number.parseFloat(tokenDenomination) * finalQty;

  // Divert dynamic token minting requests to the DFS Admin approval queue
  if (tokenType === 'dynamic') {
    return await handleDynamicMintRequest(merchantId, customer.id, tokenDenomination, finalQty, totalValue, tokenId);
  }

  const minted = await MerchantToken.mintToken({
    merchantId,
    customerId: customer.id,
    tokenType,
    tokenDenomination,
    numberOfTokens: finalQty,
    tokenIds: tokenType === 'pre_minted' ? tokenIds : [tokenId],
    outletId,
    outlet_id
  });

  const tokenValue = Number.parseFloat(tokenDenomination) * finalQty;

  const { pool } = await import('../config/db.js');
  const notifQuery = `
      INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
      VALUES ($1, $2, $3, $4, false)
      RETURNING *;
    `;
  const notifMessage = `Tokens minted: ${finalQty} x ${tokenDenomination} (${tokenType})`;
  const notifData = JSON.stringify({ customerId: customer.id, tokenType, quantity: finalQty, tokenDenomination });
  const notifResult = await pool.query(notifQuery, ['transaction', notifMessage, notifData, merchantId]);
  emitToAdmin("new_notification", notifResult.rows[0]);

  return {
    success: true,
    message: "Tokens minted successfully",
    summary: {
      numberOfTokens: finalQty,
      tokenValue,
      blockchainFee: 0,
      finalValue: tokenValue,
    },
    data: {
      ...minted,
      customer_id: `CUS${String(customer.id).padStart(3, '0')}`,
      customer_id_code: `CUS${String(customer.id).padStart(3, '0')}`
    },
  };

};

export const verifyToken = async (query, body, reqParams) => {

  const tokenId =
    body.tokenId || body.tokenID ||
    reqParams.tokenId || reqParams.tokenID ||
    query.tokenId || query.tokenID;
  if (!tokenId)
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "tokenId is required" } });
  const token = await MerchantToken.verifyToken(tokenId);
  if (!token)
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Token not found" } });
  return { success: true, data: token };

};

export const getRequestDetail = async (reqParams) => {

  const { tokenId } = reqParams;
  const detail = await MerchantToken.getRequestDetail(tokenId);
  if (!detail)
    throw Object.assign(new Error("Service Error"), { status: 404, details: { success: false, message: "Request detail not found" } });
  return { success: true, data: detail };

};

export const getVerifyRequests = async (merchantId) => {


  const requests = await MerchantToken.getVerifyRequests(merchantId);

  // Dynamic formatter for relative time
  const getRelativeTime = (dateString) => {
    const now = new Date();
    const diffMs = now - new Date(dateString);
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHrs = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHrs / 24);

    if (diffSec < 60) return "Just now";
    if (diffMin < 60) return `${diffMin} ${diffMin === 1 ? 'minute' : 'minutes'} ago`;
    if (diffHrs < 24) return `${diffHrs} ${diffHrs === 1 ? 'hour' : 'hours'} ago`;
    if (diffDays < 30) return `${diffDays} ${diffDays === 1 ? 'Day' : 'Days'} ago`;
    return new Date(dateString).toLocaleDateString('en-GB');
  };

  const formattedRequests = requests.map(r => ({
    ...r,
    time: getRelativeTime(r.createdAt)
  }));

  return { success: true, data: formattedRequests };

};

export const getInventory = async (merchantId) => {


  const inventory = await MerchantToken.getInventory(merchantId);
  return { success: true, data: inventory };

};

export const getAvailableTokens = async (merchantId, query) => {


  const { denomination, tokenType, limit, offset } = query;

  const filters = {
    denomination,
    tokenType,
    limit,
    offset
  };

  const { dynamicBalance, tokens } = await MerchantToken.getAvailableTokens(merchantId, filters);

  return {
    success: true,
    data: {
      dynamicBalance,   // remaining dynamic minting limit (in $)
      tokens            // list of individual pre-minted tokens
    }
  };

};

export const generateTokenId = async () => {

  // Short alphanumeric token ID (e.g. DYN_X8A29B)
  const uniqueId = `DYN_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
  return { success: true, tokenId: uniqueId };

};

export const updateProfilePhoto = async (merchantId, file) => {


  if (!file)
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "No profile photo uploaded" } });
  const photoPath = (file.path || file.secure_url).replaceAll("\\", "/");
  await MerchantProfile.updateProfilePhoto(merchantId, photoPath);

  // Return full updated profile
  const updatedProfile = await Merchant.getProfile(merchantId);

  return {
    success: true,
    message: "Profile photo updated successfully",
    data: updatedProfile,
  };

};

export const deleteProfilePhoto = async (merchantId) => {


  await MerchantProfile.deleteProfilePhoto(merchantId);

  // Return full updated profile
  const updatedProfile = await Merchant.getProfile(merchantId);

  return {
    success: true,
    message: "Profile photo deleted successfully",
    data: updatedProfile,
  };

};

export const getNotificationPreferences = async (merchantId) => {


  const preferences = await MerchantProfile.getNotificationPreferences(merchantId);

  return {
    success: true,
    data: preferences,
  };

};

export const updateNotificationPreferences = async (merchantId, body) => {


  const { email, sms, transaction, settlement } = body;

  // Validate if required to be boolean
  const preferences = {
    email: Boolean(email),
    sms: Boolean(sms),
    transaction: Boolean(transaction),
    settlement: Boolean(settlement),
  };

  const updatedPrefs = await MerchantProfile.updateNotificationPreferences(
    merchantId,
    preferences
  );

  return {
    success: true,
    message: "Notification preferences updated successfully",
    data: updatedPrefs,
  };

};

export const changePassword = async (merchantId, body) => {


  const { currentPassword, newPassword, confirmPassword } = body;
  if (!currentPassword || !newPassword || !confirmPassword)
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "All fields are required" } });
  if (newPassword !== confirmPassword)
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "New passwords do not match" } });
  if (newPassword.length < 6)
    throw Object.assign(new Error("Service Error"), {
      status: 400, details: {
        success: false,
        message: "Password must be at least 6 characters",
      }
    });
  const user = await User.findById(merchantId);
  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch)
    throw Object.assign(new Error("Service Error"), { status: 401, details: { success: false, message: "Invalid current password" } });
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(newPassword, salt);
  await User.changePassword(merchantId, hashedPassword);
  return { success: true, message: "Password updated successfully" };

};

export const updateKYC = async (merchantId, file) => {


  if (!file) {
    throw Object.assign(new Error("Service Error"), { status: 400, details: { success: false, message: "No KYC document uploaded" } });
  }

  const docPath = (file.path || file.secure_url).replaceAll("\\", "/");
  await MerchantProfile.updateKYCDocument(merchantId, docPath);

  return {
    success: true,
    message: "KYC Document uploaded successfully",
    documentPath: docPath
  };

};

export const submitKyc = async (merchantId, body, files) => {


  const {
    businessName,
    registrationNumber,
    ownerFullName,
    mobileNumber,
    nationalIdNumber,
    bankName,
    bankHolderName,
    accountNumber,
    ifscCode,
  } = body;

  // Validate required form fields
  if (
    !businessName ||
    !registrationNumber ||
    !ownerFullName ||
    !mobileNumber ||
    !nationalIdNumber ||
    !bankName ||
    !bankHolderName ||
    !accountNumber ||
    !ifscCode
  ) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = {
      success: false,
      message: "All fields including bank details are required.",
    };
    throw err;
  }

  // ✅ Block resubmission if KYC already approved
  const existing = await Merchant.getKycStatus(merchantId);
  if (existing?.kycStatus === "approved") {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = {
      success: false,
      message: "Your KYC is already approved. You cannot resubmit.",
      data: { kycStatus: "approved" },
    };
    throw err;
  }

  // Extract uploaded file paths
  files = files || {};

  // Debug: log received files
  console.log('[KYC Submit] files received:', Object.keys(files));
  console.log('[KYC Submit] nationalIdDocument files:', files.nationalIdDocument);
  console.log('[KYC Submit] selfiePhoto files:', files.selfiePhoto);
  console.log('[KYC Submit] bankPassbook files:', files.bankPassbook);

  const nationalIdDocument = files.nationalIdDocument
    ? files.nationalIdDocument[0].path.replaceAll("\\", "/")
    : null;
  const selfiePhoto = files.selfiePhoto
    ? files.selfiePhoto[0].path.replaceAll("\\", "/")
    : null;
  const bankPassbook = files.bankPassbook
    ? files.bankPassbook[0].path.replaceAll("\\", "/")
    : null;

  console.log('[KYC Submit] paths:', { nationalIdDocument, selfiePhoto, bankPassbook });

  const kyc = await Merchant.submitKyc(merchantId, {
    businessName,
    registrationNumber,
    ownerFullName,
    mobileNumber,
    nationalIdNumber,
    bankName,
    bankHolderName,
    accountNumber,
    ifscCode,
    nationalIdDocument,
    selfiePhoto,
    bankPassbook,
  });

  emitToAdmin("kyc_submission", {
    merchantId,
    businessName,
    ownerFullName
  });

  return {
    success: true,
    message: "KYC submitted successfully. Awaiting admin review.",
    data: {
      kycStatus: kyc.kyc_status,
      submittedAt: kyc.submitted_at,
    },
  };

};

export const uploadKycDocuments = async (merchantId, files) => {


  files = files || {};

  console.log('[KYC Upload Docs] files received:', Object.keys(files));

  // At least one file must be provided
  if (!files.nationalIdDocument && !files.selfiePhoto && !files.bankPassbook) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = {
      success: false,
      message: "At least one document file is required (nationalIdDocument, selfiePhoto, or bankPassbook).",
    };
    throw err;
  }

  const nationalIdDocument = files.nationalIdDocument
    ? files.nationalIdDocument[0].path.replaceAll("\\", "/")
    : null;
  const selfiePhoto = files.selfiePhoto
    ? files.selfiePhoto[0].path.replaceAll("\\", "/")
    : null;
  const bankPassbook = files.bankPassbook
    ? files.bankPassbook[0].path.replaceAll("\\", "/")
    : null;

  // Build the JSONB update dynamically — only update fields that were uploaded
  const updateParts = [];
  const params = [merchantId];
  let paramIndex = 2;

  if (nationalIdDocument) {
    updateParts.push(`'national_id_document', $${paramIndex}::text`);
    params.push(nationalIdDocument);
    paramIndex++;
  }
  if (selfiePhoto) {
    updateParts.push(`'selfie_photo', $${paramIndex}::text`);
    params.push(selfiePhoto);
    paramIndex++;
  }
  if (bankPassbook) {
    updateParts.push(`'bank_passbook', $${paramIndex}::text`);
    params.push(bankPassbook);
    paramIndex++;
  }

  // Also update kyc_document (the legacy column) if nationalIdDocument was provided
  let kycDocUpdate = '';
  if (nationalIdDocument) {
    kycDocUpdate = `, kyc_document = $2::varchar`;
  }

  const { pool } = await import('../config/db.js');
  const result = await pool.query(
    `UPDATE users
       SET 
         kyc_details = kyc_details || jsonb_build_object(${updateParts.join(', ')})
         ${kycDocUpdate},
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND role = 'merchant'
       RETURNING id`,
    params
  );

  if (result.rowCount === 0) {
    const err = new Error('Service Error');
    err.status = 404;
    err.details = { success: false, message: "Merchant not found" };
    throw err;
  }

  // Return updated KYC status
  const kyc = await Merchant.getKycStatus(merchantId);

  return {
    success: true,
    message: "KYC documents uploaded successfully.",
    data: {
      nationalIdDocument: kyc.nationalIdDocument,
      selfiePhoto: kyc.selfiePhoto,
      bankPassbook: kyc.bankPassbook,
      kycStatus: kyc.kycStatus,
    },
  };

};

export const getKycStatus = async (merchantId) => {


  const kyc = await Merchant.getKycStatus(merchantId);

  if (!kyc) {
    return {
      success: true,
      data: null,
      message: "No KYC submission found. Please submit your KYC.",
    };
  }

  return {
    success: true,
    data: kyc,
  };

};

export const requestWebAccess = async (merchantId) => {


  const result = await pool.query(updateMerchantWebAccessStatusQuery, [merchantId, "pending"]);
  if (result.rowCount === 0) {
    const err = new Error('Service Error');
    err.status = 404;
    err.details = { success: false, message: "Merchant not found" };
    throw err;
  }
  const row = result.rows[0];
  return {
    success: true,
    message: "Web access request sent to Superadmin successfully",
    data: {
      merchantId: `MER${String(row.id).padStart(3, '0')}`,
      merchantName: row.full_name,
      businessName: row.business_name,
      email: row.email,
      mobileNumber: row.mobile_number,
      role: row.role,
      webAccessStatus: row.webAccessStatus,
      createdAt: row.createdAt,
      requestedAt: row.requestedAt
    }
  };

};

export const getWebAccessStatus = async (merchantId) => {


  const result = await pool.query(getMerchantWebAccessStatusQuery, [merchantId]);
  if (result.rowCount === 0) {
    const err = new Error('Service Error');
    err.status = 404;
    err.details = { success: false, message: "Merchant not found" };
    throw err;
  }
  const row = result.rows[0];
  return {
    success: true,
    data: {
      merchantId: row.role === 'merchant_outlet' ? `OUT${String(row.id).padStart(3, '0')}` : `MER${String(row.id).padStart(3, '0')}`,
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

export const getOutlets = async (merchantId) => {



  // Fetch merchant's web access limit from DB
  const merchantRes = await pool.query(
    'SELECT web_access_status, extra_profile FROM users WHERE id = $1',
    [merchantId]
  );
  const merchant = merchantRes.rows[0];

  let webAccessStatus = 'not_requested';
  let allowedOutlets = 0;

  if (merchant) {
    webAccessStatus = merchant.web_access_status || 'not_requested';
    if (merchant.extra_profile?.allowedOutlets !== undefined) {
      allowedOutlets = Number.parseInt(merchant.extra_profile.allowedOutlets, 10);
    }
  }

  const outlets = await MerchantOutlet.getOutletsByMerchantId(merchantId);

  return {
    success: true,
    webAccessStatus,
    allowedOutlets,
    createdOutlets: outlets.length,
    data: outlets.map(formatOutletResponse),
  };

};

export const createOutlet = async (merchantId, body) => {



  // Normalize request body keys and values (trim whitespaces)
  body = normalizeBody(body);

  // Support robust body casing mapping
  const name = body.name || body.outletName || body.outlet_name;
  const location = body.location || body.outletLocation || body.outlet_location;

  const email = body.email || body.email_id || body.emailId || body.createEmail || body.create_email || body.createEmailId || body.create_email_id;
  const password = body.password || body.createPassword || body.create_password;
  const manager = body.manager || body.outletManager || body.outlet_manager;
  const contactNumber = body.contactNumber || body.contact_number || body.contact || body.contactNo || body.contact_no;

  // Settlement support
  const rawSettlement = body.settlement ?? body.settlementAmount ?? body.settlement_amount ?? body.settlementPercentage ?? body.settlement_percentage ?? 0;
  const settlement = Number(rawSettlement || 0);

  const allocatedTokens = body.allocatedTokens ?? body.allocated_tokens ?? 0;
  const usedTokens = body.usedTokens ?? body.used_tokens ?? 0;
  const dailyRevenue = body.dailyRevenue ?? body.daily_revenue ?? 0;
  const tokensMinted = body.tokensMinted ?? body.tokens_minted ?? 0;

  if (!name || !location) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Name and location are required" };
    throw err;
  }

  const outlet = await MerchantOutlet.createOutlet(merchantId, {
    name,
    location,
    allocatedTokens: allocatedTokens ? Number(allocatedTokens) : 0,
    usedTokens: usedTokens ? Number(usedTokens) : 0,
    dailyRevenue: dailyRevenue ? Number(dailyRevenue) : 0,
    tokensMinted: tokensMinted ? Number(tokensMinted) : 0,
    email: email || null,
    password: password ? await bcrypt.hash(password, 10) : null,
    manager: manager || null,
    contactNumber: contactNumber || null,
    settlement: settlement
  });

  const { pool } = await import('../config/db.js');
  const notifQuery = `
      INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
      VALUES ($1, $2, $3, $4, false)
      RETURNING *;
    `;
  const notifMessage = `New outlet created: ${name}`;
  const notifData = JSON.stringify({ outletName: name, location });
  const notifResult = await pool.query(notifQuery, ['outlet_creation', notifMessage, notifData, merchantId]);
  emitToAdmin("new_notification", notifResult.rows[0]);

  return {
    success: true,
    message: "Outlet created successfully",
    data: formatOutletResponse(outlet),
  };

};

export const updateOutlet = async (merchantId, body, reqParams) => {


  const outletId = Number.parseInt(reqParams.id, 10);

  if (Number.isNaN(outletId)) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Invalid outlet ID" };
    throw err;
  }

  // Normalize request body keys and values (trim whitespaces)
  body = normalizeBody(body);
  const updateData = parseOutletUpdateBody(body);

  const updated = await MerchantOutlet.updateOutlet(outletId, merchantId, updateData);

  if (!updated) {
    const err = new Error('Service Error');
    err.status = 404;
    err.details = { success: false, message: "Outlet not found or not owned by you" };
    throw err;
  }

  return {
    success: true,
    message: "Outlet updated successfully",
    data: formatOutletResponse(updated),
  };

};

export const deleteOutlet = async (merchantId, reqParams) => {


  const outletId = Number.parseInt(reqParams.id, 10);

  if (Number.isNaN(outletId)) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Invalid outlet ID" };
    throw err;
  }

  const deleted = await MerchantOutlet.deleteOutlet(outletId, merchantId);

  if (!deleted) {
    const err = new Error('Service Error');
    err.status = 404;
    err.details = { success: false, message: "Outlet not found or not owned by you" };
    throw err;
  }

  return {
    success: true,
    message: "Outlet deleted successfully",
    data: formatOutletResponse(deleted),
  };

};

export const getOutletDashboard = async (merchantId, reqParams) => {


  const outletId = Number.parseInt(reqParams.id, 10);

  if (Number.isNaN(outletId)) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Invalid outlet ID" };
    throw err;
  }

  const dashboard = await MerchantOutlet.getOutletDashboard(outletId, merchantId);

  if (!dashboard) {
    const err = new Error('Service Error');
    err.status = 404;
    err.details = { success: false, message: "Outlet not found or not owned by you" };
    throw err;
  }

  return {
    success: true,
    data: dashboard,
  };

};

export const addOutletInventory = async (merchantId, body, reqParams) => {


  const outletId = Number.parseInt(reqParams.id, 10);

  // Normalize request body keys and values (trim whitespaces)
  body = normalizeBody(body);
  const amount = Number(body.amount || body.tokens || body.allocated_tokens || body.allocatedTokens);

  if (Number.isNaN(outletId)) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Invalid outlet ID" };
    throw err;
  }

  if (!amount || Number.isNaN(amount) || amount <= 0) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Amount must be a positive number" };
    throw err;
  }

  const result = await MerchantOutlet.requestOutletInventory(outletId, merchantId, amount);

  // Notify admin via database
  const { pool } = await import('../config/db.js');
  const merchantRes = await pool.query("SELECT full_name FROM users WHERE id = $1", [merchantId]);
  const merchantName = merchantRes.rows[0]?.full_name || 'A Merchant';

  const notifQuery = `
    INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
    VALUES ($1, $2, $3, $4, false)
    RETURNING *;
  `;
  const notifMessage = `${merchantName} requested ${amount} tokens for their outlet`;
  const notifData = JSON.stringify({
    requestId: result.requestId,
    outletId: outletId,
    amount: amount,
    type: 'outlet_inventory_request'
  });

  const notifRes = await pool.query(notifQuery, ['outlet_inventory_request', notifMessage, notifData, merchantId]);

  // Emit socket event
  const { getIo } = await import('../config/socket.js');
  const io = getIo();
  if (io) {
    io.to('admin').emit('new_notification', notifRes.rows[0]);
  }

  return {
    success: true,
    message: `Inventory request for ${amount} tokens submitted successfully`,
    data: result,
  };

};

export const createSupportTicket = async (merchantId, body) => {
  const { subject, message } = body;
  if (!subject || !message) {
    const err = new Error('Service Error');
    err.status = 400;
    err.details = { success: false, message: "Subject and message are required" };
    throw err;
  }

  const { pool } = await import('../config/db.js');
  try {
    const query = `
      INSERT INTO support_tickets (user_id, subject, message, status)
      VALUES ($1, $2, $3, 'open')
      RETURNING *;
    `;
    const values = [merchantId, body.subject, body.message];
    const { rows } = await pool.query(query, values);

    // Save notification for admin
    const notifQuery = `
      INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
      VALUES ($1, $2, $3, $4, false)
      RETURNING *;
    `;
    const notifMessage = `New support ticket: ${body.subject}`;
    const notifData = JSON.stringify({ ticketId: rows[0].id, subject: body.subject });
    const notifResult = await pool.query(notifQuery, ['support_ticket', notifMessage, notifData, merchantId]);

    // Emit live socket event
    emitToAdmin("new_notification", notifResult.rows[0]);

    return {
      success: true,
      message: "Support ticket created successfully",
      data: rows[0],
    };
  } catch (err) {
    throw err;
  }
};

export const getSupportTickets = async (merchantId) => {
  const { pool } = await import('../config/db.js');
  const result = await pool.query(
    `SELECT * FROM support_tickets WHERE user_id = $1 ORDER BY created_at DESC`,
    [merchantId]
  );

  return {
    success: true,
    data: result.rows,
  };
};

