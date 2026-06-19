/* cspell:ignore Superadmin ifsc IFSC ILIKE ilike LPAD lpad */
import { pool } from "../config/db.js";
import {
  insertUserQuery,
  findUserByEmailQuery,
  findUserByMobileQuery,
  findUserByAttendantQuery,
  findUserByStationAndAttendantQuery,
  findUserByMerchantIdQuery,
  findUserByStationIdQuery,
  findUserByIdQuery,
  insertOtpQuery,
  findOtpQuery,
  findOtpByCodeQuery,
  deleteOtpQuery,
  setForgotPasswordOtpQuery,
  findUserByForgotOtpQuery,
  clearForgotPasswordOtpQuery,
  resetPasswordQuery,
  updateCustomerProfileQuery,
  updateProfilePhotoQuery,
  deleteProfilePhotoQuery,
  changePasswordQuery,
  getAdminStatsQuery,
  getAdminCustomerListQuery,
  updateVerificationStatusQuery,
  updateUserStatusQuery,
  updateTokenUidQuery,
  getAdminMerchantStatsQuery,
  getAdminMerchantListQuery,
  updatePreMintStatusQuery,
  updateCustomerProfileUnifiedQuery,
  getProfileByIdQuery,
  // Pending Registrations (temp OTP table)
  upsertPendingRegistrationQuery,
  findPendingByOtpQuery,
  findPendingByEmailQuery,
  refreshPendingOtpQuery,
  deletePendingRegistrationQuery,
  // Legacy registration email-OTP (used by login guard resend path)
  setRegistrationOtpQuery,
  findUserByRegistrationOtpQuery,
  markEmailVerifiedQuery,
  // P2P Transfer
  findCustomerByCustomerIdQuery,
  insertTransferRequestQuery,
  insertTransferRequestTokenQuery,
  getPendingTransferRequestsQuery,
  getTransferRequestByIdQuery,
  updateTransferRequestStatusQuery,
  deductTokenBalanceQuery,
  addTokenBalanceQuery,
  insertTransactionQuery,
  getRecentTransfersQuery,
  getP2PStatsQuery,
  checkDuplicatePendingRequestQuery,
  getP2PTransactionsQuery,
  // Admin Customer Management (new spec)
  getAdminDashboardStatsQuery,
  getAdminCustomerListV2Query,
  getCustomerByCustomerIdQuery,
  assignCustomerIdQuery,
  updateCustomerStatusWithVerificationQuery,
  // Merchant Token Management
  insertMintTransactionQuery,
  getMerchantVerifyRequestsQuery,
  getMerchantInventoryQuery,
  getDenominationBreakdownQuery,
  getMerchantProfileQuery,
  updateMerchantProfileQuery,
  updateMerchantProfilePhotoQuery,
  getNotificationPreferencesQuery,
  updateNotificationPreferencesQuery,
  deleteMerchantProfilePhotoQuery,
  updateFuelProfileQuery,
  updateTransportProfileQuery,
  // Admin Merchant Management (new spec)
  getAdminMerchantManagementStatsQuery,
  getAdminMerchantListV2Query,
  getAdminMerchantDetailV2Query,
  updateMerchantStatusV2Query,
  // Merchant Token Request
  insertMerchantTokenRequestQuery,
  getMerchantTokenRequestsQuery,
  getPendingTokenRequestsForAdminQuery,
  getAllTokenRequestsForAdminQuery,
  getMerchantTokenRequestByIdQuery,
  markTokenAsUsedQuery,
  getCustomerDashboardStatsQuery,
  getCustomerRecentTransactionsQuery,
  getAdminGlobalStatsQuery,
  getAdminRecentMerchantsQuery,
  getAdminRecentFuelStationsQuery,
  // Token Management V2 dashboard queries
  getAdminTokensDashboardStatsQuery,
  getAdminTokensListQuery,
  getAdminTokenDetailsQuery,
  // Transactions and Compliance queries
  getAdminTransactionsDashboardStatsQuery,
  getAdminTransactionsListQuery,
  getAdminTransactionDetailsQuery,
  insertComplianceReportQuery,
  flagTransactionQuery,
  freezeUserAccountQuery,
  // Dynamic Token Mint Requests Queries
  insertDynamicTokenMintRequestQuery,
  insertNotificationQuery,
  getCustomerAllTransactionsQuery,
  getMerchantTransactionsStatsQuery,
  getMerchantTransactionsListBaseQuery
} from "../queries/userQueries.js";
import {
  insertFuelStationQuery,
  getAllFuelStationsQuery,
  getFuelStationStatsQuery,
  updateFuelStationQuery,
  deleteFuelStationQuery,
  getFuelAdminTopStatsQuery,
  getRevenuePerformanceQuery,
  getTokenRedemptionShareQuery,
  getFuelStationAnalyticsQuery
} from "../queries/fuelStationQueries.js";
import {
  getFuelDashboardStatsQuery,
  getRecentFuelTransactionsQuery,
  insertFuelTransactionQuery,
  updateFuelTransactionStatusQuery,
  getTodayFuelSettlementQuery,
} from "../queries/fuelQueries.js";
import {
  getMerchantNotificationsQuery,
  getMerchantAllNotificationsQuery,
  getLiveTransactionNotificationsQuery,
  getUnreadNotificationCountQuery,
  markNotificationAsReadQuery,
  markAllNotificationsAsReadQuery,
  getMerchantProfileExtendedQuery,
  getMerchantTransactionsQuery,
  getMerchantDailySettlementQuery,
  getSettlementHistoryQuery,
  getBankDetailsQuery,
  upsertBankDetailsQuery,
  upsertMerchantKycQuery,
  getMerchantKycStatusQuery,
  getAdminKycListQuery,
  getAdminKycStatsQuery,
  reviewMerchantKycQuery,
  getMerchantOutletsQuery,
  insertMerchantOutletQuery,
  updateMerchantOutletQuery,
  deleteMerchantOutletQuery,
} from "../queries/merchantQueries.js";

const User = {
  // Register a new customer
  registerCustomer: async (userData) => {
    const { fullName, email, mobileNumber, password } = userData;
    const values = [
      fullName,
      email,
      mobileNumber,
      password,
      "customer",
      null, // supermarket_name
      null, // merchant_name
      null, // address
      null, // station_id
      null, // attendant_id
      null, // shift
      null, // merchant_id
      null, // business_name
    ];
    const result = await pool.query(insertUserQuery, values);
    return result.rows[0];
  },

  // Register a new merchant (Promotes existing unverified record to active merchant)
  registerMerchant: async (merchantData) => {
    const { email } = merchantData;

    // Find the unverified user first
    const userResult = await pool.query("SELECT * FROM users WHERE email = $1 AND email_verified = FALSE", [email]);
    const user = userResult.rows[0];
    if (!user) throw new Error("Unverified merchant user not found");

    // Generate the formatted merchantId (e.g., MER001) and update the record
    const merchantIdStr = `MER${String(user.id).padStart(3, "0")}`;

    const updateResult = await pool.query(
      `UPDATE users 
             SET merchant_id = $1, status = 'pending', email_verified = TRUE, otp_code = NULL, otp_expires_at = NULL, updated_at = CURRENT_TIMESTAMP 
             WHERE id = $2 
             RETURNING 
                id,
                merchant_id AS "merchantId", 
                business_name AS "businessName", 
                full_name AS "applicant", 
                mobile_number AS "contact",
                TO_CHAR(created_at, 'YYYY-MM-DD') AS "date",
                status,
                'Not Requested' AS "pre-mint"`,
      [merchantIdStr, user.id],
    );

    return updateResult.rows[0];
  },

  // Register a new fuel attendant
  registerFuel: async (fuelData) => {
    const {
      fullName,
      email,
      mobileNumber,
      station_id,
      attendant_id,
      password,
      shift,
    } = fuelData;
    const values = [
      fullName || null,
      email || null,
      mobileNumber || null,
      password,
      "fuel",
      null, // supermarket_name
      null, // merchant_name
      null, // address
      station_id || null,
      attendant_id || null,
      shift || null,
      null, // merchant_id
      null, // business_name
    ];
    const result = await pool.query(insertUserQuery, values);
    return result.rows[0];
  },

  // Register a new admin
  registerAdmin: async (adminData) => {
    const { fullName, email, password } = adminData;
    const values = [
      fullName,
      email,
      null,
      password,
      "admin",
      null,
      null,
      null,
      null,
      null,
      null,
      null,
      null,
    ];
    const result = await pool.query(insertUserQuery, values);
    return result.rows[0];
  },

  // Register a new transport user (Promotes existing unverified record to active transport)
  registerTransport: async (transportData) => {
    const { email } = transportData;

    // Find the unverified user first
    const userResult = await pool.query("SELECT * FROM users WHERE email = $1 AND email_verified = FALSE", [email]);
    const user = userResult.rows[0];
    if (!user) throw new Error("Unverified transport user not found");

    const updateResult = await pool.query(
      `UPDATE users 
       SET email_verified = TRUE, status = 'active', otp_code = NULL, otp_expires_at = NULL, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $1 
       RETURNING 
          id, 
          full_name AS "fullName", 
          email, 
          mobile_number AS "mobileNumber", 
          role, 
          created_at`,
      [user.id],
    );

    return updateResult.rows[0];
  },

  // Promote pending fuel user to active after OTP verification
  registerFuelFromPending: async (fuelData) => {
    const { email } = fuelData;

    // Find the unverified fuel user
    const userResult = await pool.query(
      "SELECT * FROM users WHERE email = $1 AND email_verified = FALSE AND role = 'fuel'",
      [email]
    );
    const user = userResult.rows[0];
    if (!user) throw new Error("Unverified fuel user not found");

    // Dynamically generate the station ID (e.g. STN001)
    const stationIdStr = `STN${String(user.id).padStart(3, "0")}`;

    const updateResult = await pool.query(
      `UPDATE users 
       SET station_id = $1, email_verified = TRUE, status = 'active', otp_code = NULL, otp_expires_at = NULL, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING 
          id, 
          full_name AS "fullName", 
          email, 
          mobile_number AS "mobileNumber", 
          role, 
          station_id AS "stationId", 
          station_name AS "stationName", 
          attendant_id AS "attendantId", 
          shift, 
          address, 
          created_at`,
      [stationIdStr, user.id],
    );

    return updateResult.rows[0];
  },

  // Find user by email
  findByEmail: async (email) => {
    const result = await pool.query(findUserByEmailQuery, [email]);
    return result.rows[0];
  },

  // Find user by mobile
  findByMobile: async (mobile) => {
    const result = await pool.query(findUserByMobileQuery, [mobile]);
    return result.rows[0];
  },

  // Find user by attendant id
  findByAttendant: async (attendantId) => {
    const result = await pool.query(findUserByAttendantQuery, [attendantId]);
    return result.rows[0];
  },

  // Find fuel attendant by station and attendant ID
  findByStationAndAttendant: async (stationId, attendantId) => {
    const result = await pool.query(findUserByStationAndAttendantQuery, [
      stationId,
      attendantId,
    ]);
    return result.rows[0];
  },

  // Find merchant by their generated Merchant ID (e.g., MER0001)
  findByMerchantId: async (merchantId) => {
    const result = await pool.query(findUserByMerchantIdQuery, [merchantId]);
    return result.rows[0];
  },

  // Find fuel station by station ID
  findByStationId: async (stationId) => {
    const result = await pool.query(findUserByStationIdQuery, [stationId]);
    return result.rows[0];
  },

  // Find user by ID
  findById: async (id) => {
    const result = await pool.query(findUserByIdQuery, [id]);
    return result.rows[0];
  },

  // Store OTP
  storeOtp: async (userId, otp, expiresAt) => {
    await pool.query(deleteOtpQuery, [userId]); // Clear old OTPs
    await pool.query(insertOtpQuery, [userId, otp, expiresAt]);
  },

  // Verify OTP (with user_id + otp)
  verifyOtp: async (userId, otp) => {
    const result = await pool.query(findOtpQuery, [userId, otp]);
    return result.rows.length > 0;
  },

  // Verify OTP by code only — returns the OTP record including user_id
  verifyOtpByCode: async (otp) => {
    const result = await pool.query(findOtpByCodeQuery, [otp]);
    return result.rows[0] || null;
  },

  // Clear OTP after use (login OTP table)
  clearOtp: async (userId) => {
    await pool.query(deleteOtpQuery, [userId]);
  },

  // ── Consolidated Registration Methods (Directly on users table) ────────

  // Upsert a pending record with OTP directly in the users table
  upsertPending: async ({ fullName, email, mobileNumber, password, otp, role, extraData }) => {
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes
    const values = [
      fullName,
      email,
      mobileNumber || null,
      password,
      role || 'customer',
      otp,
      expiresAt,
      extraData ? JSON.stringify(extraData) : null,
      extraData?.supermarket_name || null,
      fullName || null,
      extraData?.address || null,
      extraData?.station_id || null,
      extraData?.attendant_id || null,
      extraData?.shift || null,
      null, // merchant_id (generated on verify)
      extraData?.supermarket_name || null, // business_name
      extraData?.station_name || null,     // station_name (fuel role)
    ];
    const result = await pool.query(upsertPendingRegistrationQuery, values);
    return result.rows[0] || null;
  },

  // Find a pending record by a still-valid OTP
  findPendingByOtp: async (otp) => {
    const result = await pool.query(findPendingByOtpQuery, [otp]);
    return result.rows[0] || null;
  },

  // Find a pending record by email (for resend OTP)
  findPendingByEmail: async (email) => {
    const result = await pool.query(findPendingByEmailQuery, [email]);
    return result.rows[0] || null;
  },

  // Refresh OTP on an existing pending row (2-min expiry)
  refreshPendingOtp: async (email, otp) => {
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000);
    const result = await pool.query(refreshPendingOtpQuery, [
      otp,
      expiresAt,
      email,
    ]);
    return result.rows[0] || null;
  },

  // Delete pending record after successful verification
  deletePending: async (email) => {
    await pool.query(deletePendingRegistrationQuery, [email]);
  },

  // Promote pending record → users table (called after OTP verified)
  promoteToUser: async ({ email }) => {
    // Find the unverified user
    const userResult = await pool.query("SELECT * FROM users WHERE email = $1 AND email_verified = FALSE", [email]);
    const user = userResult.rows[0];
    if (!user) throw new Error("Unverified user not found");

    // Generate the formatted customerId (e.g., CUS001) and update the record
    const customerIdStr = `CUS${String(user.id).padStart(3, "0")}`;

    const updateResult = await pool.query(
      `UPDATE users 
       SET customer_id = $1, email_verified = TRUE, status = 'active', otp_code = NULL, otp_expires_at = NULL, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2 
       RETURNING 
          id, 
          full_name AS "fullName", 
          email, 
          mobile_number AS "mobileNumber", 
          role, 
          customer_id AS "customerId",
          created_at`,
      [customerIdStr, user.id],
    );

    return updateResult.rows[0];
  },

  // ── Registration Email OTP Methods (legacy — used for login guard resend) ──────────

  // Set a registration OTP on the newly-created customer row (2-min expiry)
  setRegistrationOtp: async (userId, otp) => {
    const expiresAt = new Date(Date.now() + 2 * 60 * 1000); // 2 minutes
    const result = await pool.query(setRegistrationOtpQuery, [
      otp,
      expiresAt,
      userId,
    ]);
    return result.rows[0] || null;
  },

  // Find an unverified customer by their valid registration OTP
  findByRegistrationOtp: async (otp) => {
    const result = await pool.query(findUserByRegistrationOtpQuery, [otp]);
    return result.rows[0] || null;
  },

  // Mark email as verified and clear OTP — returns updated user row
  markEmailVerified: async (userId) => {
    const result = await pool.query(markEmailVerifiedQuery, [userId]);
    return result.rows[0] || null;
  },

  // ── Forgot Password Methods ─────────────────────────────────────────────

  // Store OTP directly on the user row (120 second expiry)
  setForgotPasswordOtp: async (email, otp) => {
    const expiresAt = new Date(Date.now() + 120 * 1000); // 120 seconds
    const result = await pool.query(setForgotPasswordOtpQuery, [
      otp,
      expiresAt,
      email,
    ]);
    return result.rows[0] || null;
  },

  // Find user with a valid forgot-password OTP
  findByForgotOtp: async (otp) => {
    const result = await pool.query(findUserByForgotOtpQuery, [otp]);
    return result.rows[0] || null;
  },

  // Clear OTP after use
  clearForgotPasswordOtp: async (userId) => {
    await pool.query(clearForgotPasswordOtpQuery, [userId]);
  },

  // Reset password and clear OTP
  resetPassword: async (userId, hashedPassword) => {
    const result = await pool.query(resetPasswordQuery, [
      hashedPassword,
      userId,
    ]);
    return result.rows[0];
  },

  // ── Customer Profile Methods ────────────────────────────────────────────

  // Update profile fields
  updateProfile: async (
    userId,
    { mobileNumber, date_of_birth, gender, location },
  ) => {
    const result = await pool.query(updateCustomerProfileQuery, [
      mobileNumber || null,
      date_of_birth || null,
      gender || null,
      location || null,
      userId,
    ]);
    return result.rows[0];
  },

  // Update profile photo (stores file path/URL)
  updateProfilePhoto: async (userId, photoPath) => {
    const result = await pool.query(updateProfilePhotoQuery, [
      photoPath,
      userId,
    ]);
    return result.rows[0];
  },

  // Delete profile photo
  deleteProfilePhoto: async (userId) => {
    const result = await pool.query(deleteProfilePhotoQuery, [userId]);
    return result.rows[0];
  },

  // Change password (requires current password verified before calling)
  changePassword: async (userId, hashedPassword) => {
    const result = await pool.query(changePasswordQuery, [
      hashedPassword,
      userId,
    ]);
    return result.rows[0];
  },
  // ── Admin Methods ──────────────────────────────────────────────────────

  // Get dashboard stats
  getAdminStats: async () => {
    const result = await pool.query(getAdminStatsQuery);
    return result.rows[0];
  },

  // Get customer list for admin
  getAdminCustomerList: async () => {
    const result = await pool.query(getAdminCustomerListQuery);
    return result.rows;
  },

  // Update verification status (pending, verified, rejected)
  updateVerification: async (userId, status) => {
    const result = await pool.query(updateVerificationStatusQuery, [
      status,
      userId,
    ]);
    return result.rows[0];
  },

  // Update user account status (active, suspended, block)
  updateStatus: async (userId, status) => {
    const result = await pool.query(updateUserStatusQuery, [status, userId]);
    return result.rows[0];
  },

  // Assign Token UID to a customer
  assignTokenUid: async (userId, tokenUid) => {
    const result = await pool.query(updateTokenUidQuery, [tokenUid, userId]);
    return result.rows[0];
  },

  // ── Admin Merchant Methods ───────────────────────────────────────────────

  // Get merchant dashboard stats
  getAdminMerchantStats: async () => {
    const result = await pool.query(getAdminMerchantStatsQuery);
    return result.rows[0];
  },

  // Get merchant list for admin
  getAdminMerchantList: async () => {
    const result = await pool.query(getAdminMerchantListQuery);
    return result.rows;
  },

  // Update pre-mint status (approved, rejected, pending)
  updatePreMintStatus: async (userId, status) => {
    const result = await pool.query(updatePreMintStatusQuery, [status, userId]);
    return result.rows[0];
  },

  // ── Unified Profile Methods (all roles) ────────────────────────────────────

  // Get full profile for any role
  getProfile: async (userId) => {
    const result = await pool.query(getProfileByIdQuery, [userId]);
    return result.rows[0];
  },

  // Update customer profile fields
  updateCustomerProfile: async (
    userId,
    { fullName, mobileNumber, date_of_birth, gender, location },
  ) => {
    const result = await pool.query(updateCustomerProfileUnifiedQuery, [
      fullName || null,
      mobileNumber || null,
      date_of_birth || null,
      gender || null,
      location || null,
      userId,
    ]);
    return result.rows[0];
  },

  // Update merchant profile fields
  updateMerchantProfile: async (
    userId,
    { businessName, mobileNumber, address },
  ) => {
    const result = await pool.query(updateMerchantProfileQuery, [
      businessName || null,
      mobileNumber || null,
      address || null,
      userId,
    ]);
    return result.rows[0];
  },

  // Update fuel profile fields
  updateFuelProfile: async (userId, { fullName, mobileNumber, shift, address }) => {
    const result = await pool.query(updateFuelProfileQuery, [
      fullName || null,
      mobileNumber || null,
      shift || null,
      userId,
      address || null
    ]);

    if (result.rows[0] && result.rows[0].station_id) {
      await pool.query(`
        UPDATE fuel_stations 
        SET phone_number = COALESCE($1, phone_number),
            street_address = COALESCE($2, street_address),
            updated_at = CURRENT_TIMESTAMP
        WHERE station_id = $3
      `, [mobileNumber || null, address || null, result.rows[0].station_id]);
    }

    return result.rows[0];
  },

  // Update transport profile fields
  updateTransportProfile: async (userId, { fullName, mobileNumber }) => {
    const result = await pool.query(updateTransportProfileQuery, [
      fullName || null,
      mobileNumber || null,
      userId,
    ]);
    return result.rows[0];
  },
};

export const FuelStation = {
  // Add a new fuel station
  create: async (stationData) => {
    const {
      name,
      location,
      fuel_available,
      total_capacity,
      pumps,
      staff,
      status,
      revenue,
    } = stationData;
    const values = [
      name,
      location,
      fuel_available,
      total_capacity,
      pumps,
      staff,
      status || "active",
      revenue || 0,
    ];
    const result = await pool.query(insertFuelStationQuery, values);
    return result.rows[0];
  },

  // Get all fuel stations
  getAll: async () => {
    const result = await pool.query(getAllFuelStationsQuery);
    return result.rows;
  },

  // Get aggregated dashboard stats
  getStats: async () => {
    const result = await pool.query(getFuelStationStatsQuery);
    return result.rows[0];
  },

  // Update a fuel station by ID
  update: async (id, stationData) => {
    const {
      name,
      location,
      fuel_available,
      total_capacity,
      pumps,
      staff,
      status,
      revenue,
    } = stationData;
    const values = [
      name,
      location,
      fuel_available,
      total_capacity,
      pumps,
      staff,
      status,
      revenue,
      id,
    ];
    const result = await pool.query(updateFuelStationQuery, values);
    return result.rows[0];
  },

  // Delete a fuel station by ID
  delete: async (id) => {
    let numericId = parseInt(id, 10);
    let userDeleted = null;
    let stationDeleted = null;

    if (!isNaN(numericId)) {
      // 1. Check if there is a user with this id and role = 'fuel'
      const userRes = await pool.query("SELECT id, role, full_name, station_id FROM users WHERE id = $1 AND role = 'fuel'", [numericId]);
      if (userRes.rows.length > 0) {
        const userObj = userRes.rows[0];
        // Delete the user
        await pool.query("DELETE FROM users WHERE id = $1", [numericId]);
        userDeleted = userObj;

        // Delete from fuel_stations using station_id or station_name
        const deleteStationRes = await pool.query(
          "DELETE FROM fuel_stations WHERE station_id = $1 OR LOWER(TRIM(station_name)) = LOWER(TRIM($2)) RETURNING *",
          [userObj.station_id, userObj.full_name]
        );
        stationDeleted = deleteStationRes.rows[0];
      } else {
        // No user found, delete from fuel_stations table by id directly
        const deleteStationRes = await pool.query("DELETE FROM fuel_stations WHERE id = $1 RETURNING *", [numericId]);
        stationDeleted = deleteStationRes.rows[0];
      }
    } else {
      // It's a string, treat it as station_id
      // Find and delete the user with this station_id
      const userRes = await pool.query("DELETE FROM users WHERE station_id = $1 AND role = 'fuel' RETURNING *", [id]);
      userDeleted = userRes.rows[0];

      // Delete from fuel_stations
      const deleteStationRes = await pool.query("DELETE FROM fuel_stations WHERE station_id = $1 RETURNING *", [id]);
      stationDeleted = deleteStationRes.rows[0];
    }

    return userDeleted || stationDeleted;
  },
};

export default User;

export const Transfer = {
  // Search a customer by their CUS-prefixed ID
  findCustomerByCustomerId: async (customerId) => {
    const result = await pool.query(findCustomerByCustomerIdQuery, [
      customerId,
    ]);
    return result.rows[0] || null;
  },

  // Create a new transfer request (PENDING)
  createRequest: async (senderId, receiverId, totalAmount, tokenUid = null) => {
    const auditMetadata = tokenUid ? JSON.stringify({ source_token_uid: tokenUid }) : '{}';
    const result = await pool.query(insertTransferRequestQuery, [
      senderId,
      receiverId,
      totalAmount,
      auditMetadata
    ]);
    return result.rows[0];
  },

  // Insert token line items for a transfer request
  addToken: async (transferRequestId, tokenValue, quantity, subtotal) => {
    const result = await pool.query(insertTransferRequestTokenQuery, [
      transferRequestId,
      tokenValue,
      quantity,
      subtotal,
    ]);
    return result.rows[0];
  },

  // Get pending requests where the logged-in user is the receiver
  getPendingForReceiver: async (receiverId) => {
    const result = await pool.query(getPendingTransferRequestsQuery, [
      receiverId,
    ]);
    return result.rows;
  },

  // Get a single request with joined sender/receiver balance info
  getById: async (transferRequestId) => {
    const result = await pool.query(getTransferRequestByIdQuery, [
      transferRequestId,
    ]);
    return result.rows[0] || null;
  },

  // Update request status (PENDING → SUCCESS / REJECTED / FAILED)
  updateStatus: async (transferRequestId, status) => {
    const result = await pool.query(updateTransferRequestStatusQuery, [
      status,
      transferRequestId,
    ]);
    return result.rows[0];
  },

  // Deduct balance from sender's wallet
  deductBalance: async (userId, amount) => {
    const result = await pool.query(deductTokenBalanceQuery, [amount, userId]);
    return result.rows[0];
  },

  // Add balance to receiver's wallet
  addBalance: async (userId, amount) => {
    const result = await pool.query(addTokenBalanceQuery, [amount, userId]);
    return result.rows[0];
  },

  // Insert a transaction history record
  createTransaction: async (userId, type, amount, referenceId) => {
    const result = await pool.query(insertTransactionQuery, [
      userId,
      type,
      amount,
      referenceId,
    ]);
    return result.rows[0];
  },

  // Get recent transfers for a customer (sent or received)
  getRecentTransfers: async (userId) => {
    const result = await pool.query(getRecentTransfersQuery, [userId]);
    return result.rows.map((row) => {
      return {
        id: row.id,
        amount: Number.parseFloat(row.amount),
        type: row.type,
        otherPartyName:
          row.type === "TRANSFERRED" ? row.receiverName : row.senderName,
        otherPartyId:
          row.type === "TRANSFERRED"
            ? row.receiverCustomerId
            : row.senderCustomerId,
        date: row.date,
        createdAt: row.createdAt,
      };
    });
  },

  // Get total transferred and received amounts
  getStats: async (userId) => {
    const result = await pool.query(getP2PStatsQuery, [userId]);
    return result.rows[0];
  },

  // Check for an existing PENDING request between sender & receiver
  checkDuplicate: async (senderId, receiverId) => {
    const result = await pool.query(checkDuplicatePendingRequestQuery, [
      senderId,
      receiverId,
    ]);
    return result.rows.length > 0;
  },
};

// ─── Merchant Token Helpers to reduce Cognitive Complexity ──────────────────
async function validateMerchantBalance(client, merchantId, tokenType, totalValue) {
  const balanceResult = await client.query(
    'SELECT token_balance, dynamic_balance FROM users WHERE id = $1',
    [merchantId]
  );
  const row = balanceResult.rows[0];
  if (!row) {
    throw new Error("Merchant not found");
  }

  if (tokenType === 'dynamic') {
    const dynamicBalance = Number.parseFloat(row.dynamic_balance || 0);
    if (dynamicBalance < totalValue) {
      throw new Error("Insufficient dynamic token limit. Please request dynamic tokens from Admin.");
    }
  } else {
    const tokenBalance = Number.parseFloat(row.token_balance || 0);
    if (tokenBalance < totalValue) {
      throw new Error("Insufficient pre-minted wallet balance.");
    }
  }
}

async function processPreMintedTokens(client, tokenIds, merchantId) {
  if (!tokenIds || !Array.isArray(tokenIds) || tokenIds.length === 0) {
    throw new Error("Token IDs are required for pre-minted mode");
  }

  const processed = [];
  for (const tid of tokenIds) {
    const markResult = await client.query(markTokenAsUsedQuery, [tid, merchantId]);
    if (markResult.rows.length === 0) {
      throw new Error(`Token ${tid} is not available or already used`);
    }
    processed.push(tid);
  }
  return processed;
}

export const MerchantToken = {
  // Fetch dashboard statistics
  getDashboardStats: async (merchantId) => {
    // 1. Fetch the merchant's profile info (both token_balance and dynamic_balance)
    const merchantRes = await pool.query(
      'SELECT token_balance, dynamic_balance FROM users WHERE id = $1',
      [merchantId]
    );
    const merchantInfo = merchantRes.rows[0] || {};

    // dfsBlanksTokens: Count of fixed/pre-minted tokens available to the merchant (owner_id = merchantId, token_type = 'pre_minted', status = 'available')
    const dfsBlanksRes = await pool.query(
      "SELECT COUNT(*)::INT AS count FROM tokens WHERE owner_id = $1 AND token_type = 'pre_minted' AND status = 'available'",
      [merchantId]
    );
    const dfsBlanksTokens = dfsBlanksRes.rows[0]?.count || 0;

    // availableBalance: Format the dynamic_balance as currency (e.g. "$570")
    const dynamicBalanceVal = Number(merchantInfo.dynamic_balance || 0);
    const availableBalance = "$" + dynamicBalanceVal.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

    // todaysRevenue: sum amount of MINT transactions today
    const todaysRevenueRes = await pool.query(
      "SELECT COALESCE(SUM(amount), 0)::NUMERIC AS total FROM transactions WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS' AND DATE(created_at) = CURRENT_DATE",
      [merchantId]
    );
    const todaysRevenue = Number(todaysRevenueRes.rows[0]?.total || 0);

    // todaysMinted: sum quantities minted today
    const todaysMintedRes = await pool.query(
      "SELECT COALESCE(SUM(COALESCE((audit_metadata->>'number_of_tokens')::INTEGER, (audit_metadata->>'quantity')::INTEGER, 0)), 0)::INT AS total FROM transactions WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS' AND DATE(created_at) = CURRENT_DATE",
      [merchantId]
    );
    const todaysMinted = todaysMintedRes.rows[0]?.total || 0;

    // totalTokenMinted: sum quantities minted ever
    const totalTokenMintedRes = await pool.query(
      "SELECT COALESCE(SUM(COALESCE((audit_metadata->>'number_of_tokens')::INTEGER, (audit_metadata->>'quantity')::INTEGER, 0)), 0)::INT AS total FROM transactions WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS'",
      [merchantId]
    );
    const totalTokenMinted = totalTokenMintedRes.rows[0]?.total || 0;

    // activeTokens: count active tokens in circulation minted by the merchant
    const activeTokensRes = await pool.query(
      "SELECT COUNT(*)::INT AS count FROM tokens WHERE owner_id IN (SELECT receiver_id FROM transactions WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS') AND status = 'active'",
      [merchantId]
    );
    const activeTokens = activeTokensRes.rows[0]?.count || 0;

    // pendingTokens: count of pending dynamic mint requests by this merchant
    const pendingTokensRes = await pool.query(
      "SELECT COUNT(*)::INT AS count FROM transactions WHERE sender_id = $1 AND type = 'MINT' AND status = 'PENDING' AND (audit_metadata->>'is_dynamic_mint_request')::boolean = true",
      [merchantId]
    );
    const pendingTokens = pendingTokensRes.rows[0]?.count || 0;

    // redeemedTokens: count successful REDEEM transactions where sender_id is a customer who received tokens from this merchant
    const redeemedTokensRes = await pool.query(
      "SELECT COUNT(*)::INT AS count FROM transactions WHERE sender_id IN (SELECT receiver_id FROM transactions WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS') AND type = 'REDEEM' AND status = 'SUCCESS'",
      [merchantId]
    );
    const redeemedTokens = redeemedTokensRes.rows[0]?.count || 0;

    // revenueGraph: Mon-Sun weekly revenue distribution
    const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const revenueGraph = daysOfWeek.map(day => ({ day, revenue: 0 }));

    const weekRes = await pool.query(`
      SELECT 
          TRIM(TO_CHAR(created_at, 'Dy')) AS day,
          COALESCE(SUM(amount), 0)::NUMERIC AS revenue
      FROM transactions
      WHERE sender_id = $1
        AND type = 'MINT'
        AND status = 'SUCCESS'
        AND created_at >= DATE_TRUNC('week', CURRENT_DATE)
      GROUP BY TRIM(TO_CHAR(created_at, 'Dy'))
    `, [merchantId]);

    weekRes.rows.forEach(row => {
      const found = revenueGraph.find(d => d.day.toLowerCase() === row.day.toLowerCase());
      if (found) {
        found.revenue = Number(row.revenue);
      }
    });

    // recentTransactions: union of Mint, Redeem, Verify, and Customer Payments
    const recentTxRes = await pool.query(`
      WITH all_merchant_tx AS (
          -- 1. Mint transactions
          SELECT 
              u.full_name AS "name",
              'Mint' AS "type",
              t.amount::NUMERIC AS "amount",
              CASE WHEN t.status = 'PENDING' THEN 'pending' ELSE 'completed' END AS "status",
              'TXN' || LPAD(t.id::text, 3, '0') AS "transactionId",
              t.created_at AS "timestamp",
              t.audit_metadata->>'token_id' AS "tokenId",
              t.audit_metadata->>'dfs_id' AS "dfsId",
              'CUS' || LPAD(t.receiver_id::text, 3, '0') AS "customerId"
          FROM transactions t
          JOIN users u ON u.id = t.receiver_id
          WHERE t.sender_id = $1
            AND t.type = 'MINT'
            AND (t.audit_metadata->>'is_inventory_request') IS NULL
            AND (
              (t.audit_metadata->>'is_dynamic_mint_request') IS NULL
              OR t.status = 'SUCCESS'
            )

          UNION ALL

          -- 2. Verify requests
          SELECT 
              'Verification' AS "name",
              'Verify' AS "type",
              t.amount::NUMERIC AS "amount",
              LOWER(t.status) AS "status",
              'DYN' || LPAD(t.id::text, 3, '0') AS "transactionId",
              t.created_at AS "timestamp",
              t.audit_metadata->>'token_id' AS "tokenId",
              t.audit_metadata->>'dfs_id' AS "dfsId",
              'CUS' || LPAD(t.receiver_id::text, 3, '0') AS "customerId"
          FROM transactions t
          WHERE t.sender_id = $1
            AND t.type = 'MINT'
            AND t.status IN ('PENDING', 'rejected')
            AND (t.audit_metadata->>'is_dynamic_mint_request')::boolean = true

          UNION ALL

          -- 3. Redeem transactions
          SELECT 
              u.full_name AS "name",
              'Redeem' AS "type",
              t.amount::NUMERIC AS "amount",
              CASE WHEN t.status = 'SUCCESS' THEN 'completed' ELSE 'pending' END AS "status",
              'TXN' || LPAD(t.id::text, 3, '0') AS "transactionId",
              t.created_at AS "timestamp",
              t.audit_metadata->>'token_id' AS "tokenId",
              t.audit_metadata->>'dfs_id' AS "dfsId",
              'CUS' || LPAD(t.sender_id::text, 3, '0') AS "customerId"
          FROM transactions t
          JOIN users u ON u.id = t.sender_id
          WHERE t.type = 'REDEEM'
            AND t.sender_id IN (
                SELECT receiver_id 
                FROM transactions 
                WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS'
            )

          UNION ALL

          -- 4. Customer payments to this merchant (DEBIT)
          SELECT 
              u.full_name AS "name",
              'Payment' AS "type",
              t.amount::NUMERIC AS "amount",
              CASE WHEN t.status = 'SUCCESS' THEN 'completed' ELSE 'pending' END AS "status",
              'TXN' || LPAD(t.id::text, 3, '0') AS "transactionId",
              t.created_at AS "timestamp",
              t.audit_metadata->>'token_id' AS "tokenId",
              t.audit_metadata->>'dfs_id' AS "dfsId",
              'CUS' || LPAD(t.sender_id::text, 3, '0') AS "customerId"
          FROM transactions t
          JOIN users u ON u.id = t.sender_id
          WHERE t.receiver_id = $1
            AND t.type = 'DEBIT'
            AND t.status = 'SUCCESS'
            AND (t.audit_metadata->>'payment_type') = 'merchant_payment'
      )
      SELECT 
          "name",
          "type",
          "amount",
          "status",
          "transactionId",
          "timestamp",
          "tokenId",
          "dfsId",
          "customerId"
      FROM all_merchant_tx
      ORDER BY "timestamp" DESC
      LIMIT 10
    `, [merchantId]);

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

    const recentTransactions = recentTxRes.rows.map(tx => ({
      name: tx.name,
      type: tx.type,
      amount: "$" + Number(tx.amount).toFixed(0),
      status: tx.status,
      transactionId: tx.transactionId,
      time: getRelativeTime(tx.timestamp),
      tokenId: tx.tokenId || null,
      dfsId: tx.dfsId || null,
      customerId: tx.customerId || null
    }));

    // -- Outlet specific stats --
    const totalOutletsRes = await pool.query(
      "SELECT COUNT(*)::INT AS count FROM users WHERE parent_id = $1 AND role = 'merchant_outlet' AND status = 'active'",
      [merchantId]
    );
    const totalOutlets = totalOutletsRes.rows[0]?.count || 0;

    const outletsRes = await pool.query(
      "SELECT id, full_name as name, token_balance as allocated_tokens FROM users WHERE parent_id = $1 AND role = 'merchant_outlet' AND status = 'active'",
      [merchantId]
    );

    const totalDfsTokens = outletsRes.rows.reduce((sum, o) => sum + Number(o.allocated_tokens || 0), 0);

    const outletTransactionsRes = await pool.query(
      `SELECT 
          o.full_name AS outlet_name,
          COALESCE(SUM(t.amount), 0)::NUMERIC AS revenue,
          COALESCE(SUM(COALESCE((t.audit_metadata->>'number_of_tokens')::INTEGER, (t.audit_metadata->>'quantity')::INTEGER, 0)), 0)::INT AS tokens_minted
       FROM users o
       LEFT JOIN transactions t ON t.sender_id = $1 AND t.type = 'MINT' AND t.status = 'SUCCESS' AND (t.audit_metadata->>'outlet_id')::text = o.id::text
       WHERE o.parent_id = $1 AND o.role = 'merchant_outlet' AND o.status = 'active'
       GROUP BY o.id, o.full_name`,
      [merchantId]
    );

    const revenueDistribution = outletTransactionsRes.rows.map(row => ({
      outlet: row.outlet_name,
      revenue: Number(row.revenue)
    }));

    const tokensMintedByOutlet = outletTransactionsRes.rows.map(row => ({
      outlet: row.outlet_name,
      tokens: Number(row.tokens_minted)
    }));

    const dfsFixedTokenUsage = outletsRes.rows.map(row => ({
      name: row.name,
      value: Number(row.allocated_tokens)
    }));

    return {
      dfsBlanksTokens: Number(dfsBlanksTokens),
      availableBalance,
      todaysRevenue,
      totalDailyRevenue: todaysRevenue, // mapped for UI
      totalOutlets,
      totalDfsTokens,
      todaysMinted: Number(todaysMinted),
      totalTokenMinted: Number(totalTokenMinted),
      activeTokens: Number(activeTokens),
      pendingTokens: Number(pendingTokens),
      redeemedTokens: Number(redeemedTokens),
      revenueGraph,
      revenueDistribution,
      tokensMintedByOutlet,
      dfsFixedTokenUsage,
      recentTransactions
    };
  },


  // Unified Token verification and details fetching
  verifyTokenUnified: async (tokenId) => {
    // 1. Search active fuel tokens in unified tokens table (customer active tokens)
    const fuelRes = await pool.query(
      `SELECT tk.*, u.full_name AS "customerName", u.role AS "ownerRole"
       FROM tokens tk
       JOIN users u ON u.id = tk.owner_id
       WHERE tk.token_uid = $1 OR ('TO' || tk.owner_id || RIGHT(tk.id::text, 4)) = $1`,
      [tokenId]
    );

    if (fuelRes.rows.length > 0) {
      const row = fuelRes.rows[0];
      let listStatus = "Verified";
      let detailStatus = "Active";
      if (row.status === 'used' || row.status === 'burnt') {
        listStatus = "Invalid";
        detailStatus = "Inactive";
      } else if (row.status === 'lost') {
        listStatus = "Invalid";
        detailStatus = "Lost/Stolen";
      } else if (row.status === 'available') {
        listStatus = "Pending";
        detailStatus = "Pending";
      }

      let tokenTypeLabel = 'Fuel';
      if (row.token_type === 'pre_minted') {
        tokenTypeLabel = 'Pre-Minted';
      } else if (row.token_type === 'dynamic') {
        tokenTypeLabel = 'Dynamic';
      }

      return {
        customerName: row.customerName,
        tokenId: row.token_uid,
        tokenValue: `$${Number(row.denomination).toFixed(2)}`,
        tokenValueRaw: Number(row.denomination),
        tokenType: tokenTypeLabel,
        mintedDate: new Date(row.created_at).toLocaleDateString('en-GB'),
        currentStatus: detailStatus,
        status: listStatus,
        createdAt: row.created_at,
        sourceTable: 'tokens'
      };
    }

    // 2. Search in transactions for dynamic mint requests
    const dynamicRes = await pool.query(
      `SELECT t.*, u.full_name AS "customerName"
       FROM transactions t
       JOIN users u ON u.id = t.receiver_id
       WHERE (t.audit_metadata->>'is_dynamic_mint_request')::boolean = true
         AND (t.audit_metadata->>'token_id' = $1 OR t.id::text = $1)`,
      [tokenId]
    );

    if (dynamicRes.rows.length > 0) {
      const row = dynamicRes.rows[0];
      let listStatus = "Pending";
      let detailStatus = "Pending";
      if (row.status === 'SUCCESS') {
        listStatus = "Verified";
        detailStatus = "Active";
      } else if (row.status === 'REJECTED') {
        listStatus = "Invalid";
        detailStatus = "Invalid";
      }

      return {
        customerName: row.customerName,
        tokenId: row.audit_metadata?.token_id || `DYN-${row.id}`,
        tokenValue: `$${Number(row.amount).toFixed(2)}`,
        tokenValueRaw: Number(row.amount),
        tokenType: "Dynamic",
        mintedDate: new Date(row.created_at).toLocaleDateString('en-GB'),
        currentStatus: detailStatus,
        status: listStatus,
        createdAt: row.created_at,
        sourceTable: 'transactions'
      };
    }

    return null;
  },

  // Verify Token by ID
  verifyToken: async (tokenId) => {
    return await MerchantToken.verifyTokenUnified(tokenId);
  },

  // Get Token Request Detail
  getRequestDetail: async (tokenId) => {
    return await MerchantToken.verifyTokenUnified(tokenId);
  },

  // Get Verify Request List for Merchant
  getVerifyRequests: async (merchantId) => {
    const result = await pool.query(getMerchantVerifyRequestsQuery, [merchantId]);
    return result.rows.map(row => {
      let listStatus = "Pending";
      let detailStatus = "Pending";
      if (row.status === 'approved') {
        listStatus = "Verified";
        detailStatus = "Active";
      } else if (row.status === 'rejected') {
        listStatus = "Invalid";
        detailStatus = "Invalid";
      }

      return {
        id: row.id,
        customerName: row.customerName,
        tokenId: row.tokenId,
        tokenValue: `$${Number(row.totalValue).toFixed(2)}`,
        tokenValueRaw: Number(row.totalValue),
        status: listStatus,
        currentStatus: detailStatus,
        createdAt: row.createdAt
      };
    });
  },

  // Get Merchant Inventory — returns UI-matching format with both token types
  getInventory: async (merchantId) => {
    const statsRes = await pool.query(getMerchantInventoryQuery, [merchantId]);
    const breakdown = await pool.query(getDenominationBreakdownQuery, [merchantId]);

    const stats = statsRes.rows[0] || {};
    const totalValue = Number(stats.totalAvailableValue || 0);
    const totalUnits = Number(stats.totalAvailableUnits || 0);
    const denominationCount = Number(stats.denominationCount || 0);

    const breakdownData = breakdown.rows.map((b) => ({
      denomination: Number(b.denomination),
      tokenType: b.tokenType,
      totalValue: Number(b.denomination) * Number(b.availableTokens),
      availableTokens: Number(b.availableTokens),
      usedTokens: Number(b.usedTokens),
      totalTokens: Number(b.totalTokens),
    }));

    return {
      totalValue,
      totalUnits,
      denominations: denominationCount,
      breakdown: breakdownData,
    };
  },

  // 1. Merchant requests inventory from Superadmin
  createInventoryRequest: async (data) => {
    const { merchantId, tokenType, denomination, quantity } = data;
    const totalValue = Number.parseFloat(denomination) * Number.parseInt(quantity, 10);
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const result = await client.query(insertMerchantTokenRequestQuery, [
        merchantId, tokenType, denomination, quantity, totalValue
      ]);
      await client.query(
        `UPDATE users 
         SET pre_mint_status = 'pending', 
             pre_mint_amount = $1, 
             updated_at = CURRENT_TIMESTAMP 
         WHERE id = $2`,
        [totalValue, merchantId]
      );
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // 2. Merchant views their own requests
  getRequests: async (merchantId) => {
    const result = await pool.query(getMerchantTokenRequestsQuery, [merchantId]);
    return result.rows;
  },

  // Get single request by ID
  getRequestById: async (requestId) => {
    const result = await pool.query(getMerchantTokenRequestByIdQuery, [requestId]);
    return result.rows[0];
  },

  // Create Dynamic Token Minting Request (DFS Admin approval queue)
  createDynamicMintRequest: async (data) => {
    const { merchantId, customerId, tokenDenomination, numberOfTokens, totalValue, tokenId } = data;
    const result = await pool.query(insertDynamicTokenMintRequestQuery, [
      merchantId,
      customerId,
      Number.parseFloat(tokenDenomination),
      Number.parseInt(numberOfTokens, 10),
      Number.parseFloat(totalValue),
      tokenId
    ]);
    return result.rows[0];
  },

  // 3. Merchant Mints Token for Customer
  // data: { merchantId, customerId, tokenType, tokenDenomination, numberOfTokens, tokenIds (optional for pre-minted) }
  mintToken: async (data) => {
    const { merchantId, customerId, tokenType, tokenDenomination, numberOfTokens, tokenIds, outletId, outlet_id } = data;
    const resolvedOutletId = outletId || outlet_id || null;
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const totalValue = Number.parseFloat(tokenDenomination) * Number.parseInt(numberOfTokens, 10);

      // 1. Check Merchant Wallet Balance based on token type
      await validateMerchantBalance(client, merchantId, tokenType, totalValue);

      // 2. Process token IDs based on token type
      let processedTokenIds = [];
      if (tokenType === 'pre_minted') {
        processedTokenIds = await processPreMintedTokens(client, tokenIds, merchantId);
      } else if (tokenIds && Array.isArray(tokenIds) && tokenIds.length > 0 && tokenIds[0]) {
        processedTokenIds = [...tokenIds];
      } else {
        const numToMint = Number.parseInt(numberOfTokens, 10) || 1;
        for (let i = 0; i < numToMint; i++) {
          const dynamicId = `DYN_${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
          processedTokenIds.push(dynamicId);
        }
      }

      // 3. Create or Update Transaction Record
      let mintResult;
      if (data.requestId) {
        mintResult = await client.query(
          `UPDATE transactions 
           SET status = 'SUCCESS', 
               audit_metadata = jsonb_set(
                 jsonb_set(audit_metadata, '{token_id}', to_jsonb($2::TEXT)),
                 '{token_type}', to_jsonb($3::TEXT)
               )
            WHERE id = $1
            RETURNING 
                id, 
                sender_id AS merchant_id, 
                receiver_id AS customer_id, 
                (audit_metadata->>'token_id') AS token_id, 
                (audit_metadata->>'token_type') AS token_type, 
                COALESCE(audit_metadata->>'token_denomination', audit_metadata->>'denomination')::DECIMAL AS denomination, 
                (audit_metadata->>'number_of_tokens')::INTEGER AS number_of_tokens, 
                amount AS token_value, 
                0.00 AS blockchain_fee, 
                amount AS final_value, 
                status, 
                created_at AS minted_at`,
          [data.requestId, processedTokenIds.join(','), tokenType]
        );
      } else {
        mintResult = await client.query(insertMintTransactionQuery, [
          merchantId, customerId, processedTokenIds.join(','), tokenType,
          tokenDenomination, numberOfTokens, totalValue, resolvedOutletId
        ]);
      }

      // 4. Update Balances (Customer always receives general token_balance)
      await client.query('UPDATE users SET token_balance = COALESCE(token_balance, 0) + $1 WHERE id = $2', [totalValue, customerId]);

      // Deduct from appropriate merchant balance
      if (tokenType === 'dynamic') {
        await client.query('UPDATE users SET dynamic_balance = COALESCE(dynamic_balance, 0) - $1 WHERE id = $2', [totalValue, merchantId]);
      } else {
        await client.query('UPDATE users SET token_balance = COALESCE(token_balance, 0) - $1 WHERE id = $2', [totalValue, merchantId]);
      }

      // 5. Insert or Update individual tokens for the customer (so they can be tapped / used in P2P)
      for (const tId of processedTokenIds) {
        await client.query(
          `INSERT INTO tokens (token_uid, owner_id, token_type, denomination, status)
           VALUES ($1, $2, $3, $4, 'active')
           ON CONFLICT (token_uid) DO UPDATE 
           SET owner_id = EXCLUDED.owner_id, status = 'active', token_type = EXCLUDED.token_type, updated_at = CURRENT_TIMESTAMP`,
          [tId, customerId, tokenType, tokenDenomination]
        );
      }

      await client.query('COMMIT');
      return {
        ...mintResult.rows[0],
        tokenIds: processedTokenIds
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Get available individual pre-minted tokens
  getAvailableTokens: async (merchantId, filters = {}) => {
    const { denomination, tokenType, limit, offset } = filters;

    // Fetch merchant's dynamic balance separately (it's a balance, not individual tokens)
    const merchantRes = await pool.query(
      'SELECT dynamic_balance FROM users WHERE id = $1',
      [merchantId]
    );
    const dynamicBalance = Number(merchantRes.rows[0]?.dynamic_balance || 0);

    // Only pre-minted tokens exist as individual "available" token records for a merchant.
    // Dynamic tokens are minted on-demand from dynamic_balance — they are never stored
    // as 'available' rows in the tokens table for the merchant.

    const buildQueryParts = () => {
      let parts = [];
      let params = [merchantId];
      let paramIndex = 2;

      const includePreMinted = !tokenType || tokenType === 'pre_minted';
      const includeDynamic = !tokenType || tokenType === 'dynamic';

      if (includePreMinted) {
        let preMintedQuery = `
          SELECT 
              token_uid      AS "tokenUid", 
              denomination, 
              status,
              TO_CHAR(created_at, 'YYYY-MM-DD') AS "dateGenerated",
              'pre_minted'   AS "tokenType",
              created_at
           FROM tokens
           WHERE owner_id = $1 
             AND token_type = 'pre_minted' 
             AND status = 'available'
        `;
        if (denomination !== undefined && denomination !== null && denomination !== '') {
          preMintedQuery += ` AND denomination = $${paramIndex}`;
        }
        parts.push({ query: preMintedQuery });
      }

      if (includeDynamic) {
        let dynamicQuery = `
          SELECT 
              ('TOK_DYN_' || id::TEXT) AS "tokenUid", 
              (audit_metadata->>'denomination')::DECIMAL AS denomination, 
              'available' AS status,
              TO_CHAR(created_at, 'YYYY-MM-DD') AS "dateGenerated",
              'dynamic' AS "tokenType",
              created_at
           FROM transactions
           WHERE receiver_id = $1 
             AND type = 'MINT' 
             AND status = 'SUCCESS' 
             AND (audit_metadata->>'token_type') = 'dynamic'
        `;
        if (denomination !== undefined && denomination !== null && denomination !== '') {
          dynamicQuery += ` AND (audit_metadata->>'denomination')::DECIMAL = $${paramIndex}`;
        }
        parts.push({ query: dynamicQuery });
      }

      if (parts.length === 0) return null;

      if (denomination !== undefined && denomination !== null && denomination !== '') {
        params.push(denomination);
        paramIndex++;
      }

      let finalQuery = parts.map(q => `(${q.query})`).join(' UNION ALL ');
      finalQuery += ` ORDER BY denomination DESC, created_at ASC`;

      if (limit !== undefined && limit !== null && limit !== '') {
        finalQuery += ` LIMIT $${paramIndex}`;
        params.push(Number.parseInt(limit, 10));
        paramIndex++;
      }

      if (offset !== undefined && offset !== null && offset !== '') {
        finalQuery += ` OFFSET $${paramIndex}`;
        params.push(Number.parseInt(offset, 10));
      }

      return { finalQuery, params };
    };

    let tokensList = [];
    const queryData = buildQueryParts();

    if (queryData) {
      const result = await pool.query(queryData.finalQuery, queryData.params);
      tokensList = result.rows.map(row => ({
        tokenUid: row.tokenUid,
        denomination: Number(row.denomination),
        status: row.status,
        dateGenerated: row.dateGenerated,
        tokenType: row.tokenType
      }));
    }

    return {
      dynamicBalance,                       // merchant's remaining dynamic minting limit
      tokens: tokensList                    // pre-minted + dynamic tokens
    };
  },

  // Get Merchant Transactions for Dashboard
  getTransactions: async (merchantId, filters = {}) => {
    const { type, status, search, limit = 50, offset = 0 } = filters;

    // 1. Get Stats
    const statsResult = await pool.query(getMerchantTransactionsStatsQuery, [merchantId]);
    const stats = statsResult.rows[0];

    // 2. Build List Query
    let query = getMerchantTransactionsListBaseQuery;
    let params = [merchantId];
    let paramIndex = 2;

    if (type) {
      // Map UI types to DB types
      if (type === 'New Mint Token') {
        query += ` AND t.type = 'MINT' AND t.receiver_id = $1`;
      } else if (type === 'Token Redeemed') {
        query += ` AND t.type = 'REDEEM' AND t.receiver_id = $1`;
      } else if (type === 'Token Transfer' || type === 'Customer Token Verification') {
        // UI says 'Customer Token Verification' which maps to TRANSFER for fuel station
        query += ` AND t.type IN ('TRANSFER', 'P2P_TRANSFER')`;
      } else {
        query += ` AND t.type = $${paramIndex++}`;
        params.push(type);
      }
    }

    if (status) {
      let dbStatus = status.toUpperCase();
      if (status === 'completed') dbStatus = 'SUCCESS';
      query += ` AND t.status = $${paramIndex++}`;
      params.push(dbStatus);
    }

    if (search) {
      query += ` AND (
        u_sender.full_name ILIKE $${paramIndex} OR 
        u_sender.email ILIKE $${paramIndex} OR
        u_receiver.full_name ILIKE $${paramIndex} OR 
        u_receiver.email ILIKE $${paramIndex}
      )`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    query += ` ORDER BY t.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const listResult = await pool.query(query, params);

    return {
      stats: {
        totalTransactions: Number(stats.totalTransactions || 0),
        completedCount: Number(stats.completedCount || 0),
        pendingCount: Number(stats.pendingCount || 0)
      },
      transactions: listResult.rows
    };
  }
};

export const AdminTokenRequest = {
  // Admin views all pending inventory requests
  getPendingRequests: async () => {
    const result = await pool.query(getPendingTokenRequestsForAdminQuery);
    const rows = result.rows;
    const stats = {
      total: rows.length,
      pending: rows.length,
      approved: 0,
      rejected: 0,
    };
    return { stats, requests: rows };
  },

  // Admin views ALL inventory requests (all statuses) with stats
  getAllRequests: async () => {
    const result = await pool.query(getAllTokenRequestsForAdminQuery);
    const rows = result.rows;
    const stats = {
      total: rows.length,
      pending: rows.filter(r => r.status === 'pending').length,
      approved: rows.filter(r => r.status === 'approved').length,
      rejected: rows.filter(r => r.status === 'rejected').length,
    };
    return { stats, requests: rows };
  },

  // Admin approves/rejects an inventory request
  // On approval: generates unique token_uid for EACH token and bulk-inserts into tokens table
  updateStatus: async (requestId, status) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Step 1: Get the request details before updating
      const requestRes = await client.query(
        `SELECT 
           t.sender_id,
           t.receiver_id,
           (t.audit_metadata->>'token_type') AS "tokenType",
           (t.audit_metadata->>'denomination')::DECIMAL AS denomination,
           (t.audit_metadata->>'quantity')::INTEGER AS quantity,
           t.amount AS "totalValue"
         FROM transactions t
         WHERE t.id = $1`,
        [requestId]
      );
      if (requestRes.rows.length === 0) throw new Error('Inventory request not found');
      const req = requestRes.rows[0];
      const isOutletInventory = req.tokenType === 'outlet_inventory';
      const merchantNumericId = isOutletInventory ? Number(req.sender_id) : Number(req.receiver_id);

      // Step 2: Update transaction status
      let dbStatus;
      if (status === 'approved') {
        dbStatus = 'SUCCESS';
      } else if (status === 'rejected') {
        dbStatus = 'REJECTED';
      } else {
        dbStatus = status.toUpperCase();
      }
      await client.query(
        `UPDATE transactions SET status = $1 WHERE id = $2`,
        [dbStatus, requestId]
      );

      let tokensGenerated = 0;
      let sampleTokenIds = [];
      let merchantName = 'Merchant';
      let merchantCode = 'MER000';

      if (status === 'approved') {
        const quantity = Number(req.quantity);
        const denomination = Number(req.denomination);
        const totalValue = Number(req.totalValue);
        const tokenType = req.tokenType;             // 'pre_minted' | 'dynamic' | 'outlet_inventory'
        
        const isOutletInventory = tokenType === 'outlet_inventory';
        const merchantId = isOutletInventory ? Number(req.sender_id) : Number(req.receiver_id);
        const outletId = isOutletInventory ? Number(req.receiver_id) : null;

        const uRes = await client.query("SELECT full_name, 'MER' || LPAD(id::text, 3, '0') AS merchant_code FROM users WHERE id = $1", [merchantId]);
        merchantName = uRes.rows[0].full_name;
        merchantCode = uRes.rows[0].merchant_code;

        if (isOutletInventory) {
            // Verify merchant balance
            const merchantRes = await client.query("SELECT token_balance FROM users WHERE id = $1 FOR UPDATE", [merchantId]);
            if (Number(merchantRes.rows[0].token_balance || 0) < totalValue) {
                throw new Error("Insufficient token balance in merchant wallet to allocate to outlet");
            }
            
            // Deduct from merchant
            await client.query("UPDATE users SET token_balance = token_balance - $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2", [totalValue, merchantId]);
            
            // Add to outlet
            await client.query("UPDATE users SET token_balance = COALESCE(token_balance, 0) + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 AND parent_id = $3", [totalValue, outletId, merchantId]);
            
            // Insert into tokens table so it shows up in Token Management
            const dateStr = new Date().toISOString().slice(0, 10).replaceAll('-', '');
            const tokenUid = `OUT-${merchantCode}-${outletId}-${dateStr}-${requestId}`;
            await client.query(
                `INSERT INTO tokens (token_uid, denomination, owner_id, token_type, status)
                 VALUES ($1, $2, $3, 'outlet_inventory', 'active')`,
                [tokenUid, totalValue, outletId]
            );

            tokensGenerated = totalValue; // Represent tokens transferred
        } else {
            const prefix = tokenType === 'pre_minted' ? 'PMT' : 'DYN';
            const dateStr = new Date().toISOString().slice(0, 10).replaceAll('-', ''); // '20260529'

            // Step 3: Bulk insert individual tokens with unique UIDs
            const BATCH_SIZE = 500;
            const tokenUids = [];
            
            const generateRandomLetters = (length) => {
                let result = '';
                const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
                for (let i = 0; i < length; i++) {
                    result += characters.charAt(Math.floor(Math.random() * characters.length));
                }
                return result;
            };
            
            const letters = generateRandomLetters(2);
            const timePart = Date.now().toString().slice(-6);

            for (let i = 1; i <= quantity; i++) {
              const seq = String(i).padStart(4, '0');
              tokenUids.push(`TKN-${timePart}${letters}${requestId}${seq}`);
            }

            sampleTokenIds = tokenUids.slice(0, 3);

            // Insert in batches
            for (let batchStart = 0; batchStart < quantity; batchStart += BATCH_SIZE) {
              const batch = tokenUids.slice(batchStart, batchStart + BATCH_SIZE);
              const placeholders = batch.map((_, idx) => {
                const base = idx * 4;
                return `($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, 'available')`;
              }).join(', ');

              const values = [];
              batch.forEach(uid => {
                values.push(uid, denomination, merchantId, tokenType);
              });

              await client.query(
                `INSERT INTO tokens (token_uid, denomination, owner_id, token_type, status)
                 VALUES ${placeholders}
                 ON CONFLICT (token_uid) DO NOTHING`,
                values
              );

              tokensGenerated += batch.length;
            }

            // Step 4: Update merchant balance based on token type
            if (tokenType === 'dynamic') {
              await client.query(
                `UPDATE users
                 SET dynamic_balance = COALESCE(dynamic_balance, 0) + $1::NUMERIC,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [totalValue, merchantId]
              );
            } else {
              await client.query(
                `UPDATE users
                 SET token_balance = COALESCE(token_balance, 0) + $1::NUMERIC,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE id = $2`,
                [totalValue, merchantId]
              );
            }
        }
      }

      await client.query('COMMIT');

      return {
        requestId: Number(requestId),
        merchantId: merchantCode,
        merchantNumericId,
        merchantName: merchantName,
        tokenType: req.tokenType,
        denomination: Number(req.denomination),
        quantity: Number(req.quantity),
        totalValue: Number(req.totalValue),
        status,
        tokensGenerated,
        sampleTokenIds,
        merchantBalanceUpdated: status === 'approved',
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
};

export const AdminCustomer = {
  // GET /api/admin/dashboard — stats counts
  getDashboardStats: async () => {
    const result = await pool.query(getAdminDashboardStatsQuery);
    return result.rows[0];
  },

  // GET /api/admin/customers — full list ordered serial-wise
  getCustomerList: async () => {
    const result = await pool.query(getAdminCustomerListV2Query);
    return result.rows;
  },

  // GET /api/admin/customer/:customerId — single customer detail
  getByCustomerId: async (customerId) => {
    const numericId = parseInt(customerId.replace(/[^0-9]/g, ''), 10) || 0;
    const result = await pool.query(getCustomerByCustomerIdQuery, [customerId, numericId]);
    return result.rows[0] || null;
  },

  // POST /api/admin/generateCustomerId — assign CUS-prefixed ID to a user row
  assignCustomerId: async (internalId, customerId) => {
    const result = await pool.query(assignCustomerIdQuery, [
      customerId,
      internalId,
    ]);
    return result.rows[0] || null;
  },

  // PUT /api/admin/customerStatus/:customerId — status + auto verification
  updateStatusWithVerification: async (customerId, status) => {
    const result = await pool.query(updateCustomerStatusWithVerificationQuery, [
      status,
      customerId,
    ]);
    return result.rows[0] || null;
  },
};

export const MerchantProfile = {
  // Get merchant profile data
  getProfile: async (merchantId) => {
    const result = await pool.query(getMerchantProfileQuery, [merchantId]);
    return result.rows[0];
  },

  // Update merchant profile fields
  updateProfile: async (
    merchantId,
    { businessName, phoneNumber, businessAddress },
  ) => {
    const result = await pool.query(updateMerchantProfileQuery, [
      businessName || null,
      phoneNumber || null,
      businessAddress || null,
      merchantId,
    ]);
    return result.rows[0];
  },

  // Update merchant profile photo
  updateProfilePhoto: async (merchantId, photoPath) => {
    const result = await pool.query(updateMerchantProfilePhotoQuery, [
      photoPath,
      merchantId,
    ]);
    return result.rows[0];
  },

  // Delete merchant profile photo
  deleteProfilePhoto: async (merchantId) => {
    const result = await pool.query(deleteMerchantProfilePhotoQuery, [
      merchantId,
    ]);
    return result.rows[0];
  },

  // Update KYC Document
  updateKYCDocument: async (merchantId, docPath) => {
    const result = await pool.query(
      `UPDATE users SET kyc_document = $1 WHERE id = $2 RETURNING *`,
      [docPath, merchantId]
    );
    return result.rows[0];
  },

  // Get notification preferences
  getNotificationPreferences: async (merchantId) => {
    const result = await pool.query(getNotificationPreferencesQuery, [merchantId]);
    return result.rows[0]?.preferences;
  },

  // Update notification preferences
  updateNotificationPreferences: async (merchantId, preferences) => {
    const result = await pool.query(updateNotificationPreferencesQuery, [
      preferences,
      merchantId,
    ]);
    return result.rows[0]?.preferences;
  },
};

export const Merchant = {
  // Get static notifications with pagination
  getNotifications: async (merchantId, limit = 20, offset = 0) => {
    const result = await pool.query(getMerchantNotificationsQuery, [
      merchantId,
      limit,
      offset,
    ]);
    return result.rows;
  },

  // Get live transaction-based notifications (from actual mint/settlement activity)
  getLiveNotifications: async (merchantId, limit = 50, offset = 0) => {
    const result = await pool.query(getLiveTransactionNotificationsQuery, [
      merchantId,
      limit,
      offset,
    ]);
    return result.rows;
  },

  // Get combined notifications (static + live) — main feed
  getAllNotifications: async (merchantId, limit = 50, offset = 0) => {
    const result = await pool.query(getMerchantAllNotificationsQuery, [
      merchantId,
      limit,
      offset,
    ]);
    return result.rows;
  },

  // Get unread notification count
  getUnreadCount: async (merchantId) => {
    const result = await pool.query(getUnreadNotificationCountQuery, [merchantId]);
    return Number.parseInt(result.rows[0]?.unreadCount || 0, 10);
  },

  // Mark a single notification as read
  markAsRead: async (notificationId, merchantId) => {
    const result = await pool.query(markNotificationAsReadQuery, [
      notificationId,
      merchantId,
    ]);
    return result.rows[0] || null;
  },

  // Mark all notifications as read
  markAllAsRead: async (merchantId) => {
    const result = await pool.query(markAllNotificationsAsReadQuery, [merchantId]);
    return result.rowCount;
  },

  // Get extended profile
  getProfile: async (merchantId) => {
    const result = await pool.query(getMerchantProfileExtendedQuery, [
      merchantId,
    ]);
    return result.rows[0];
  },

  // Get transaction logs with filter
  getTransactions: async (merchantId, days = 7) => {
    const result = await pool.query(getMerchantTransactionsQuery, [
      merchantId,
      days,
    ]);
    return result.rows;
  },

  // Get daily settlement
  getDailySettlement: async (merchantId) => {
    const result = await pool.query(getMerchantDailySettlementQuery, [
      merchantId,
    ]);
    return result.rows[0] || null;
  },

  // Get settlement history
  getSettlementHistory: async (merchantId) => {
    const result = await pool.query(getSettlementHistoryQuery, [merchantId]);
    return result.rows;
  },

  // Get bank details
  getBankDetails: async (merchantId) => {
    const result = await pool.query(getBankDetailsQuery, [merchantId]);
    return result.rows[0] || null;
  },

  // Update bank details
  updateBankDetails: async (merchantId, bankData) => {
    const { bankName, accountHolder, accountNumber, ifscCode } = bankData;
    const result = await pool.query(upsertBankDetailsQuery, [
      merchantId,
      bankName,
      accountHolder,
      accountNumber,
      ifscCode,
    ]);
    return result.rows[0];
  },

  // Submit KYC
  submitKyc: async (merchantId, kycData) => {
    const {
      businessName,
      registrationNumber,
      ownerFullName,
      mobileNumber,
      nationalIdNumber,
      nationalIdDocument,
      selfiePhoto,
      bankName,
      bankHolderName,
      accountNumber,
      ifscCode,
      bankPassbook,
    } = kycData;
    const result = await pool.query(upsertMerchantKycQuery, [
      merchantId,
      businessName,
      registrationNumber,
      ownerFullName,
      mobileNumber,
      nationalIdNumber,
      nationalIdDocument || null,
      selfiePhoto || null,
      bankName,
      bankHolderName,
      accountNumber,
      ifscCode,
      bankPassbook || null,
    ]);
    return result.rows[0];
  },

  // Get KYC status
  getKycStatus: async (merchantId) => {
    const result = await pool.query(getMerchantKycStatusQuery, [merchantId]);
    return result.rows[0] || null;
  },
};

export const AdminMerchant = {
  // GET /api/admin/merchantManagement — dashboard + merchant list
  getManagementData: async (filters) => {
    const { search, status } = filters;

    // Handle preMintRequested filter specifically
    let preMintRequested = null;
    if (status === "preMintRequested") {
      preMintRequested = true;
    }

    // Fetch stats and list in parallel
    const [stats, list] = await Promise.all([
      pool.query(getAdminMerchantManagementStatsQuery),
      pool.query(getAdminMerchantListV2Query, [
        search || null,
        status && status !== "preMintRequested" ? status : null,
        preMintRequested,
      ]),
    ]);

    return {
      dashboard: stats.rows[0],
      merchantList: list.rows,
    };
  },

  // GET /api/admin/merchant/:merchantId — single merchant detail
  getDetail: async (merchantId) => {
    const numericId = parseInt(merchantId.replace(/[^0-9]/g, ''), 10) || 0;
    const result = await pool.query(getAdminMerchantDetailV2Query, [
      merchantId,
      numericId
    ]);
    return result.rows[0] || null;
  },

  // PUT /api/admin/updateMerchantStatus/:merchantId — approve/reject
  updateStatus: async (merchantId, status) => {
    const result = await pool.query(updateMerchantStatusV2Query, [
      status,
      merchantId,
    ]);
    return result.rows[0] || null;
  },

  // GET /api/admin/kyc — stats + list (optional ?status filter)
  getKycList: async (status) => {
    const [stats, list] = await Promise.all([
      pool.query(getAdminKycStatsQuery),
      pool.query(getAdminKycListQuery, [status || null]),
    ]);
    return {
      stats: {
        totalRequests: Number.parseInt(stats.rows[0].totalRequests, 10),
        pending: Number.parseInt(stats.rows[0].pending, 10),
        approved: Number.parseInt(stats.rows[0].approved, 10),
        rejected: Number.parseInt(stats.rows[0].rejected, 10),
        missingDocs: Number.parseInt(stats.rows[0].missingDocs, 10),
      },
      list: list.rows,
    };
  },

  // PUT /api/admin/kyc/:merchantId/review — approve or reject KYC
  reviewKyc: async (merchantId, kycStatus, adminRemarks) => {
    const result = await pool.query(reviewMerchantKycQuery, [
      merchantId,
      kycStatus,
      adminRemarks || null,
    ]);
    return result.rows[0] || null;
  },

  // GET /api/admin/merchant-admin-dashboard
  getAdminDashboardData: async (query) => {
    const statsResult = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM users WHERE role = 'merchant' AND status IN ('active', 'approved')) as "totalMerchants",
        (SELECT COUNT(*) FROM users WHERE role IN ('merchant', 'merchant_outlet') AND status IN ('active', 'pending', 'approved')) as "totalOutlets",
        (SELECT COALESCE(SUM(token_balance), 0) FROM users WHERE role = 'merchant') as "tokensMinted",
        (SELECT COUNT(*) FROM users WHERE role IN ('merchant', 'merchant_outlet') AND (status IN ('pending', 'Pending') OR verification_status = 'pending')) as "pendingReview",
        (SELECT COUNT(*) FROM users WHERE role IN ('merchant', 'merchant_outlet') AND status IN ('active', 'pending', 'approved')) as "totalOutletsMonitored",
        (SELECT COUNT(*) FROM users WHERE role IN ('merchant', 'merchant_outlet') AND status IN ('active', 'pending', 'approved') AND COALESCE(token_balance, 0) = 0) as "criticalLowStock",
        (SELECT COUNT(*) FROM users WHERE role IN ('merchant', 'merchant_outlet') AND status IN ('active', 'pending', 'approved') AND COALESCE(token_balance, 0) > 0 AND COALESCE(token_balance, 0) < 500) as "reorderRequired",
        (SELECT COUNT(*) FROM users WHERE role IN ('merchant', 'merchant_outlet') AND status IN ('active', 'pending', 'approved') AND COALESCE(token_balance, 0) >= 500) as "stockNormal"
    `);

    const listResult = await pool.query(`
      SELECT 
        m.id,
        COALESCE(m.merchant_id, 'MER' || LPAD(m.id::text, 3, '0')) AS "adminId",
        COALESCE(m.business_name, m.supermarket_name, m.merchant_name, m.full_name) AS "companyName",
        m.mobile_number AS "contact",
        m.email,
        m.status,
        m.created_at,
        (SELECT COUNT(*) FROM users mo WHERE mo.parent_id = m.id AND mo.status IN ('active', 'pending', 'approved')) AS "activeOutlets",
        (SELECT COUNT(*) FROM transactions t WHERE (t.sender_id = m.id OR t.receiver_id = m.id) AND DATE(t.created_at) = CURRENT_DATE) AS "todaysTxns",
        (SELECT COALESCE(SUM(t.amount), 0) FROM transactions t WHERE (t.sender_id = m.id OR t.receiver_id = m.id) AND DATE(t.created_at) = CURRENT_DATE) AS "volume",
        m.token_balance AS "tokens"
      FROM users m
      WHERE m.role = 'merchant'
      ORDER BY m.created_at DESC
    `);

    return {
      stats: statsResult.rows[0],
      list: listResult.rows
    };
  },

  getMerchantDetails: async (merchantId) => {
    // Resolve merchantId string (e.g. MER002) to numeric user id
    let numericId = merchantId;
    if (Number.isNaN(Number(merchantId))) {
      const resolveRes = await pool.query(`SELECT id FROM users WHERE merchant_id = $1 OR ('MER' || LPAD(id::text, 3, '0')) = $1 LIMIT 1`, [merchantId]);
      if (resolveRes.rows.length === 0) {
        throw new Error("Merchant not found");
      }
      numericId = resolveRes.rows[0].id;
    }

    const [overviewRes, outletsRes, tokenActivityRes, transactionsRes, inventoryTopRes, inventoryOutletsRes, mintingRes] = await Promise.all([
      pool.query(`
        SELECT 
          (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE (sender_id = $1 OR receiver_id = $1) AND DATE(created_at) = CURRENT_DATE) as "totalRevenueToday",
          (SELECT COALESCE(token_balance, 0) FROM users WHERE id = $1) as "activeTokens"
      `, [numericId]),
      pool.query(`
        SELECT 
          id,
          full_name AS "outletName",
          address AS "location",
          (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE (sender_id = users.id OR receiver_id = users.id) AND DATE(created_at) = CURRENT_DATE) AS "revenueToday",
          COALESCE(token_balance, 0) AS "dfsTokens",
          0 AS "tokensMinted",
          0 AS "settlement",
          status
        FROM users 
        WHERE parent_id = $1 AND role = 'merchant_outlet'
      `, [numericId]),
      pool.query(`
        SELECT 
          id AS "tokenId",
          type,
          amount AS "quantity",
          status,
          (SELECT full_name FROM users WHERE id = transactions.sender_id) AS "outlet",
          created_at AS "timestamp"
        FROM transactions 
        WHERE (sender_id = $1 OR receiver_id = $1) AND type IN ('MINT', 'TRANSFER', 'REDEEM', 'REDEEMPTION')
        ORDER BY created_at DESC LIMIT 50
      `, [numericId]),
      pool.query(`
        SELECT 
          id AS "txnId",
          created_at AS "timestamp",
          (SELECT full_name FROM users WHERE id = transactions.sender_id) AS "customer",
          (SELECT full_name FROM users WHERE id = transactions.receiver_id) AS "outlet",
          type,
          amount,
          status,
          amount AS "tokens"
        FROM transactions 
        WHERE (sender_id = $1 OR receiver_id = $1)
        ORDER BY created_at DESC LIMIT 50
      `, [numericId]),
      pool.query(`
        SELECT 
          (SELECT COALESCE(token_balance, 0) FROM users WHERE id = $1) as "availableTokens",
          (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE (sender_id = $1 OR receiver_id = $1) AND type IN ('REDEEM', 'REDEEMPTION') AND EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE)) as "redeemedThisMonth",
          0 as "expiredLocked"
      `, [numericId]),
      pool.query(`
        SELECT 
          full_name AS "outletName",
          COALESCE(token_balance, 0) AS "available",
          (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE (sender_id = users.id OR receiver_id = users.id) AND type IN ('REDEEM', 'REDEEMPTION') AND DATE(created_at) = CURRENT_DATE) AS "redeemedToday",
          0 AS "reserved"
        FROM users 
        WHERE parent_id = $1 AND role = 'merchant_outlet'
      `, [numericId]),
      pool.query(`
        SELECT 
          id AS "mintId",
          created_at AS "date",
          amount,
          'Token Request' AS "purpose",
          'Super Admin' AS "approvedBy",
          CASE status
            WHEN 'SUCCESS' THEN 'Completed'
            WHEN 'PENDING' THEN 'Pending'
            WHEN 'REJECTED' THEN 'Rejected'
            ELSE status
          END as status
        FROM transactions
        WHERE (sender_id = $1 OR receiver_id = $1) AND type = 'MINT' AND (audit_metadata->>'is_inventory_request')::BOOLEAN = true
        ORDER BY created_at DESC
      `, [numericId])
    ]);

    return {
      overview: overviewRes.rows[0],
      outlets: outletsRes.rows,
      tokenActivity: tokenActivityRes.rows,
      transactions: transactionsRes.rows,
      inventory: {
        topCards: inventoryTopRes.rows[0] || { availableTokens: 0, redeemedThisMonth: 0, expiredLocked: 0 },
        outlets: inventoryOutletsRes.rows
      },
      tokenMinting: mintingRes.rows
    };
  },

  addMerchantOutlet: async (merchantId, data) => {
    // Generate internal ID
    const countRes = await pool.query("SELECT COUNT(*) FROM users WHERE role = 'merchant_outlet'");
    const count = Number.parseInt(countRes.rows[0].count, 10) + 1;
    const internalId = 'OUTL_' + String(count).padStart(3, '0');

    // Hash the provided password or generate a secure random password if none is provided
    const { hashPassword } = await import('../utils/authUtils.js');
    const crypto = await import('node:crypto');
    const generatedPassword = data.password ? data.password : crypto.randomBytes(12).toString('hex');
    const passwordHash = await hashPassword(generatedPassword);

    const result = await pool.query(`
      INSERT INTO users (internal_id, full_name, email, mobile_number, address, password, role, parent_id, status)
      VALUES ($1, $2, $3, $4, $5, $6, 'merchant_outlet', $7, 'active')
      RETURNING *
    `, [internalId, data.outletName, data.email, data.contactNumber, data.location, passwordHash, merchantId]);
    
    const newOutlet = result.rows[0];

    try {
      await pool.query(`
        INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
        VALUES ('notification', $1, $2, $3, jsonb_build_object('type', 'outlet_created', 'is_read', false))
      `, [merchantId, 'New Outlet Created', `Outlet ${data.outletName} has been created successfully.`]);

      await pool.query(`
        INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
        VALUES ($1, $2, $3, $4, false)
      `, ['outlet_created', `New outlet ${data.outletName} was created.`, JSON.stringify({ outletId: newOutlet.id }), merchantId]);

      const { getIo } = await import("../socket.js");
      getIo().emit("new_notification", {
          id: Math.floor(Math.random() * 1000000),
          type: 'outlet_created',
          title: 'New Outlet Created',
          message: `Outlet ${data.outletName} has been created successfully.`,
          is_read: false,
          created_at: new Date()
      });
    } catch (err) {
      console.error("Socket emit error on outlet creation:", err);
    }

    return newOutlet;
  },

  reviewMinting: async (mintId, data) => {
    const { status } = data; // 'Approved' or 'Rejected'
    let newStatus = status;

    if (status === 'Approved') {
      newStatus = 'SUCCESS';
    } else if (status === 'Rejected') {
      newStatus = 'REJECTED';
    }

    const result = await pool.query(`
      UPDATE transactions
      SET status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2 AND type = 'MINT'
      RETURNING *
    `, [newStatus, mintId]);

    if (newStatus === 'SUCCESS' && result.rows.length > 0) {
      const reqData = result.rows[0];
      await pool.query('UPDATE users SET token_balance = COALESCE(token_balance, 0) + $1 WHERE id = $2', [reqData.amount, reqData.receiver_id]);
    }

    return result.rows[0];
  }
};

export const Fuel = {
  // Dashboard Stats
  getDashboardStats: async (userId) => {
    const result = await pool.query(getFuelDashboardStatsQuery, [userId]);
    return result.rows[0];
  },

  // Recent Transactions
  getRecentTransactions: async (userId) => {
    const result = await pool.query(getRecentFuelTransactionsQuery, [userId]);
    return result.rows;
  },

  // Token Verification (Unified: checks both fuel_tokens and issued_tokens)
  findTokenByUid: async (uid) => {
    const result = await pool.query(
      `SELECT 
          t.id,
          t.token_uid,
          t.denomination,
          t.token_type,
          t.status,
          t.created_at,
          u.id AS owner_id,
          u.full_name AS owner_name,
          u.role AS owner_role
       FROM tokens t
       LEFT JOIN users u ON t.owner_id = u.id
       WHERE t.token_uid = $1 OR ('TO' || t.owner_id || RIGHT(t.id::text, 4)) = $1`,
      [uid]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const t = result.rows[0];

    const getMappedStatus = (tokenType, status) => {
      if (tokenType === 'fuel') return status === 'active' ? 'valid' : 'used';
      if (tokenType === 'pre_minted') {
        if (status === 'active') return 'valid';
        if (status === 'available') return 'unminted';
        if (status === 'used' || status === 'burnt') return 'used';
        return status;
      }
      if (tokenType === 'dynamic') {
        if (status === 'active') return 'valid';
        if (status === 'available') return 'unminted';
        return 'used';
      }
      return status;
    };

    const fuelEq = Number.parseFloat((Number(t.denomination) * 10).toFixed(2));
    const determinedFuelType = t.owner_role === 'transport' ? 'Diesel' : 'Petrol';

    return {
      id: t.id,
      token_uid: t.token_uid,
      denomination: Number(t.denomination),
      fuel_equivalent: fuelEq,
      issuer: t.token_type === 'pre_minted' ? 'Merchant Pre-Minted' : 'PetroCoin System',
      issued_date: new Date(t.created_at).toISOString().split('T')[0],
      status: getMappedStatus(t.token_type, t.status),
      fuel_type: determinedFuelType,
      table: 'issued_tokens',
      owner_id: t.owner_id,
      owner_name: t.owner_name,
      owner_role: t.owner_role,
      token_type: t.token_type
    };
  },

  // Redeem pre-minted token with full database transaction
  redeemPreMintedToken: async (tokenId, fuelStationId, fuelType) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Fetch token and lock it
      const tokenRes = await client.query(
        "SELECT * FROM tokens WHERE id = $1 FOR UPDATE",
        [tokenId]
      );
      if (tokenRes.rows.length === 0) {
        throw new Error("Token not found");
      }
      const token = tokenRes.rows[0];
      if (token.token_type !== 'pre_minted' && token.token_type !== 'fuel') {
        throw new Error("Only pre-minted and fuel tokens can be redeemed");
      }
      if (token.status !== 'active') {
        throw new Error("Token is not active");
      }

      const denomination = Number.parseFloat(token.denomination);
      const customerId = token.owner_id;

      // 2. Update token status to 'used' and set owner_id to fuel station's ID
      await client.query(
        "UPDATE tokens SET status = 'used', owner_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [fuelStationId, tokenId]
      );

      // 3. Decrement customer's token balance in users table (guarded against negative values)
      if (customerId) {
        await client.query(
          "UPDATE users SET token_balance = GREATEST(COALESCE(token_balance, 0) - $1, 0) WHERE id = $2",
          [denomination, customerId]
        );
      }

      // 4. Insert REDEEM transaction into transactions table
      const transactionId = "TXN-" + Math.floor(1000 + Math.random() * 9000);
      const auditMetadata = {
        transaction_id: transactionId,
        token_id: tokenId,
        token_uid: token.token_uid,
        denomination: denomination,
        fuel_equivalent: Number.parseFloat((denomination * 10).toFixed(2)),
        fuel_type: fuelType || "Petrol"
      };

      const txnRes = await client.query(
        `INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
         VALUES ($1, $2, 'REDEEM', $3, 'SUCCESS', $4)
         RETURNING *`,
        [customerId, fuelStationId, denomination, JSON.stringify(auditMetadata)]
      );

      await client.query('COMMIT');
      return txnRes.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  },

  // Insert Transaction
  createTransaction: async (data) => {
    const {
      transactionId,
      tokenId,
      attendantId,
      denomination,
      fuelEquivalent,
      amount,
      fuelType,
      status,
    } = data;
    // For issued_tokens which don't exist in fuel_tokens, pass null or dynamic references for token_id in fuel_transactions
    const finalTokenId = data.table === 'issued_tokens' ? null : tokenId;
    const result = await pool.query(insertFuelTransactionQuery, [
      transactionId,
      finalTokenId,
      attendantId,
      denomination,
      fuelEquivalent,
      amount,
      fuelType,
      status,
    ]);
    return result.rows[0];
  },

  // Update Transaction Status
  updateTransactionStatus: async (id, status) => {
    const result = await pool.query(updateFuelTransactionStatusQuery, [
      status,
      id,
    ]);
    return result.rows[0];
  },

  // Update Token Status
  updateTokenStatus: async (id, status, table = 'fuel_tokens', ownerId = null, amount = 0, referenceId = null) => {
    const tokenRes = await pool.query("SELECT denomination, status FROM tokens WHERE id = $1", [id]);
    let finalStatus;
    if (tokenRes.rows.length > 0) {
      const currentQty = Number.parseFloat(tokenRes.rows[0].denomination) || 0;
      const remainingQty = currentQty - amount;
      if (remainingQty <= 0) {
        await pool.query("UPDATE tokens SET status = 'burnt', denomination = 0, updated_at = CURRENT_TIMESTAMP WHERE id = $1", [id]);
        finalStatus = 'burnt';
      } else {
        await pool.query("UPDATE tokens SET denomination = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2", [remainingQty, id]);
        finalStatus = tokenRes.rows[0].status;
      }
    } else {
      await pool.query("UPDATE tokens SET status = 'burnt', updated_at = CURRENT_TIMESTAMP WHERE id = $1", [id]);
      finalStatus = 'burnt';
    }

    if (ownerId) {
      await pool.query("UPDATE users SET token_balance = GREATEST(COALESCE(token_balance, 0) - $1, 0) WHERE id = $2", [amount, ownerId]);
      await pool.query(
        `INSERT INTO transactions (sender_id, type, amount, status, audit_metadata)
         VALUES ($1, 'DEBIT', $2, 'SUCCESS', jsonb_build_object('reference_id', $3::INTEGER))`,
        [ownerId, amount, referenceId]
      );
    }
    return { status: finalStatus };
  },

  // Daily Settlement
  getTodaySettlement: async (userId) => {
    const result = await pool.query(getTodayFuelSettlementQuery, [userId]);
    return result.rows[0];
  },
};

export const FuelStationManagement = {
  getDashboardStats: async () => {
    const result = await pool.query(`
      SELECT 
          COUNT(*) FILTER (WHERE u.status = 'active') as total_active_stations,
          50000 as total_capacity,
          COALESCE(SUM(COALESCE(f.current_fuel, 0)), 0) as fuel_available,
          COALESCE((SELECT SUM(amount) FROM transactions WHERE type IN ('REDEEM', 'DEBIT') AND status = 'SUCCESS'), 0) as total_revenue
      FROM (SELECT * FROM users WHERE role = 'fuel') u
      LEFT JOIN fuel_stations f ON LOWER(TRIM(u.full_name)) = LOWER(TRIM(f.station_name))
    `);
    return result.rows[0];
  },

  getStationsList: async (filters = {}) => {
    let query = `
      SELECT 
          u.id as "id",
          COALESCE(u.station_id, f.station_id, 'STN' || LPAD(u.id::text, 3, '0')) as "stationId",
          u.full_name as "stationName",
          COALESCE(u.address, f.location) as "location",
          COALESCE(f.current_fuel, 0) as "fuelAvailable",
          COALESCE(f.pumps, 0) as "pumps",
          COALESCE(f.staff_members, 5) as "staff",
          u.status as "status",
          COALESCE((SELECT SUM(t.amount) FROM transactions t WHERE t.receiver_id = u.id AND t.type IN ('REDEEM', 'DEBIT') AND t.status = 'SUCCESS'), 0) as "revenue",
          COALESCE((SELECT MAX(t.created_at) FROM transactions t WHERE t.receiver_id = u.id), u.updated_at) as "lastActivity"
      FROM (SELECT * FROM users WHERE role = 'fuel') u
      LEFT JOIN fuel_stations f ON LOWER(TRIM(u.full_name)) = LOWER(TRIM(f.station_name))
      WHERE 1=1
    `;
    const params = [];
    let paramCount = 1;

    if (filters.search) {
      query += ` AND (u.full_name ILIKE $${paramCount} OR f.station_name ILIKE $${paramCount} OR u.address ILIKE $${paramCount} OR f.location ILIKE $${paramCount})`;
      params.push(`%${filters.search}%`);
      paramCount++;
    }

    if (filters.status) {
      query += ` AND u.status = $${paramCount}`;
      params.push(filters.status);
      paramCount++;
    }

    query += " ORDER BY u.created_at DESC";

    const result = await pool.query(query, params);
    return result.rows;
  },

  getStationDetails: async (stationId) => {
    // 1. Resolve Station Info
    const result = await pool.query(`
      SELECT 
          u.id as "userId",
          COALESCE(u.station_id, f.station_id, 'STN' || LPAD(u.id::text, 3, '0')) as "stationId",
          u.full_name as "stationName",
          COALESCE(f.current_fuel, 0) as "fuelAvailable",
          COALESCE(NULLIF(f.fuel_capacity, 0), 50000) as "capacityFuel",
          COALESCE(f.operating_hours, '24/7') as "operatingHours",
          u.status as "stationStatus",
          COALESCE(u.address, f.street_address) as "address",
          f.city as "city",
          f.state as "state",
          COALESCE(f.pumps, 0) as "numberOfPumps",
          COALESCE(f.staff_members, 0) as "staffMembers",
          COALESCE(u.mobile_number, f.phone_number, 'N/A') as "phone",
          COALESCE(u.email, f.email, 'N/A') as "email"
      FROM (SELECT * FROM users WHERE role = 'fuel') u
      LEFT JOIN fuel_stations f ON LOWER(TRIM(u.full_name)) = LOWER(TRIM(f.station_name))
      WHERE COALESCE(LOWER(TRIM(u.station_id)), '') = LOWER(TRIM($1))
         OR COALESCE(LOWER(TRIM(f.station_id)), '') = LOWER(TRIM($1))
         OR ('STN' || LPAD(u.id::text, 3, '0')) = $1
      LIMIT 1
    `, [stationId]);

    const stationInfo = result.rows[0];
    if (!stationInfo) return null;

    // 2. Fetch Token Activity (Redemptions) for this Station
    const tokenActivityRes = await pool.query(`
      SELECT 
        COALESCE(audit_metadata->>'transaction_id', 'TXN' || LPAD(id::text, 4, '0')) AS "transactionId",
        CASE 
          WHEN type IN ('REDEEM', 'REDEEMPTION') THEN 'Redemption'
          ELSE type 
        END AS "type",
        (SELECT full_name FROM users WHERE id = transactions.receiver_id) AS "outlet",
        amount || ' tokens' AS "amount",
        COALESCE(audit_metadata->>'fuel_equivalent', '0') || 'L' AS "fuel",
        created_at AS "timestamp",
        CASE 
          WHEN status = 'SUCCESS' THEN 'Completed' 
          WHEN status = 'PENDING' THEN 'Pending'
          ELSE status 
        END AS "status"
      FROM transactions 
      WHERE (sender_id = $1 OR receiver_id = $1) AND type IN ('REDEEM', 'REDEEMPTION')
      ORDER BY created_at DESC LIMIT 50
    `, [stationInfo.userId]);

    return {
      ...stationInfo,
      tokenActivity: tokenActivityRes.rows
    };
  },

  updateStation: async (stationId, data) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // 1. Resolve which user/station matches this stationId
      const resolveRes = await client.query(`
        SELECT u.id as user_id, f.id as station_table_id, u.full_name as full_name, u.station_id as station_id, u.email as email, u.mobile_number as mobile_number, u.address as address
        FROM (SELECT * FROM users WHERE role = 'fuel') u
        LEFT JOIN fuel_stations f ON LOWER(TRIM(u.full_name)) = LOWER(TRIM(f.station_name))
        WHERE COALESCE(LOWER(TRIM(u.station_id)), '') = LOWER(TRIM($1))
           OR COALESCE(LOWER(TRIM(f.station_id)), '') = LOWER(TRIM($1))
           OR ('STN' || LPAD(u.id::text, 3, '0')) = $1
        LIMIT 1
      `, [stationId]);

      if (resolveRes.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const userId = resolveRes.rows[0].user_id;
      const stationTableId = resolveRes.rows[0].station_table_id;
      const originalName = resolveRes.rows[0].full_name;

      let resultObj = null;

      // 2. Update users table if user_id exists
      if (userId) {
        const userUpdateQuery = `
          UPDATE users
          SET 
            full_name = COALESCE($1, full_name),
            address = COALESCE($2, address),
            mobile_number = COALESCE($3, mobile_number),
            email = COALESCE($4, email),
            status = COALESCE($5, status),
            updated_at = CURRENT_TIMESTAMP
          WHERE id = $6
          RETURNING *
        `;
        const userParams = [
          null, // name update ignored
          data.streetAddress || data.street_address || data.address || null,
          data.phoneNumber || data.phone_number || data.mobile_number || null,
          null, // email update ignored
          data.status || null,
          userId
        ];
        const userResult = await client.query(userUpdateQuery, userParams);
        resultObj = userResult.rows[0];
      }

      // 3. Dynamically insert a row in fuel_stations if it does not exist
      let currentStationTableId = stationTableId;
      if (userId && !currentStationTableId) {
        const insertStationRes = await client.query(
          `INSERT INTO fuel_stations (station_id, station_name, street_address, phone_number, email, status)
           VALUES ($1, $2, $3, $4, $5, 'active')
           ON CONFLICT (station_id) 
           DO UPDATE SET station_name = EXCLUDED.station_name
           RETURNING id`,
          [
            resolveRes.rows[0].station_id || `STN${String(userId).padStart(3, "0")}`,
            resolveRes.rows[0].full_name,
            resolveRes.rows[0].address,
            resolveRes.rows[0].mobile_number,
            resolveRes.rows[0].email
          ]
        );
        currentStationTableId = insertStationRes.rows[0].id;
      }

      // 4. Update fuel_stations table
      const stationUpdateQuery = `
        UPDATE fuel_stations
        SET 
          station_name = COALESCE($1, station_name),
          street_address = COALESCE($2, street_address),
          phone_number = COALESCE($3, phone_number),
          email = COALESCE($4, email),
          operating_hours = COALESCE($5, operating_hours),
          current_fuel = COALESCE($6, current_fuel),
          pumps = COALESCE($7, pumps),
          status = COALESCE($8, status),
          fuel_capacity = COALESCE($9, fuel_capacity),
          staff_members = COALESCE($10, staff_members),
          city = COALESCE($11, city),
          state = COALESCE($12, state),
          updated_at = CURRENT_TIMESTAMP,
          last_activity = CURRENT_TIMESTAMP
        WHERE id = $13 OR LOWER(TRIM(station_name)) = LOWER(TRIM($14))
        RETURNING *
      `;
      const stationParams = [
        null, // name update ignored
        data.streetAddress || data.street_address || data.address || null,
        data.phoneNumber || data.phone_number || data.mobile_number || null,
        null, // email update ignored
        data.operatingHours || data.operating_hours || null,
        data.currentFuel || data.current_fuel || null,
        data.pumps || data.number_of_pumps || null,
        data.status || null,
        null, // fuel_capacity update ignored
        data.staffMembers || data.staff_members || null,
        data.city || null,
        data.state || null,
        currentStationTableId || -1,
        originalName
      ];
      const stationResult = await client.query(stationUpdateQuery, stationParams);

      if (!resultObj) {
        resultObj = stationResult.rows[0];
      }

      await client.query('COMMIT');
      return resultObj;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};

const formatRelativeTime = (timestamp) => {
  if (!timestamp) return "Just now";
  const now = new Date();
  const date = new Date(timestamp);
  const diffInMs = now - date;
  const diffInMins = Math.floor(diffInMs / (1000 * 60));

  if (diffInMins < 1) return "Just now";
  if (diffInMins < 60) return `${diffInMins} minutes ago`;
  const diffInHours = Math.floor(diffInMins / 60);
  if (diffInHours < 24) return `${diffInHours} hours ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return `1 day ago`;
  if (diffInDays < 30) return `${diffInDays} days ago`;
  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths === 1) return `1 month ago`;
  if (diffInMonths < 12) return `${diffInMonths} months ago`;
  return `${Math.floor(diffInDays / 365)} years ago`;
};

export const Customer = {
  getDashboardData: async (customerId) => {
    const stats = await pool.query(getCustomerDashboardStatsQuery, [customerId]);
    const recent = await pool.query(getCustomerRecentTransactionsQuery, [customerId]);

    const dashboard = stats.rows[0];
    const fuelRate = 10; // 1 PetroCoin = 10 Liters

    return {
      totalTokenBalance: Number.parseFloat(dashboard.totalTokenBalance),
      activeTokenCount: Number.parseInt(dashboard.activeTokenCount, 10),
      fuelEquivalent: (Number.parseFloat(dashboard.totalTokenBalance) * fuelRate).toFixed(1),
      totalSpent: Number.parseFloat(dashboard.totalSpent),
      tokensUsed: Number.parseInt(dashboard.tokensUsed, 10),
      recentTransactions: recent.rows.map(r => ({
        type: r.type,
        otherParty: r.otherParty,
        amount: Number.parseFloat(r.amount),
        timestamp: r.timestamp,
        formattedTime: r.formattedTime
      }))
    };
  },

  createNotification: async (userId, title, message, type) => {
    const res = await pool.query(insertNotificationQuery, [userId, title, message, type]);
    return res.rows[0];
  },

  getNotifications: async (customerId) => {
    const list = [];

    try {
      // 1. Fetch live successful transactions — all types
      const txsRes = await pool.query(getCustomerAllTransactionsQuery, [customerId]);
      for (const tx of txsRes.rows) {
        if (tx.type === 'Received' || tx.type === 'Received (P2P)') {
          list.push({
            id: null,
            title: "Token Received",
            message: `You have received PetroCoin tokens worth $${Number.parseFloat(tx.amount).toFixed(2)} from ${tx.name}.`,
            notificationType: "Token Received",
            isRead: false,
            createdAt: tx.timestamp
          });
        } else if (tx.type === 'Redeemed') {
          list.push({
            id: null,
            title: "Token Redeemed",
            message: `Your PetroCoin token worth $${Number.parseFloat(tx.amount).toFixed(2)} has been successfully redeemed at ${tx.name}.`,
            notificationType: "Token Redeemed",
            isRead: false,
            createdAt: tx.timestamp
          });
        } else if (tx.type === 'Transferred') {
          // P2P token sent to another customer
          list.push({
            id: null,
            title: "Token Transferred",
            message: `You have successfully transferred PetroCoin tokens worth $${Number.parseFloat(tx.amount).toFixed(2)} to ${tx.name}.`,
            notificationType: "Token Redeemed",
            isRead: false,
            createdAt: tx.timestamp
          });
        }
      }

      // 2. Fetch live failed debit/redemption transactions
      const failedTxsRes = await pool.query(
        `SELECT 
            'DEBIT' AS type,
            'Fuel Station' AS name,
            amount,
            created_at AS timestamp
         FROM transactions
         WHERE sender_id = $1 AND type = 'DEBIT' AND status = 'FAILED'
         ORDER BY created_at DESC LIMIT 50`,
        [customerId]
      );
      for (const tx of failedTxsRes.rows) {
        list.push({
          id: null,
          title: "Redemption Failed",
          message: `Your PetroCoin token worth $${Number.parseFloat(tx.amount).toFixed(2)} redemption request has failed at ${tx.name}.`,
          notificationType: "Redemption Failed",
          isRead: false,
          createdAt: tx.timestamp
        });
      }

      // 3. Fetch custom/programmatic DB notifications
      // Only exclude truly non-transactional mock types — do NOT exclude Token Received/Redeemed/Transferred
      // from the DB since those may come from programmatic notifications (e.g. P2P accept notification)
      const dbNotifsRes = await pool.query(
        `SELECT 
             id,
             title,
             content AS message,
             metadata->>'type' AS "notificationType",
             COALESCE((metadata->>'is_read')::boolean, false) AS "isRead",
             created_at AS "createdAt"
         FROM system_utilities
         WHERE reference_id = $1 AND utility_type = 'notification'
           AND (metadata->>'type') NOT IN (
             'New Login Detected', 
             'Fuel Station Nearby', 
             'App Update Available'
           )
         ORDER BY created_at DESC`,
        [customerId]
      );
      for (const row of dbNotifsRes.rows) {
        // Avoid adding duplicates if we already generated from transaction logic
        const isDuplicate = list.some(item =>
          item.title === row.title &&
          item.message === row.message &&
          Math.abs(new Date(item.createdAt) - new Date(row.createdAt)) < 5000
        );
        if (!isDuplicate) {
          list.push({
            id: row.id,
            title: row.title,
            message: row.message,
            notificationType: row.notificationType,
            isRead: row.isRead,
            createdAt: row.createdAt
          });
        }
      }

    } catch (err) {
      console.error("Error generating live notifications:", err);
    }




    // 5. If the customer has absolutely NO real transaction notifications,
    // add the 3 mock transaction notifications to complete the mockup
    const realNotifsCount = list.filter(item =>
      item.title === "Token Received" || item.title === "Token Redeemed" || item.title === "Redemption Failed"
    ).length;

    if (realNotifsCount === 0) {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const threeHoursAgo = new Date(Date.now() - 3 * 60 * 60 * 1000);
      const fourHoursAgo = new Date(Date.now() - 4 * 60 * 60 * 1000);

      list.push(
        {
          id: null,
          title: "Token Received",
          message: "You have received PetroCoin tokens worth $50.00 from an authorized merchant.",
          notificationType: "Token Received",
          isRead: false,
          createdAt: twoHoursAgo
        },
        {
          id: null,
          title: "Token Redeemed",
          message: "Your PetroCoin token worth $30.00 has been successfully redeemed at ABC Fuel Station.",
          notificationType: "Token Redeemed",
          isRead: false,
          createdAt: threeHoursAgo
        },
        {
          id: null,
          title: "Redemption Failed",
          message: "Your PetroCoin token worth $30.00 redemption request has failed at ABC Fuel Station.",
          notificationType: "Redemption Failed",
          isRead: false,
          createdAt: fourHoursAgo
        }
      );
    }

    // 6. Sort the entire combined list by createdAt descending
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // 7. Map to final output format, converting timestamps to relative times and assigning clean serial IDs
    let nextId = 1;
    return list.map(item => ({
      id: item.id && typeof item.id === 'number' ? item.id : nextId++,
      title: item.title,
      message: item.message,
      notificationType: item.notificationType,
      isRead: item.isRead,
      createdAt: item.createdAt,
      time: formatRelativeTime(item.createdAt)
    }));
  },

  getAllTransactions: async (customerId) => {
    const res = await pool.query(getCustomerAllTransactionsQuery, [customerId]);
    return res.rows.map(r => {
      let displayType = r.type; // "Received" or "Redeemed"
      let displayAmount = "";

      const amtNum = Number.parseFloat(r.amount);
      if (amtNum % 1 === 0) {
        displayAmount = `$${amtNum}`;
      } else {
        displayAmount = `$${amtNum.toFixed(2)}`;
      }

      return {
        type: displayType,
        name: r.name,
        amount: displayAmount,
        timestamp: r.timestamp,
        time: formatRelativeTime(r.timestamp),
        sender: {
          id: r.sender_id,
          name: r.sender_name
        },
        receiver: {
          id: r.receiver_id,
          name: r.receiver_name
        }
      };
    });
  },

  // GET — Customer P2P (Peer-to-Peer) Transactions only (customer → customer, pre-minted tokens)
  getP2PTransactions: async (customerId) => {
    const res = await pool.query(getP2PTransactionsQuery, [customerId]);
    return res.rows.map(r => {
      const amtNum = Number.parseFloat(r.amount);
      const displayAmount = amtNum % 1 === 0 ? `$${amtNum.toFixed(0)}` : `$${amtNum.toFixed(2)}`;
      return {
        transactionId: r.transactionId,
        direction: r.direction,              // "SENT" or "RECEIVED"
        status: r.status,                 // SUCCESS, PENDING, REJECTED, FAILED
        amount: displayAmount,
        rawAmount: amtNum,
        date: r.date,
        time: r.time,
        createdAt: r.createdAt,
        timeAgo: formatRelativeTime(r.createdAt),
        sender: {
          customerId: r.senderCustomerId,
          name: r.senderName,
          email: r.senderEmail
        },
        receiver: {
          customerId: r.receiverCustomerId,
          name: r.receiverName,
          email: r.receiverEmail
        },
        tokens: r.tokens,                 // array of { tokenValue, quantity, subtotal }
        tokenUid: r.tokenUid || null
      };
    });
  },

  getTransportTransactions: async (customerId) => {
    const list = [];

    try {
      // 1. Fetch live successful transport journeys (from unified journeys table)
      const journeysRes = await pool.query(
        `SELECT 
            j.id,
            j.boarding_point AS "boardingPoint",
            j.destination AS "destination",
            t.amount AS "amount",
            t.created_at AS "timestamp",
            t.status AS "status",
            u.full_name AS "conductorName",
            COALESCE(tk.token_uid, 'N/A') AS "tokenUid"
         FROM journeys j
         JOIN transactions t ON j.transaction_id = t.id
         JOIN users u ON j.conductor_id = u.id
         LEFT JOIN tokens tk ON tk.owner_id = j.passenger_id AND tk.status = 'active'
         WHERE j.passenger_id = $1 AND t.status = 'SUCCESS'
         ORDER BY j.created_at DESC`,
        [customerId]
      );

      for (const row of journeysRes.rows) {
        list.push({
          title: `Transfer to ${row.conductorName || 'Driver'}`,
          reference: row.tokenUid || `abc${row.id}fsd`,
          amount: Number.parseFloat(row.amount),
          createdAt: row.timestamp
        });
      }

      // 2. Fetch direct P2P transfers to transport users
      const transfersRes = await pool.query(
        `SELECT 
            t.id,
            t.amount AS "amount",
            t.created_at AS "timestamp",
            u2.full_name AS "transporterName"
         FROM transactions t
         JOIN users u2 ON t.receiver_id = u2.id
         WHERE t.sender_id = $1 AND t.type = 'P2P_TRANSFER' AND u2.role = 'transport' AND t.status = 'SUCCESS'
         ORDER BY t.created_at DESC`,
        [customerId]
      );

      for (const row of transfersRes.rows) {
        list.push({
          title: `Transfer to ${row.transporterName || 'Transporter'}`,
          reference: `tkn${row.id}hso`,
          amount: Number.parseFloat(row.amount),
          createdAt: row.timestamp
        });
      }

    } catch (err) {
      console.error("Error fetching live transport transactions:", err);
    }

    // 3. If there are no live transport transactions, add mock records matching the mockup
    if (list.length === 0) {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);

      // Mocks matching the mockup
      list.push(
        {
          title: "Transfer to Cambi Driver",
          reference: "abc852fsdaihkjsa",
          amount: 100,
          createdAt: twoHoursAgo
        },
        {
          title: "Transfer to ABC Transport",
          reference: "abc63hsoiposdgpo",
          amount: 500,
          createdAt: oneDayAgo
        },
        {
          title: "Transfer to Rapido",
          reference: "abc63hsoiposdgpo",
          amount: 30,
          createdAt: threeDaysAgo
        },
        {
          title: "Redeemed to Fuel",
          reference: "abc454duyfashjsa",
          amount: 1000,
          createdAt: new Date("2025-07-25T12:00:00Z")
        }
      );
    }

    // Sort list by createdAt descending
    list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Dynamic formatting matching the mockup
    const formatRelativeOrAbsoluteTime = (timestamp) => {
      const date = new Date(timestamp);
      const now = new Date();
      const diffMs = now - date;

      if (diffMs < 0) {
        return date.toLocaleDateString('en-GB').replaceAll('/', '-');
      }

      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHr = Math.floor(diffMin / 60);
      const diffDays = Math.floor(diffHr / 24);

      if (diffSec < 60) {
        return "Just now";
      } else if (diffMin < 60) {
        return `${diffMin} ${diffMin === 1 ? 'minute' : 'minutes'} ago`;
      } else if (diffHr < 24) {
        return `${diffHr} ${diffHr === 1 ? 'hour' : 'hours'} ago`;
      } else if (diffDays < 7) {
        return `${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
      } else {
        const dd = String(date.getDate()).padStart(2, '0');
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const yyyy = date.getFullYear();
        return `${dd}-${mm}-${yyyy}`;
      }
    };

    return list.map(item => {
      let displayAmount = "";
      if (item.amount % 1 === 0) {
        displayAmount = `$${item.amount.toFixed(0)}`;
      } else {
        displayAmount = `$${item.amount.toFixed(2)}`;
      }

      return {
        title: item.title,
        reference: item.reference,
        amount: displayAmount,
        time: formatRelativeOrAbsoluteTime(item.createdAt)
      };
    });
  },

  getLocateStations: async (userLat, userLng) => {
    const result = await pool.query(
      `SELECT 
          id,
          station_id AS "stationId",
          full_name AS "name",
          address AS "streetAddress",
          location,
          extra_profile->>'operating_hours' AS "operatingHours",
          status,
          extra_profile->>'current_fuel' AS "currentFuel",
          extra_profile->>'pumps' AS "pumps",
          extra_profile->>'latitude' AS "latitude",
          extra_profile->>'longitude' AS "longitude"
       FROM users
       WHERE role = 'fuel' AND status = 'active'
       ORDER BY id ASC`
    );

    // Map each station to high-fidelity locate model matching the UI mockup
    // Centers pins nicely with matching distances and coordinates
    const defaultCoords = [
      { lat: 22.7196, lng: 75.8577, distance: "0.5km" },  // Shell - Downtown style
      { lat: 22.7256, lng: 75.8657, distance: "2 km" },   // DFS Platform style
      { lat: 22.7116, lng: 75.8427, distance: "4.5 km" }, // suburban style
      { lat: 22.7306, lng: 75.8757, distance: "10km" }    // Reliance style (Closed/Maintenance)
    ];

    const calculateDistance = (lat1, lon1, lat2, lon2) => {
      const R = 6371; // Radius of the earth in km
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const d = R * c; // Distance in km
      if (d < 1) {
        return `${(d * 1000).toFixed(0)}m`;
      }
      return `${d.toFixed(1)} km`;
    };

    return result.rows.map((row, idx) => {
      const fallback = defaultCoords[idx % defaultCoords.length];
      const lat = row.latitude !== null && row.latitude !== undefined ? Number.parseFloat(row.latitude) : fallback.lat;
      const lng = row.longitude !== null && row.longitude !== undefined ? Number.parseFloat(row.longitude) : fallback.lng;
      const displayStatus = row.status === 'active' ? 'Open' : 'Closed';

      let distanceStr = fallback.distance; // fallback distance
      if (userLat && userLng) {
        const uLat = Number.parseFloat(userLat);
        const uLng = Number.parseFloat(userLng);
        if (!Number.isNaN(uLat) && !Number.isNaN(uLng)) {
          distanceStr = calculateDistance(uLat, uLng, lat, lng);
        }
      }

      return {
        id: row.id,
        stationId: row.stationId || `STN${String(row.id).padStart(3, '0')}`,
        name: row.name || row.stationId || `Fuel Station #${row.id}`,
        address: row.streetAddress || row.location || "Authorized PetroCoin Station",
        operatingHours: row.operatingHours || "24/7",
        status: displayStatus,
        distance: distanceStr,
        latitude: lat,
        longitude: lng,
        fuelAvailable: row.currentFuel || "50000.00",
        pumps: row.pumps || 6
      };
    });
  },

  getFAQs: async () => {
    const result = await pool.query(
      `SELECT id, title AS question, content AS answer FROM system_utilities WHERE utility_type = 'faq' ORDER BY id ASC`
    );
    return result.rows;
  },

  upsertFAQ: async (id, question, answer) => {
    if (id) {
      const result = await pool.query(
        `UPDATE system_utilities 
         SET title = $1, content = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3 AND utility_type = 'faq'
         RETURNING id, title AS question, content AS answer`,
        [question, answer, id]
      );
      return result.rows[0] || null;
    } else {
      const result = await pool.query(
        `INSERT INTO system_utilities (utility_type, title, content)
         VALUES ('faq', $1, $2)
         RETURNING id, title AS question, content AS answer`,
        [question, answer]
      );
      return result.rows[0];
    }
  },

  deleteFAQ: async (id) => {
    const result = await pool.query(
      `DELETE FROM system_utilities WHERE id = $1 AND utility_type = 'faq' RETURNING id`,
      [id]
    );
    return result.rowCount > 0;
  },

  // ── Customer KYC ─────────────────────────────────────────────────────────

  submitKYC: async (customerId, { document_type, document_number, document_front, document_back, selfie_photo }) => {
    // KYC data stored in users.kyc_details JSONB column
    const result = await pool.query(
      `UPDATE users
       SET 
         kyc_details = kyc_details || jsonb_build_object(
           'doc_type',       $2::TEXT,
           'doc_number',     $3::TEXT,
           'doc_front',      $4::TEXT,
           'doc_back',       $5::TEXT,
           'selfie',         $6::TEXT,
           'submitted_at',   CURRENT_TIMESTAMP
         ),
         verification_status = CASE 
           WHEN verification_status = 'approved' THEN 'approved'
           ELSE 'pending'
         END,
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
       RETURNING id AS customer_id, 
                 kyc_details->>'doc_type' AS document_type, 
                 kyc_details->>'doc_number' AS document_number,
                 kyc_details->>'doc_front' AS document_front,
                 kyc_details->>'doc_back' AS document_back,
                 kyc_details->>'selfie' AS selfie_photo,
                 verification_status AS kyc_status,
                 updated_at AS submitted_at`,
      [customerId, document_type, document_number, document_front || null, document_back || null, selfie_photo || null]
    );
    return result.rows[0];
  },

  getKYCStatus: async (customerId) => {
    const result = await pool.query(
      `SELECT id AS customer_id,
              kyc_details->>'doc_type' AS document_type,
              kyc_details->>'doc_number' AS document_number,
              kyc_details->>'doc_front' AS document_front,
              kyc_details->>'doc_back' AS document_back,
              kyc_details->>'selfie' AS selfie_photo,
              verification_status AS kyc_status,
              kyc_details->>'admin_remarks' AS admin_remarks,
              (kyc_details->>'submitted_at')::TIMESTAMP AS submitted_at,
              (kyc_details->>'reviewed_at')::TIMESTAMP AS reviewed_at
       FROM users
       WHERE id = $1`,
      [customerId]
    );
    return result.rows[0] || null;
  }
};

export const AdminSummary = {
  getDashboardSummary: async () => {
    const [stats, merchants, stations] = await Promise.all([
      pool.query(getAdminGlobalStatsQuery),
      pool.query(getAdminRecentMerchantsQuery),
      pool.query(getAdminRecentFuelStationsQuery)
    ]);

    return {
      stats: {
        activeUsers: Number.parseInt(stats.rows[0].activeUsers, 10),
        totalTransactions: Number.parseFloat(stats.rows[0].totalTransactions),
        pendingApprovals: Number.parseInt(stats.rows[0].pendingApprovals, 10),
        systemUptime: "99.3%" // Placeholder or calculate if needed
      },
      recentMerchants: merchants.rows,
      fuelStationsOverview: stations.rows
    };
  }
};

// ─── Token Management Dashboard Model ───
export const AdminToken = {
  getDashboard: async (filters = {}) => {
    const { search, type, status } = filters;
    const formattedSearch = search ? `%${search}%` : null;
    const formattedType = type ? type.toLowerCase() : null;
    const formattedStatus = status === 'all' ? null : (status || null);

    // (Self-healing sync removed — all token data lives in the unified tokens table)

    const [statsResult, listResult, requestsResult] = await Promise.all([
      pool.query(getAdminTokensDashboardStatsQuery),
      pool.query(getAdminTokensListQuery, [formattedSearch, formattedType, formattedStatus]),
      AdminTokenRequest.getAllRequests()
    ]);

    const stats = statsResult.rows[0];
    return {
      stats: {
        totalTokens: Number.parseInt(stats.totalTokens || 0, 10),
        activeTokens: Number.parseInt(stats.activeTokens || 0, 10),
        redeemedTokens: Number.parseInt(stats.redeemedTokens || 0, 10),
        lostStolenTokens: Number.parseInt(stats.lostStolenTokens || 0, 10),
        totalValue: Number.parseFloat(stats.totalValue || 0),
        issuedThisMonth: Number.parseInt(stats.issuedThisMonth || 0, 10)
      },
      tokens: listResult.rows.map(row => {
        let displayValue = `$${Number.parseFloat(row.quantity).toFixed(2)}`;
        let displayType = "Pre-minted Token";
        if (row.tokenCategory === "Fuel") {
          displayType = "Fuel Token";
        } else if (row.tokenCategory === "Dynamic") {
          displayType = "Dynamic Token";
        }

        let qtyNum = Number.parseFloat(row.quantity);
        let formattedQuantity = parseInt(qtyNum).toString();

        return {
          ...row,
          quantity: formattedQuantity,
          tokenUnit: 1,
          tokenType: displayType,
          tokenValue: displayValue,
          currentHolder: `${row.ownerName} (${row.ownerType})`
        };
      }),
      requests: requestsResult.requests,
      requestsStats: requestsResult.stats
    };
  },

  getDetails: async (tokenId) => {
    const result = await pool.query(getAdminTokenDetailsQuery, [tokenId]);
    return result.rows[0];
  },

  getRequests: async () => {
    const query = `
      SELECT 
          t.id AS "id",
          'TO' || t.owner_id || RIGHT(t.id::text, 4) AS "tokenId",
          t.token_uid AS "tokenUid",
          u.full_name AS "ownerName",
          INITCAP(u.role) AS "ownerType",
          t.denomination::TEXT AS "quantity",
          t.status AS "status",
          INITCAP(REPLACE(t.token_type, '_', ' ')) AS "tokenCategory",
          TO_CHAR(t.created_at, 'YYYY-MM-DD HH24:MI') AS "requestDate"
      FROM tokens t
      JOIN users u ON u.id = t.owner_id
      WHERE t.status = 'pending'
      
      UNION ALL
      
      SELECT 
          t.id AS "id",
          'REQ-' || t.id AS "tokenId",
          'REQ-' || t.id AS "tokenUid",
          u.full_name AS "ownerName",
          INITCAP(u.role) AS "ownerType",
          COALESCE(t.audit_metadata->>'quantity', t.audit_metadata->>'number_of_tokens')::TEXT AS "quantity",
          'pending' AS "status",
          CASE COALESCE(t.audit_metadata->>'token_type', 'dynamic')
              WHEN 'pre_minted' THEN 'Pre-Minted'
              WHEN 'dynamic'    THEN 'Dynamic'
              ELSE INITCAP(COALESCE(t.audit_metadata->>'token_type', 'dynamic'))
          END AS "tokenCategory",
          TO_CHAR(t.created_at, 'YYYY-MM-DD HH24:MI') AS "requestDate"
      FROM transactions t
      JOIN users u ON u.id = COALESCE(t.sender_id, t.receiver_id)
      WHERE t.status = 'PENDING'
        AND t.type = 'MINT'
        AND ((t.audit_metadata->>'is_inventory_request')::BOOLEAN = true OR (t.audit_metadata->>'is_dynamic_mint_request')::BOOLEAN = true)
      ORDER BY "requestDate" DESC;
    `;
    const result = await pool.query(query);
    return result.rows;
  },

  approveRequest: async (tokenId) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        // Update token status to 'active' or 'available' based on token_type. Wait, 'available' for pre_minted, 'active' for fuel/dynamic
        const result = await client.query(`
            UPDATE tokens 
            SET status = CASE 
                WHEN token_type = 'pre_minted' THEN 'available' 
                ELSE 'active' 
            END,
            updated_at = CURRENT_TIMESTAMP
            WHERE (token_uid = $1 OR ('TO' || owner_id || RIGHT(id::text, 4)) = $1) AND status = 'pending'
            RETURNING *
        `, [tokenId]);

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            return null;
        }

        const token = result.rows[0];

        // Insert notification for the user
        await client.query(`
            INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
            VALUES ($1, $2, $3, $4, false)
        `, [
            'TOKEN_APPROVED',
            `Your token request for $${token.denomination} has been approved.`,
            JSON.stringify({ tokenUid: token.token_uid, denomination: token.denomination }),
            token.owner_id
        ]);

        // Insert notification for the merchant/user in system_utilities
        await client.query(`
            INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
            VALUES ('notification', $1, $2, $3, jsonb_build_object('type', 'token_approved', 'is_read', false))
        `, [
            token.owner_id,
            'Token Request Approved',
            `Your token request for $${token.denomination} has been approved.`
        ]);

        await client.query("COMMIT");

        // Emit live socket event
        try {
            const { getIo } = await import("../socket.js");
            getIo().emit("new_notification", {
                id: Math.floor(Math.random() * 1000000),
                type: 'token_approved',
                message: `Your token request for $${token.denomination} has been approved.`,
                created_at: new Date().toISOString(),
                is_read: false
            });
        } catch (socketErr) {
            console.error("Socket emit error on approve:", socketErr);
        }

        return token;
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
  },

  rejectRequest: async (tokenId) => {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await client.query(`
            UPDATE tokens 
            SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
            WHERE (token_uid = $1 OR ('TO' || owner_id || RIGHT(id::text, 4)) = $1) AND status = 'pending'
            RETURNING *
        `, [tokenId]);

        if (result.rows.length === 0) {
            await client.query("ROLLBACK");
            return null;
        }

        const token = result.rows[0];

        // Insert notification for the user
        await client.query(`
            INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
            VALUES ($1, $2, $3, $4, false)
        `, [
            'TOKEN_REJECTED',
            `Your token request for $${token.denomination} was rejected.`,
            JSON.stringify({ tokenUid: token.token_uid, denomination: token.denomination }),
            token.owner_id
        ]);

        // Insert notification for the merchant/user in system_utilities
        await client.query(`
            INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
            VALUES ('notification', $1, $2, $3, jsonb_build_object('type', 'token_rejected', 'is_read', false))
        `, [
            token.owner_id,
            'Token Request Rejected',
            `Your token request for $${token.denomination} was rejected.`
        ]);

        await client.query("COMMIT");

        // Emit live socket event
        try {
            const { getIo } = await import("../socket.js");
            getIo().emit("new_notification", {
                id: Math.floor(Math.random() * 1000000),
                type: 'token_rejected',
                message: `Your token request for $${token.denomination} was rejected.`,
                created_at: new Date().toISOString(),
                is_read: false
            });
        } catch (socketErr) {
            console.error("Socket emit error on reject:", socketErr);
        }

        return token;
    } catch (err) {
        await client.query("ROLLBACK");
        throw err;
    } finally {
        client.release();
    }
  },

  transfer: async (tokenId, recipientEmail, quantity, notes) => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Find token in unified tokens table
      const tokenRes = await client.query(
        `SELECT tk.*, u.id AS owner_id, u.token_balance AS ownerBalance
         FROM tokens tk
         JOIN users u ON u.id = tk.owner_id
         WHERE tk.token_uid = $1 OR ('TO' || tk.owner_id || RIGHT(tk.id::text, 4)) = $1`,
        [tokenId]
      );
      if (tokenRes.rows.length === 0) throw new Error("Token not found");
      const token = tokenRes.rows[0];

      if (token.status !== 'active') throw new Error(`Token is not active. Current status: ${token.status}`);
      if (Number.parseFloat(token.denomination) < Number.parseFloat(quantity)) {
        throw new Error(`Insufficient token balance. Available: ${token.denomination}, Requested: ${quantity}`);
      }

      const recRes = await client.query('SELECT * FROM users WHERE email = $1', [recipientEmail]);
      if (recRes.rows.length === 0) throw new Error("Recipient email not found in our system");
      const recipient = recRes.rows[0];

      // Update wallet balances
      await client.query('UPDATE users SET token_balance = COALESCE(token_balance, 0) - $1 WHERE id = $2', [quantity, token.owner_id]);
      await client.query('UPDATE users SET token_balance = COALESCE(token_balance, 0) + $1 WHERE id = $2', [quantity, recipient.id]);

      // Update or split the token in the tokens table
      const newDenomination = Number.parseFloat(token.denomination) - Number.parseFloat(quantity);
      if (newDenomination <= 0) {
        // Transfer ownership of entire token
        await client.query(
          'UPDATE tokens SET owner_id = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [recipient.id, token.id]
        );
      } else {
        // Reduce sender token, create new token for recipient
        await client.query(
          'UPDATE tokens SET denomination = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [newDenomination, token.id]
        );
        const newUid = `TKN-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
        await client.query(
          `INSERT INTO tokens (token_uid, owner_id, token_type, denomination, status)
           VALUES ($1, $2, 'fuel', $3, 'active')`,
          [newUid, recipient.id, quantity]
        );
      }

      // Log P2P transfer in transactions
      await client.query(
        `INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
         VALUES ($1, $2, 'P2P_TRANSFER', $3, 'SUCCESS', $4::jsonb)`,
        [token.owner_id, recipient.id, quantity, JSON.stringify({ notes: notes || null, token_uid: token.token_uid })]
      );

      // Add notifications
      await client.query(`
        INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
        VALUES ('notification', $1, $2, $3, jsonb_build_object('type', 'p2p_transfer_received', 'is_read', false))
      `, [recipient.id, 'Token Received', `You have received a token transfer of $${quantity}.`]);

      await client.query(`
        INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
        VALUES ($1, $2, $3, $4, false)
      `, ['p2p_transfer', `Token transfer of $${quantity} completed.`, JSON.stringify({ quantity, senderId: token.owner_id, receiverId: recipient.id }), token.owner_id]);
      
      try {
        const { getIo } = await import("../socket.js");
        getIo().emit("new_notification", {
            id: Math.floor(Math.random() * 1000000),
            type: 'p2p_transfer',
            title: 'Token Transfer',
            message: `Token transfer of $${quantity} completed.`,
            is_read: false,
            created_at: new Date()
        });
      } catch(e) { console.error(e); }

      await client.query('COMMIT');
      return { success: true, message: "Token transferred successfully" };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  markLostStolen: async (tokenId, incidentData) => {
    const { incidentType, dateReported, location, description } = incidentData;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Find token in unified tokens table
      const tokenRes = await client.query(
        `SELECT tk.*, u.id AS owner_id
         FROM tokens tk
         JOIN users u ON u.id = tk.owner_id
         WHERE tk.token_uid = $1 OR ('TO' || tk.owner_id || RIGHT(tk.id::text, 4)) = $1`,
        [tokenId]
      );
      if (tokenRes.rows.length === 0) throw new Error("Token not found");
      const token = tokenRes.rows[0];

      if (token.status !== 'active') throw new Error(`Token is already in status: ${token.status}`);

      await client.query(
        "UPDATE tokens SET status = 'lost', updated_at = CURRENT_TIMESTAMP WHERE id = $1",
        [token.id]
      );

      // Log incident in system_utilities
      await client.query(
        `INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
         VALUES ('notification', $1, $2, $3, $4::jsonb)`,
        [
          token.owner_id,
          `Token ${incidentType}`,
          description || `Token marked as ${incidentType}`,
          JSON.stringify({ incident_type: incidentType, date_reported: dateReported || new Date(), location: location || null, token_uid: token.token_uid })
        ]
      );

      await client.query('COMMIT');
      return { success: true, message: `Token marked as ${incidentType} successfully` };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },

  burn: async (tokenId, burnData) => {
    const { quantity, reason, burnDate, description } = burnData;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Find token in unified tokens table
      const tokenRes = await client.query(
        `SELECT tk.*, u.id AS owner_id
         FROM tokens tk
         JOIN users u ON u.id = tk.owner_id
         WHERE tk.token_uid = $1 OR ('TO' || tk.owner_id || RIGHT(tk.id::text, 4)) = $1`,
        [tokenId]
      );
      if (tokenRes.rows.length === 0) throw new Error("Token not found");
      const token = tokenRes.rows[0];

      if (token.status !== 'active' && token.status !== 'lost') {
        throw new Error(`Token cannot be burned in status: ${token.status}`);
      }
      if (Number.parseFloat(token.denomination) < Number.parseFloat(quantity)) {
        throw new Error(`Burn quantity (${quantity}) exceeds token denomination (${token.denomination})`);
      }

      const newDenomination = Number.parseFloat(token.denomination) - Number.parseFloat(quantity);
      const newStatus = newDenomination <= 0 ? 'burnt' : token.status;

      await client.query(
        "UPDATE tokens SET denomination = $1, status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3",
        [Math.max(0, newDenomination), newStatus, token.id]
      );

      await client.query(
        "UPDATE users SET token_balance = GREATEST(COALESCE(token_balance, 0) - $1, 0) WHERE id = $2",
        [quantity, token.owner_id]
      );

      // Log BURN transaction in transactions table
      await client.query(
        `INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
         VALUES ($1, NULL, 'BURN', $2, 'SUCCESS', $3::jsonb)`,
        [token.owner_id, quantity, JSON.stringify({ reason: reason || null, burn_date: burnDate || new Date(), description: description || null, token_uid: token.token_uid })]
      );

      await client.query('COMMIT');
      return { success: true, message: "Tokens burned/destroyed successfully" };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
};

// ─── Admin Transactions & Compliance Dashboard Model ───
export const AdminTransaction = {
  getDashboard: async (filters = {}) => {
    const { search, type, status } = filters;
    const formattedSearch = search ? `%${search}%` : null;

    // Map Redemption/Transfer filters to DB values
    let formattedType = null;
    if (type) {
      formattedType = type.toLowerCase() === 'redemption' ? 'Redemption' : 'Transfer';
    }
    const formattedStatus = status || null;

    const [statsResult, listResult] = await Promise.all([
      pool.query(getAdminTransactionsDashboardStatsQuery),
      pool.query(getAdminTransactionsListQuery, [formattedSearch, formattedType, formattedStatus])
    ]);

    const stats = statsResult.rows[0];
    return {
      stats: {
        totalTransactions: Number.parseInt(stats.totalTransactions || 0, 10),
        completed: Number.parseInt(stats.completed || 0, 10),
        flagged: Number.parseInt(stats.flagged || 0, 10),
        pendingReview: Number.parseInt(stats.pendingReview || 0, 10),
        totalVolume: Number.parseFloat(stats.totalVolume || 0)
      },
      transactions: listResult.rows
    };
  },

  getDetails: async (txnId) => {
    const result = await pool.query(getAdminTransactionDetailsQuery, [txnId]);
    return result.rows[0] || null;
  },

  submitReport: async (txnId, reportData) => {
    const { reason, severityLevel, detailedDescription, freezeAccount, notifyUser } = reportData;
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Fetch transaction to ensure it exists (cast id to text for safe comparison)
      const txRes = await client.query(
        "SELECT * FROM transactions WHERE id::text = $1 OR ('TXN' || LPAD(id::text, 3, '0')) = $1",
        [txnId]
      );
      if (txRes.rows.length === 0) throw new Error("Transaction not found");
      const transaction = txRes.rows[0];

      // Insert compliance report
      const reportRes = await client.query(insertComplianceReportQuery, [
        transaction.id,
        reason,
        severityLevel,
        detailedDescription || null,
        freezeAccount || false,
        notifyUser || false
      ]);

      // Flag transaction in main ledger (mark as FAILED) — pass id as text string
      const txUpdateRes = await client.query(flagTransactionQuery, ['FAILED', transaction.id.toString()]);

      // Freeze sender account if checked — pass id as text string
      let userUpdateRes = null;
      if (freezeAccount) {
        userUpdateRes = await client.query(freezeUserAccountQuery, [transaction.id.toString()]);
      }

      await client.query('COMMIT');
      return {
        success: true,
        message: "Transaction flagged and compliance protocol successfully initiated",
        data: {
          report: reportRes.rows[0],
          transaction: txUpdateRes.rows[0],
          frozenUser: userUpdateRes ? userUpdateRes.rows[0] : null
        }
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
};

// Helper function to capitalize status strings
const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

// ─── Compliance Management Dashboard Model ───
export const AdminCompliance = {
  getDashboard: async (filters = {}) => {
    // 1. Fetch all customer KYC from unified users.kyc_details
    const customerKycQuery = `
      SELECT 
        u.id AS "kycId",
        'KYC' AS "type",
        u.full_name AS "entityName",
        'Customer' AS "entityType",
        'CUS' || LPAD(u.id::text, 3, '0') AS "entityId",
        u.email AS "email",
        INITCAP(COALESCE(u.verification_status, 'pending')) AS "status",
        TO_CHAR(COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at), 'YYYY-MM-DD') AS "submitted",
        CASE 
          WHEN (u.kyc_details->>'doc_front') IS NOT NULL 
            OR (u.kyc_details->>'doc_back') IS NOT NULL 
            OR (u.kyc_details->>'selfie') IS NOT NULL THEN 'Received'
          ELSE 'Missing'
        END AS "document",
        COALESCE(
          u.kyc_details->>'admin_remarks',
          CASE u.verification_status
            WHEN 'pending' THEN 'Document Submitted - Awaited Verification'
            WHEN 'approved' THEN 'All Documents Verified'
            WHEN 'rejected' THEN 'Document Failed Verification - resubmission required'
            ELSE 'Under Review'
          END
        ) AS "notes",
        COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at) AS submitted_at,
        u.kyc_details->>'doc_type' AS "documentType",
        u.kyc_details->>'doc_number' AS "documentNumber",
        u.kyc_details->>'doc_front' AS "documentFront",
        u.kyc_details->>'doc_back' AS "documentBack",
        u.kyc_details->>'selfie' AS "selfiePhoto",
        TO_CHAR(COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at), 'DD/MM/YYYY HH12:MI AM') AS "submittedAt",
        TO_CHAR(COALESCE((u.kyc_details->>'reviewed_at')::TIMESTAMP, u.updated_at), 'DD/MM/YYYY HH12:MI AM') AS "reviewedAt"
      FROM users u
      WHERE u.role = 'customer' AND (u.kyc_details IS NOT NULL AND u.kyc_details != '{}')
    `;

    // 2. Fetch all merchant KYC from unified users.kyc_details
    const merchantKycQuery = `
      SELECT 
        u.id AS "kycId",
        'KYC' AS "type",
        COALESCE(u.business_name, u.full_name) AS "entityName",
        'Merchant' AS "entityType",
        'MER' || LPAD(u.id::text, 3, '0') AS "entityId",
        u.email AS "email",
        INITCAP(COALESCE(u.verification_status, 'pending')) AS "status",
        TO_CHAR(COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at), 'YYYY-MM-DD') AS "submitted",
        CASE 
          WHEN COALESCE(u.kyc_document, u.kyc_details->>'national_id_document') IS NOT NULL 
            OR COALESCE(u.kyc_details->>'selfie_photo', u.kyc_details->>'selfie') IS NOT NULL THEN 'Received'
          ELSE 'Missing'
        END AS "document",
        COALESCE(
          u.kyc_details->>'admin_remarks',
          CASE u.verification_status
            WHEN 'pending' THEN 'Document Submitted - Awaited Verification'
            WHEN 'approved' THEN 'All Documents Verified'
            WHEN 'rejected' THEN 'Document Failed Verification - resubmission required'
            ELSE 'Under Review'
          END
        ) AS "notes",
        COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at) AS submitted_at,
        u.full_name AS "merchantName",
        u.business_name AS "businessName",
        u.kyc_details->>'registration_number' AS "registrationNumber",
        u.kyc_details->>'owner_full_name' AS "ownerFullName",
        u.kyc_details->>'mobile_number' AS "mobileNumber",
        u.kyc_details->>'national_id_number' AS "nationalIdNumber",
        COALESCE(u.kyc_document, u.kyc_details->>'national_id_document') AS "nationalIdDocument",
        COALESCE(u.kyc_details->>'selfie_photo', u.kyc_details->>'selfie') AS "selfiePhoto",
        u.kyc_details->>'bank_name' AS "bankName",
        u.kyc_details->>'bank_holder_name' AS "bankHolderName",
        u.kyc_details->>'account_number' AS "accountNumber",
        u.kyc_details->>'ifsc_code' AS "ifscCode",
        u.kyc_details->>'bank_passbook' AS "bankPassbook",
        TO_CHAR(COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at), 'DD/MM/YYYY HH12:MI AM') AS "submittedAt",
        TO_CHAR(COALESCE((u.kyc_details->>'reviewed_at')::TIMESTAMP, u.updated_at), 'DD/MM/YYYY HH12:MI AM') AS "reviewedAt"
      FROM users u
      WHERE u.role = 'merchant' AND (u.kyc_details IS NOT NULL AND u.kyc_details != '{}')
    `;

    // 3. Fetch all other roles (fuel, transport, merchant_outlet) KYC
    const othersKycQuery = `
      SELECT 
        u.id AS "kycId",
        'KYC' AS "type",
        COALESCE(u.business_name, u.full_name) AS "entityName",
        INITCAP(REPLACE(u.role, '_', ' ')) AS "entityType",
        CASE 
          WHEN u.role = 'merchant_outlet' THEN 'MOU'
          WHEN u.role = 'transport' THEN 'TRA'
          WHEN u.role = 'fuel' THEN 'FUE'
          ELSE UPPER(SUBSTRING(u.role FROM 1 FOR 3))
        END || LPAD(u.id::text, 3, '0') AS "entityId",
        u.email AS "email",
        u.role AS "role",
        INITCAP(COALESCE(u.verification_status, 'pending')) AS "status",
        TO_CHAR(COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at), 'YYYY-MM-DD') AS "submitted",
        CASE 
          WHEN (u.kyc_details->>'doc_front') IS NOT NULL 
            OR (u.kyc_details->>'doc_back') IS NOT NULL 
            OR (u.kyc_details->>'national_id_document') IS NOT NULL 
            OR (u.kyc_details->>'selfie') IS NOT NULL THEN 'Received'
          ELSE 'Missing'
        END AS "document",
        COALESCE(
          u.kyc_details->>'admin_remarks',
          CASE u.verification_status
            WHEN 'pending' THEN 'Document Submitted - Awaited Verification'
            WHEN 'approved' THEN 'All Documents Verified'
            WHEN 'rejected' THEN 'Document Failed Verification - resubmission required'
            ELSE 'Under Review'
          END
        ) AS "notes",
        COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at) AS submitted_at,
        u.kyc_details->>'doc_type' AS "documentType",
        COALESCE(u.kyc_details->>'doc_number', u.kyc_details->>'national_id_number') AS "documentNumber",
        COALESCE(u.kyc_details->>'doc_front', u.kyc_details->>'national_id_document') AS "documentFront",
        u.kyc_details->>'doc_back' AS "documentBack",
        u.kyc_details->>'selfie' AS "selfiePhoto",
        TO_CHAR(COALESCE((u.kyc_details->>'submitted_at')::TIMESTAMP, u.created_at), 'DD/MM/YYYY HH12:MI AM') AS "submittedAt",
        TO_CHAR(COALESCE((u.kyc_details->>'reviewed_at')::TIMESTAMP, u.updated_at), 'DD/MM/YYYY HH12:MI AM') AS "reviewedAt"
      FROM users u
      WHERE u.role IN ('fuel', 'transport', 'merchant_outlet') AND (u.kyc_details IS NOT NULL AND u.kyc_details != '{}')
    `;

    const [customers, merchants, others] = await Promise.all([
      pool.query(customerKycQuery),
      pool.query(merchantKycQuery),
      pool.query(othersKycQuery)
    ]);

    // Format both and merge
    // requestId encodes entity type + actual DB id for reversible lookup:
    //   Merchant: KYC_MER_<id>  e.g. KYC_MER_002
    //   Customer: KYC_CUS_<id>  e.g. KYC_CUS_005
    let combined = [];

    const formattedCustomers = customers.rows.map(r => ({
      requestId: `KYC${String(r.kycId).padStart(4, '0')}`,
      ...r
    }));

    const formattedMerchants = merchants.rows.map(r => ({
      requestId: `KYC${String(r.kycId).padStart(4, '0')}`,
      merchantId: `MER${String(r.kycId).padStart(3, '0')}`,
      ...r
    }));

    const formattedOthers = others.rows.map(r => {
      return {
        requestId: `KYC${String(r.kycId).padStart(4, '0')}`,
        ...r
      };
    });

    combined = [...formattedMerchants, ...formattedCustomers, ...formattedOthers];

    // Sort by submitted_at DESC
    combined.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));

    // Stats calculations (always from full unfiltered set)
    const totalRequests = combined.length;
    const pending = combined.filter(r => r.status.toLowerCase() === 'pending').length;
    const approved = combined.filter(r => r.status.toLowerCase() === 'approved').length;
    const rejected = combined.filter(r => r.status.toLowerCase() === 'rejected').length;
    const missingDocs = combined.filter(r => r.document === 'Missing').length;

    // Apply optional filter on status
    if (filters.status) {
      combined = combined.filter(r => r.status.toLowerCase() === filters.status.toLowerCase());
    }

    // Apply optional filter on search (requestId, entityName, email, merchantId)
    if (filters.search) {
      const q = filters.search.toLowerCase();
      combined = combined.filter(r =>
        r.requestId.toLowerCase().includes(q) ||
        r.entityName.toLowerCase().includes(q) ||
        r.email?.toLowerCase().includes(q) ||
        r.merchantId?.toLowerCase().includes(q) ||
        r.entityId?.toLowerCase().includes(q)
      );
    }

    return {
      stats: {
        totalRequests,
        pending,
        approved,
        rejected,
        missingDocs
      },
      list: combined
    };
  },

  getDetails: async (requestId) => {
    const internalId = Number.parseInt(requestId.replaceAll(/\D/g, ''), 10);

    if (!internalId || Number.isNaN(internalId)) {
      throw new Error(`Invalid requestId format: ${requestId}`);
    }

    const res = await pool.query(
      `SELECT id, full_name, business_name, email, role, verification_status, kyc_details, kyc_document, created_at, updated_at 
       FROM users WHERE id = $1`,
      [internalId]
    );

    if (res.rows.length === 0) return null;

    const user = res.rows[0];
    const details = user.kyc_details || {};

    return {
      requestId,
      userId: user.id,
      entityName: user.business_name || user.full_name,
      entityType: user.role,
      email: user.email,
      status: user.verification_status,
      submittedAt: details.submitted_at || user.created_at,
      reviewedAt: details.reviewed_at || user.updated_at,
      adminRemarks: details.admin_remarks || null,
      documents: {
        documentFront: details.doc_front || details.national_id_document || user.kyc_document || null,
        documentBack: details.doc_back || null,
        selfiePhoto: details.selfie || details.selfie_photo || null,
        bankPassbook: details.bank_passbook || null
      },
      additionalData: details // include all extra parsed fields
    };
  },

  submitRequest: async (data) => {
    const { entityId, entityType, documentType, documentNumber, documentFront, documentBack, selfiePhoto } = data;

    // Resolve user internal DB ID from prefixed ID (like CUS020 or MER005 or direct numeric ID)
    let internalId = entityId;
    if (typeof entityId === 'string') {
      internalId = Number.parseInt(entityId.replace(/\D/g, ''), 10);
    }

    if (entityType.toLowerCase() === 'merchant') {
      // Store KYC in users.kyc_details JSONB
      const res = await pool.query(
        `UPDATE users
         SET kyc_details = kyc_details || jsonb_build_object(
           'business_name',        $2::TEXT,
           'registration_number',  $3::TEXT,
           'owner_full_name',      $4::TEXT,
           'mobile_number',        $5::TEXT,
           'national_id_number',   $6::TEXT,
           'national_id_document', $7::TEXT,
           'selfie',               $8::TEXT,
           'bank_passbook',        $9::TEXT,
           'submitted_at',         CURRENT_TIMESTAMP
         ),
         verification_status = 'pending',
         updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING id, kyc_details, verification_status AS kyc_status`,
        [
          internalId,
          data.businessName || 'Merchant Business',
          documentNumber || 'REG' + internalId,
          data.ownerFullName || 'Merchant Owner',
          data.mobileNumber || '0000000000',
          documentNumber || 'NAT' + internalId,
          documentFront || null,
          selfiePhoto || null,
          data.bankPassbook || null
        ]
      );
      return res.rows[0];
    } else {
      const res = await pool.query(
        `UPDATE users
         SET kyc_details = kyc_details || jsonb_build_object(
           'doc_type',    $2::TEXT,
           'doc_number',  $3::TEXT,
           'doc_front',   $4::TEXT,
           'doc_back',    $5::TEXT,
           'selfie',      $6::TEXT,
           'submitted_at', CURRENT_TIMESTAMP
         ),
         verification_status = 'pending',
         updated_at = CURRENT_TIMESTAMP
         WHERE id = $1
         RETURNING id, kyc_details, verification_status AS kyc_status`,
        [
          internalId,
          documentType || 'passport',
          documentNumber || 'DOC' + internalId,
          documentFront || null,
          documentBack || null,
          selfiePhoto || null
        ]
      );
      return res.rows[0];
    }
  },

  reviewRequest: async (requestId, { status, adminRemarks }) => {
    const internalId = Number.parseInt(requestId.replaceAll(/\D/g, ''), 10);

    if (!internalId || Number.isNaN(internalId)) {
      throw new Error(`Invalid requestId format: ${requestId}`);
    }

    const res = await pool.query(
      `UPDATE users
       SET 
         verification_status = $1,
         kyc_details = kyc_details || jsonb_build_object(
           'admin_remarks', $2::TEXT,
           'reviewed_at', CURRENT_TIMESTAMP::text
         ),
         updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
       RETURNING id, role, verification_status AS "kycStatus", email,
         kyc_details->>'admin_remarks' AS "adminRemarks",
         kyc_details->>'reviewed_at' AS "reviewedAt"`,
      [status.toLowerCase(), adminRemarks || null, internalId]
    );

    if (res.rows.length > 0) {
      const row = res.rows[0];
      return {
        requestId,
        userId: row.id,
        role: row.role,
        email: row.email,
        status: capitalize(status),
        kycStatus: row.kycStatus,
        adminRemarks: row.adminRemarks || adminRemarks,
        reviewedAt: row.reviewedAt || new Date().toISOString()
      };
    }

    // Record not found
    throw new Error(`No user found for requestId: ${requestId}`);
  },

  getDocumentForDownload: async (requestId) => {
    const internalId = Number.parseInt(requestId.replaceAll(/\D/g, ''), 10);

    if (internalId && internalId > 0) {
      const res = await pool.query(
        `SELECT kyc_details, kyc_document, role FROM users WHERE id = $1`,
        [internalId]
      );

      if (res.rows.length > 0) {
        const { kyc_details, kyc_document, role } = res.rows[0];
        if (role === 'merchant') {
          return {
            document: kyc_document || kyc_details?.national_id_document || kyc_details?.selfie_photo || kyc_details?.selfie || null,
            allDocuments: {
              nationalIdDocument: kyc_document || kyc_details?.national_id_document,
              selfiePhoto: kyc_details?.selfie_photo || kyc_details?.selfie,
              bankPassbook: kyc_details?.bank_passbook
            }
          };
        } else {
          return {
            document: kyc_details?.doc_front || kyc_details?.doc_back || kyc_details?.selfie || null,
            allDocuments: {
              documentFront: kyc_details?.doc_front,
              documentBack: kyc_details?.doc_back,
              selfiePhoto: kyc_details?.selfie
            }
          };
        }
      }
    }

    return { document: null, allDocuments: {} };
  }
};

// ─── Admin Reports & Analytics Dashboard Model ───
export const AdminAnalytics = {
  getReportsAnalytics: async () => {
    const fetchOverviewCards = async () => {
      // 1. Fetch card statistics (current month and last month for comparisons)
      const revenueQuery = `
        SELECT 
          COALESCE(SUM(amount), 0)::NUMERIC AS total,
          COALESCE(SUM(amount) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)), 0)::NUMERIC AS current_month,
          COALESCE(SUM(amount) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND created_at < DATE_TRUNC('month', CURRENT_DATE)), 0)::NUMERIC AS last_month
        FROM transactions 
        WHERE status = 'SUCCESS';
      `;

      const countQuery = `
        SELECT 
          COUNT(*)::INT AS total,
          COUNT(*) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE))::INT AS current_month,
          COUNT(*) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND created_at < DATE_TRUNC('month', CURRENT_DATE))::INT AS last_month
        FROM transactions 
        WHERE status = 'SUCCESS';
      `;

      const avgQuery = `
        SELECT 
          COALESCE(AVG(amount), 0)::NUMERIC AS total,
          COALESCE(AVG(amount) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE)), 0)::NUMERIC AS current_month,
          COALESCE(AVG(amount) FILTER (WHERE created_at >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month') AND created_at < DATE_TRUNC('month', CURRENT_DATE)), 0)::NUMERIC AS last_month
        FROM transactions 
        WHERE status = 'SUCCESS';
      `;

      const conversionRateQuery = `
        SELECT 
          COUNT(*) FILTER (WHERE status = 'active')::INT AS active_tokens,
          COUNT(*)::INT AS total_tokens
        FROM tokens WHERE token_type = 'fuel';
      `;

      const [revenueRes, countRes, avgRes, crRes] = await Promise.all([
        pool.query(revenueQuery),
        pool.query(countQuery),
        pool.query(avgQuery),
        pool.query(conversionRateQuery)
      ]);

      const revRow = revenueRes.rows[0];
      const cntRow = countRes.rows[0];
      const avgRow = avgRes.rows[0];
      const crRow = crRes.rows[0];

      const calcPercentageChange = (curr, prev) => {
        const c = Number.parseFloat(curr);
        const p = Number.parseFloat(prev);
        if (p === 0) return c > 0 ? 100 : 0;
        return Number.parseFloat((((c - p) / p) * 100).toFixed(1));
      };

      const formatRevenue = (val) => {
        const num = Number.parseFloat(val);
        if (num >= 1000000) return `$${(num / 1000000).toFixed(1)}M`;
        if (num >= 1000) return `$${(num / 1000).toFixed(1)}K`;
        return `$${num.toFixed(2)}`;
      };

      const formatCount = (val) => {
        return Number.parseInt(val, 10).toLocaleString('en-US');
      };

      const formatAvg = (val) => {
        return `$${Number.parseFloat(val).toFixed(2)}`;
      };

      const activeT = Number.parseInt(crRow.active_tokens, 10);
      const totalT = Number.parseInt(crRow.total_tokens, 10);
      const liveCR = totalT > 0 ? (activeT / totalT) * 100 : 0;

      const displayRevenueVal = Number.parseFloat(revRow.total);
      const displayCountVal = cntRow.total;
      const displayAvgVal = Number.parseFloat(avgRow.total);
      const displayCRVal = liveCR;

      const revChange = calcPercentageChange(revRow.current_month, revRow.last_month);
      const countChange = calcPercentageChange(cntRow.current_month, cntRow.last_month);
      const avgChange = calcPercentageChange(avgRow.current_month, avgRow.last_month);

      const displayRevChange = revChange;
      const displayCountChange = countChange;
      const displayAvgChange = avgChange;
      const displayCRChange = 0;

      return {
        totalRevenue: {
          value: formatRevenue(displayRevenueVal),
          change: `${displayRevChange >= 0 ? '+' : ''}${displayRevChange}%`,
          isPositive: displayRevChange >= 0
        },
        transactions: {
          value: formatCount(displayCountVal),
          change: `${displayCountChange >= 0 ? '+' : ''}${displayCountChange}%`,
          isPositive: displayCountChange >= 0
        },
        avgTransaction: {
          value: formatAvg(displayAvgVal),
          change: `${displayAvgChange >= 0 ? '+' : ''}${displayAvgChange}%`,
          isPositive: displayAvgChange >= 0
        },
        conversionRate: {
          value: `${displayCRVal.toFixed(1)}%`,
          change: `${displayCRChange >= 0 ? '+' : ''}${displayCRChange}%`,
          isPositive: displayCRChange >= 0
        }
      };
    };

    const fetchTransactionTrends = async () => {
      // 2. Fetch Transaction Trends (Last 12 Months)
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const trends = [];
      const now = new Date();

      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mName = monthNames[d.getMonth()];
        const year = d.getFullYear();
        const key = `${year}-${String(d.getMonth() + 1).padStart(2, '0')}`;

        trends.push({
          month: mName,
          key,
          transactions: 0,
          revenue: 0
        });
      }

      const trendsQuery = `
        SELECT 
          TO_CHAR(created_at, 'YYYY-MM') AS month_key,
          COUNT(*)::INT AS tx_count,
          COALESCE(SUM(amount), 0)::NUMERIC AS rev_sum
        FROM transactions
        WHERE status = 'SUCCESS'
        GROUP BY TO_CHAR(created_at, 'YYYY-MM');
      `;
      const trendsRes = await pool.query(trendsQuery);

      for (const row of trendsRes.rows) {
        const match = trends.find(t => t.key === row.month_key);
        if (match) {
          match.transactions += row.tx_count;
          match.revenue += Math.round(Number.parseFloat(row.rev_sum));
        }
      }

      return trends.map(({ month, transactions, revenue }) => ({ month, transactions, revenue }));
    };

    const fetchMerchantStatus = async () => {
      // 3. Merchant Status Distribution
      const merchantQuery = `
        SELECT 
          COUNT(*) FILTER (WHERE LOWER(verification_status) = 'verified' OR LOWER(verification_status) = 'approved')::INT AS approved,
          COUNT(*) FILTER (WHERE LOWER(verification_status) = 'pending')::INT AS pending,
          COUNT(*) FILTER (WHERE LOWER(verification_status) = 'rejected')::INT AS rejected
        FROM users
        WHERE role = 'merchant';
      `;
      const merchantRes = await pool.query(merchantQuery);
      const merchRow = merchantRes.rows[0];

      return {
        approved: merchRow.approved,
        pending: merchRow.pending,
        rejected: merchRow.rejected
      };
    };

    const fetchFuelDistribution = async () => {
      // 4. Fuel Type Distribution (Last 12 Months)
      const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const fuelDistribution = [];
      const now = new Date();

      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mName = monthNames[d.getMonth()];
        const year = d.getFullYear();
        const key = `${year}-${String(d.getMonth() + 1).padStart(2, '0')}`;

        fuelDistribution.push({
          month: mName,
          key,
          diesel: 0,
          petrol: 0
        });
      }

      const fuelQuery = `
        SELECT 
          TO_CHAR(created_at, 'YYYY-MM') AS month_key,
          COALESCE(audit_metadata->>'fuel_type', 'Petrol') as fuel_type,
          SUM(amount)::NUMERIC AS volume
        FROM transactions
        WHERE status = 'SUCCESS'
        GROUP BY TO_CHAR(created_at, 'YYYY-MM'), COALESCE(audit_metadata->>'fuel_type', 'Petrol');
      `;
      const fuelRes = await pool.query(fuelQuery);

      for (const row of fuelRes.rows) {
        const match = fuelDistribution.find(f => f.key === row.month_key);
        if (match) {
          const type = row.fuel_type.toLowerCase();
          if (type === 'diesel') {
            match.diesel += Math.round(Number.parseFloat(row.volume));
          } else if (type === 'petrol') {
            match.petrol += Math.round(Number.parseFloat(row.volume));
          }
        }
      }

      return fuelDistribution.map(({ month, diesel, petrol }) => ({ month, diesel, petrol }));
    };

    // Run all independent analytics queries in parallel
    const [cards, transactionTrends, merchantStatus, fuelTypeDistribution] = await Promise.all([
      fetchOverviewCards(),
      fetchTransactionTrends(),
      fetchMerchantStatus(),
      fetchFuelDistribution()
    ]);

    return {
      cards,
      transactionTrends,
      merchantStatus,
      fuelTypeDistribution
    };
  }
};

// ─── Super Admin System Settings Model ───
export const AdminSettings = {
  getSettings: async () => {
    // Settings stored in system_utilities with utility_type = 'setting'
    const res = await pool.query(
      "SELECT metadata FROM system_utilities WHERE utility_type = 'setting' AND title = 'admin_settings' ORDER BY id DESC LIMIT 1"
    );
    if (res.rows.length === 0 || !res.rows[0].metadata) {
      return {
        site_name: 'Admin Panel',
        site_url: 'https://admin@example.com',
        admin_email: 'admin@example.com',
        app_version: '1.0.0',
        last_updated: new Date(),
        max_login_attempts: 5,
        session_timeout: 30,
        require_2fa: true,
        receive_email_alerts: true,
        receive_sms_alerts: true,
        notify_new_merchant: true,
        notify_kyc_required: true,
        notify_transaction_flagged: true,
        notify_high_volume: true,
        notify_system_error: true,
        log_api_requests: true,
        log_admin_actions: true,
        documentation_url: 'https://docs.petrocoin.com/admin-guide',
        support_email: 'support@petrocoin.com',
        support_phone: '+1 (800) 555-0199',
        support_hours: '24/7 Support Desk',
        support_portal: 'https://support.petrocoin.com'
      };
    }
    return res.rows[0].metadata;
  },

  updateSettings: async (settings) => {
    const current = await AdminSettings.getSettings();

    const site_name = settings.site_name ?? current.site_name;
    const site_url = settings.site_url ?? current.site_url;
    const admin_email = settings.admin_email ?? current.admin_email;
    const max_login_attempts = Number.parseInt(settings.max_login_attempts ?? current.max_login_attempts, 10);
    const session_timeout = Number.parseInt(settings.session_timeout ?? current.session_timeout, 10);
    const require_2fa = Boolean(settings.require_2fa ?? current.require_2fa);
    const receive_email_alerts = Boolean(settings.receive_email_alerts ?? current.receive_email_alerts);
    const receive_sms_alerts = Boolean(settings.receive_sms_alerts ?? current.receive_sms_alerts);
    const notify_new_merchant = Boolean(settings.notify_new_merchant ?? current.notify_new_merchant);
    const notify_kyc_required = Boolean(settings.notify_kyc_required ?? current.notify_kyc_required);
    const notify_transaction_flagged = Boolean(settings.notify_transaction_flagged ?? current.notify_transaction_flagged);
    const notify_high_volume = Boolean(settings.notify_high_volume ?? current.notify_high_volume);
    const notify_system_error = Boolean(settings.notify_system_error ?? current.notify_system_error);
    const log_api_requests = Boolean(settings.log_api_requests ?? current.log_api_requests);
    const log_admin_actions = Boolean(settings.log_admin_actions ?? current.log_admin_actions);
    const documentation_url = settings.documentation_url ?? current.documentation_url;
    const support_email = settings.support_email ?? current.support_email;
    const support_phone = settings.support_phone ?? current.support_phone;
    const support_hours = settings.support_hours ?? current.support_hours;
    const support_portal = settings.support_portal ?? current.support_portal;

    const updateQuery = `
      INSERT INTO system_utilities (utility_type, title, metadata)
      VALUES ('setting', 'admin_settings', $1::jsonb)
      ON CONFLICT DO NOTHING
      RETURNING metadata;
    `;
    const settingsObj = {
      site_name,
      site_url,
      admin_email,
      max_login_attempts,
      session_timeout,
      require_2fa,
      receive_email_alerts,
      receive_sms_alerts,
      notify_new_merchant,
      notify_kyc_required,
      notify_transaction_flagged,
      notify_high_volume,
      notify_system_error,
      log_api_requests,
      log_admin_actions,
      documentation_url,
      support_email,
      support_phone,
      support_hours,
      support_portal,
      last_updated: new Date()
    };
    const res = await pool.query(updateQuery, [JSON.stringify(settingsObj)]);
    return res.rows[0]?.metadata || settingsObj;
  },

  getFaqs: async () => {
    // FAQs stored in system_utilities with utility_type = 'faq'
    const res = await pool.query("SELECT id, title AS question, content AS answer FROM system_utilities WHERE utility_type = 'faq' ORDER BY id ASC");
    return res.rows;
  },

  getSupportTickets: async (adminId) => {
    // Support tickets stored in system_utilities with utility_type = 'support_ticket'
    const res = await pool.query(
      `SELECT id, 
          metadata->>'ticket_id' AS ticket_id,
          title AS subject,
          content AS description,
          metadata->>'category' AS category,
          metadata->>'priority' AS priority,
          status,
          created_at AS submitted_at,
          updated_at AS resolved_at
       FROM system_utilities 
       WHERE utility_type = 'support_ticket' AND reference_id = $1 
       ORDER BY id DESC`,
      [adminId]
    );
    return res.rows;
  },

  createSupportTicket: async (adminId, ticketData) => {
    const { subject, description, category = 'general', priority = 'medium' } = ticketData;
    const dateStr = new Date().toISOString().slice(0, 10).replaceAll('-', '');
    const randSuffix = Math.floor(1000 + Math.random() * 9000);
    const ticketId = `TKT-${dateStr}-${randSuffix}`;

    const insertQuery = `
      INSERT INTO system_utilities (utility_type, reference_id, title, content, status, metadata)
      VALUES ('support_ticket', $1, $2, $3, 'active', jsonb_build_object('ticket_id', $4::TEXT, 'category', $5::TEXT, 'priority', $6::TEXT))
      RETURNING id, metadata->>'ticket_id' AS ticket_id, title AS subject, content AS description, status, created_at AS submitted_at;
    `;

    const res = await pool.query(insertQuery, [
      adminId,
      subject,
      description,
      ticketId,
      category,
      priority
    ]);

    return res.rows[0];
  }
};

export const MerchantOutlet = {
  getOutletsByMerchantId: async (merchantId) => {
    const res = await pool.query(getMerchantOutletsQuery, [merchantId]);
    return res.rows;
  },

  createOutlet: async (merchantId, { name, location, allocatedTokens = 0, usedTokens = 0, dailyRevenue = 0, tokensMinted = 0, email = null, password = null, manager = null, contactNumber = null, settlement = 0 }) => {
    const res = await pool.query(insertMerchantOutletQuery, [
      merchantId, // $1
      name,       // $2
      location,   // $3
      allocatedTokens, // $4
      email,      // $5
      password,   // $6
      manager,    // $7
      contactNumber, // $8
      settlement  // $9
    ]);
    return res.rows[0];
  },

  updateOutlet: async (outletId, merchantId, data) => {
    const res = await pool.query(updateMerchantOutletQuery, [
      data.name || null, // $1
      data.location || null, // $2
      data.status || null, // $3
      data.allocatedTokens ?? null, // $4
      data.email || null, // $5
      data.password || null, // $6
      data.manager || null, // $7
      data.contactNumber || null, // $8
      data.settlement ?? null, // $9
      outletId, // $10
      merchantId // $11
    ]);
    return res.rows[0];
  },

  deleteOutlet: async (outletId, merchantId) => {
    const res = await pool.query(deleteMerchantOutletQuery, [outletId, merchantId]);
    return res.rows[0];
  },

  getOutletDashboard: async (outletId, merchantId) => {
    const outletRes = await pool.query(
      `SELECT 
          o.id,
          o.parent_id AS "merchantId",
          o.full_name AS name,
          o.location,
          o.status,
          COALESCE(o.token_balance, 0) AS "allocatedTokens",
          COALESCE((SELECT SUM(amount) FROM transactions WHERE sender_id = o.id AND type = 'MINT' AND status = 'SUCCESS'), 0) AS "usedTokens",
          COALESCE((SELECT SUM(amount) FROM transactions WHERE sender_id = o.id AND type = 'MINT' AND status = 'SUCCESS' AND DATE(created_at) = CURRENT_DATE), 0) AS "dailyRevenue",
          COALESCE((SELECT COUNT(*) FROM transactions WHERE sender_id = o.id AND type = 'MINT' AND status = 'SUCCESS'), 0) AS "tokensMinted",
          o.email,
          o.extra_profile->>'manager' AS manager,
          o.extra_profile->>'contactNumber' AS "contactNumber",
          COALESCE((o.extra_profile->>'settlement')::DECIMAL, 0.00) AS settlement
       FROM users o
       WHERE o.id = $1 AND o.parent_id = $2 AND o.role = 'merchant_outlet'`,
      [outletId, merchantId]
    );
    const outlet = outletRes.rows[0];
    if (!outlet) return null;

    // Tokens Minting Tab Stats (from unified transactions table)
    const mintStatsRes = await pool.query(
      `SELECT 
         COALESCE(SUM(CASE WHEN DATE(created_at) = CURRENT_DATE THEN amount ELSE 0 END), 0)::NUMERIC AS "todayMinted",
         COALESCE(SUM(amount), 0)::NUMERIC AS "totalMinted"
       FROM transactions 
       WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS' AND (audit_metadata->>'is_inventory_request') IS NULL`,
      [outletId]
    );
    const redeemStatsRes = await pool.query(
      `SELECT 
         COALESCE(SUM(CASE WHEN DATE(created_at) = CURRENT_DATE THEN amount ELSE 0 END), 0)::NUMERIC AS "todayRedeemed",
         COALESCE(SUM(amount), 0)::NUMERIC AS "totalRedeemed"
       FROM transactions 
       WHERE receiver_id = $1 AND type IN ('REDEEM', 'DEBIT') AND status = 'SUCCESS'`,
      [outletId]
    );
    const todayMinted = Number(mintStatsRes.rows[0].todayMinted);
    const totalMinted = Number(mintStatsRes.rows[0].totalMinted);
    const todayRedeemed = Number(redeemStatsRes.rows[0].todayRedeemed);

    // Recent Transactions from unified transactions table
    const txRes = await pool.query(
      `WITH outlet_tx AS (
         SELECT 
           'Mint' AS type,
           t.amount AS amount,
           u.full_name AS "customerName",
           'TKN-' || t.id::text AS "transactionId",
           t.created_at AS "timestamp",
           'confirmed' AS status
         FROM transactions t
         JOIN users u ON u.id = t.receiver_id
         WHERE t.sender_id = $1 AND t.type = 'MINT' AND t.status = 'SUCCESS'
           AND (t.audit_metadata->>'is_inventory_request') IS NULL
       )
       SELECT 
         type,
         amount,
         "customerName",
         "transactionId",
         "timestamp",
         status,
         CASE 
           WHEN "timestamp" > NOW() - INTERVAL '1 minute' THEN 'Just now'
           WHEN "timestamp" > NOW() - INTERVAL '1 hour' THEN EXTRACT(MINUTE FROM (NOW() - "timestamp"))::INT || ' minutes ago'
           WHEN "timestamp" > NOW() - INTERVAL '24 hours' THEN EXTRACT(HOUR FROM (NOW() - "timestamp"))::INT || ' hours ago'
           ELSE TO_CHAR("timestamp", 'YYYY-MM-DD')
         END AS "time"
       FROM outlet_tx
       ORDER BY "timestamp" DESC
       LIMIT 10`,
      [outletId]
    );
    const recentTransactions = txRes.rows;

    // Inventory Tab (from unified tokens table)
    const denomRes = await pool.query(
      `SELECT 
         denomination,
         COUNT(*) FILTER (WHERE status = 'active') AS "availableCount",
         COUNT(*) FILTER (WHERE status = 'used') AS "usedCount",
         COUNT(*) AS "totalCount"
       FROM tokens
       WHERE owner_id = $1 AND token_type = 'fuel'
       GROUP BY denomination
       ORDER BY denomination DESC`,
      [outletId]
    );

    const standardDenoms = [100, 50, 20, 10, 5];
    const denominations = standardDenoms.map(d => {
      const row = denomRes.rows.find(r => Number(r.denomination) === d);

      let totalTokens = 0;
      let usedTokens = 0;
      let availableTokens = 0;

      if (row) {
        totalTokens = Number(row.totalCount);
        usedTokens = Number(row.usedCount);
        availableTokens = Number(row.availableCount);
      } else {
        const balance = Number(outlet.allocatedTokens) - Number(outlet.usedTokens);
        const used = Number(outlet.usedTokens);

        if (d === 100) {
          availableTokens = Math.floor((balance * 0.4) / d);
          usedTokens = Math.floor((used * 0.4) / d);
        } else if (d === 50) {
          availableTokens = Math.floor((balance * 0.3) / d);
          usedTokens = Math.floor((used * 0.3) / d);
        } else if (d === 20) {
          availableTokens = Math.floor((balance * 0.2) / d);
          usedTokens = Math.floor((used * 0.2) / d);
        } else {
          availableTokens = Math.floor((balance * 0.1) / d);
          usedTokens = Math.floor((used * 0.1) / d);
        }
        totalTokens = availableTokens + usedTokens;
      }

      return {
        denomination: d,
        availableTokens,
        usedTokens,
        totalTokens
      };
    });

    const totalAvailableValue = Number(outlet.allocatedTokens) - Number(outlet.usedTokens);
    const inventory = totalAvailableValue > 0 ? {
      totalAvailableValue,
      denominations
    } : undefined;

    return {
      metrics: {
        dfsTokens: Number(outlet.allocatedTokens),
        todaysRevenue: Number(outlet.dailyRevenue),
        availableBalance: Number(outlet.allocatedTokens) - Number(outlet.usedTokens),
        tokenStatus: outlet.status === 'active' ? 'Active' : 'Inactive'
      },
      tokensMinting: {
        todayMinted,
        totalMinted,
        todayRedeemed
      },
      recentTransactions,
      inventory
    };
  },

  requestOutletInventory: async (outletId, merchantId, amount) => {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Verify outlet belongs to merchant
      const outletCheck = await client.query(
        "SELECT id FROM users WHERE id = $1 AND parent_id = $2 AND role = 'merchant_outlet'",
        [outletId, merchantId]
      );
      if (outletCheck.rows.length === 0) {
        throw new Error("Outlet not found or not owned by merchant");
      }

      await client.query(
        `INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
         VALUES ($1, $2, 'MINT', $3, 'SUCCESS', $4)`,
        [merchantId, outletId, amount, { action: 'allocated_inventory_to_outlet' }]
      );

      await client.query("COMMIT");

      const updatedOutlet = outletRes.rows[0];
      return {
        id: updatedOutlet.id,
        name: updatedOutlet.name,
        allocatedTokens: Number(updatedOutlet.allocated_tokens),
        usedTokens: Number(updatedOutlet.used_tokens),
        availableBalance: Number(updatedOutlet.allocated_tokens) - Number(updatedOutlet.used_tokens)
      };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
};

export const FuelAdminDashboard = {
  getDashboardData: async () => {
    const [topStatsResult, revenuePerfResult, tokenShareResult, analyticsResult] = await Promise.all([
      pool.query(getFuelAdminTopStatsQuery),
      pool.query(getRevenuePerformanceQuery),
      pool.query(getTokenRedemptionShareQuery),
      pool.query(getFuelStationAnalyticsQuery)
    ]);

    const topStats = topStatsResult.rows[0];

    return {
      totalRevenue: Number.parseFloat(topStats.totalRevenue) || 0,
      activeStations: Number.parseInt(topStats.activeStations, 10) || 0,
      totalStations: Number.parseInt(topStats.totalStations, 10) || 0,
      stationsMaintenance: Number.parseInt(topStats.stationsMaintenance, 10) || 0,
      tokensBurnedToday: Number.parseInt(topStats.tokensBurnedToday, 10) || 0,
      systemOperatorsTotal: Number.parseInt(topStats.systemOperatorsTotal, 10) || 0,
      systemOperatorsActive: Number.parseInt(topStats.systemOperatorsActive, 10) || 0,
      // UI Specific Top Cards Data
      totalAdmin: Number.parseInt(topStats.systemOperatorsTotal, 10) || 0,
      totalOutlets: Number.parseInt(topStats.totalStations, 10) || 0,
      todaysTransactions: Number.parseInt(topStats.tokensBurnedToday, 10) || 0,
      revenuePerformance: revenuePerfResult.rows.map(row => ({
        stationName: row.stationName,
        revenue: Number.parseFloat(row.revenue) || 0
      })),
      tokenRedemptionShare: tokenShareResult.rows.map(row => ({
        stationName: row.stationName,
        tokens: Number.parseInt(row.tokens, 10) || 0
      })),
      stationAnalytics: analyticsResult.rows.map(row => ({
        stationName: row.stationName,
        location: row.location || '-',
        todaysTokens: Number.parseInt(row.todaysTokens, 10) || 0,
        revenue: Number.parseFloat(row.revenue) || 0,
        status: row.status
      }))
    };
  }
};
