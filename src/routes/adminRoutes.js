import express from "express";
import { verifyToken, authorizeRoles, requireWebAccess } from "../middleware/authMiddleware.js";
import * as profileController from "../controllers/profileController.js";
import {
  // ── New admin customer management handlers ──
  getDashboard,
  getDashboardSummary,
  getFuelAdminDashboard,
  getCustomers,
  getCustomerDetail,
  generateCustomerId,
  updateCustomerStatus,
  // ── New Merchant management handlers ──
  getMerchantManagement,
  getMerchantDetail,
  updateMerchantStatus,
  activateMerchant,
  // ── Merchant Admin Dashboard ──
  getMerchantAdminDashboard,
  getMerchantDetails,
  addMerchantOutlet,
  reviewMinting,
  // ── Merchant & legacy handlers ──
  getMerchantDashboard,
  updateMerchantPreMint,
  updateVerification,
  updateAccountStatus,
  getPendingInventoryRequests,
  getAllInventoryRequests,
  approveInventoryRequest,
  // ── Token Management V2 dashboard handlers ──
  getTokensDashboard,
  getTokenDetails,
  transferToken,
  markTokenLostStolen,
  burnToken,
  updateTokenRequestStatus,
  getTokenRequests,
  // ── Transactions & Compliance handlers ──
  getTransactionsDashboard,
  getTransactionDetails,
  submitTransactionReport,
  // ── KYC Management handlers ──
  getAdminKycList,
  reviewMerchantKyc,
  reviewCustomerKyc,
  getTransporterDashboard,
  getPendingDynamicMintRequests,
  reviewDynamicMintRequest,
  getComplianceDashboard,
  submitComplianceRequest,
  reviewComplianceRequest,
  downloadComplianceDocument,
  getComplianceDetails,
  deleteComplianceRequest,
  getReportsAnalytics,
  getSystemSettings,
  updateSystemSettings,
  getSettingsFaqs,
  changeAdminPassword,
  getSettingsDocumentation,
  getSettingsSupport,
  submitSupportTicket,
  getAdminStationsList,
  getAdminManagedOutlets,
  getAdminStationDetails,
  createAdminStation,
  getStationAnalytics,
  exportStationReport,
  reviewAdminStation,
  getAdminInventory,
  getFuelSettlements,
  createFuelSettlement,
  getAdminTransactions,
  getWebAccessRequests,
  updateWebAccessRequestStatus,
  getOutletRequests,
  reviewOutletRequest,
  createSuperAdminOutlet,
  commonSearch,
  commonFilter,
  getLiveNotifications,
  markNotificationAsRead,
  deleteNotification,
  getFuelRestockRequests,
  approveFuelRestockRequest,
  deleteCommonUser,
  deleteTransporterTransaction,
  createMerchantAdmin
} from "../controllers/adminController.js";
import {
  getFuelStationDashboard,
  addFuelStation,
  updateFuelStation,
  deleteFuelStation,
} from "../controllers/fuelController.js";

const router = express.Router();

// ── Public Fuel Station Routes (no token required) ──
router.get("/fuel-stations", getFuelStationDashboard); // GET stats + full station list
router.get("/compliance/:requestId/download", downloadComplianceDocument);          // GET download/view documents (Public for browser download)

// All routes below require authentication
router.use(verifyToken);

// ── Fuel Admin & Admin Shared Routes ─────────────────────────────────────────
router.get("/fuel-dashboard", authorizeRoles("admin", "fuel"), requireWebAccess, getFuelAdminDashboard);
router.get("/profile", authorizeRoles("admin", "fuel"), requireWebAccess, profileController.getProfile);
router.patch("/profile", authorizeRoles("admin", "fuel"), requireWebAccess, profileController.updateProfile);

// ── Fuel Admin Stations Module (Shared) ──
router.get("/stations", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, getAdminStationsList);
router.post("/stations", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, createAdminStation);
router.get("/managed-outlets", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, getAdminManagedOutlets);
router.get("/managed-outlets/:stationId", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, getAdminStationDetails);
router.post("/managed-outlets", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, createAdminStation);
router.get("/stations/:stationId/analytics", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, getStationAnalytics);
router.get("/stations/:stationId/export", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, exportStationReport);
router.get("/inventory", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, getAdminInventory);
router.get("/settlements", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, getFuelSettlements);
router.post("/settlements", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, createFuelSettlement);
router.get("/transactions", authorizeRoles("admin", "fuel", "merchant"), requireWebAccess, getAdminTransactions);

// ── Shared Notifications Routes ────────────────────────────────────────────────
router.get("/notifications/live", authorizeRoles("admin", "merchant"), getLiveNotifications);

// ── Admin Only Routes ───────────────────────────────────────────────────────
router.use(authorizeRoles("admin"));

// ── Admin Dashboard ─────────────────────────────────────────────────────────
router.get("/dashboard", getDashboard); // GET dashboard stats
router.get("/dashboard-summary", getDashboardSummary); // GET global dashboard summary (V2)
router.get("/transporter/dashboard", getTransporterDashboard); // GET Admin transporter dashboard (New)

// ── Common Search & Filter APIs ──────────────────────────────────────────────
router.get("/search", commonSearch);   // GET /api/admin/search?q=keyword&resource=transactions|customers|merchants|transporters|stations
router.get("/filter", commonFilter);   // GET /api/admin/filter?resource=...&status=...&type=...&dateFrom=...&dateTo=...&page=...&limit=...
router.get("/reports", getReportsAnalytics); // GET Super Admin reports and analytics (New)
router.get("/settings", getSystemSettings); // GET fetch system settings
router.put("/settings", updateSystemSettings); // PUT update system settings
router.get("/settings/faqs", getSettingsFaqs); // GET fetch support FAQs
router.post("/settings/change-password", changeAdminPassword); // POST update admin password
router.get("/settings/documentation", getSettingsDocumentation); // GET fetch documentation links & guides
router.get("/settings/support", getSettingsSupport); // GET fetch support contact info & tickets
router.post("/settings/support", submitSupportTicket); // POST submit support ticket / query
router.put("/notifications/:id/read", markNotificationAsRead);
router.delete("/notifications/:id", deleteNotification);

// ── Customer Management ─────────────────────────────────────────────────────
router.get("/customers", getCustomers); // GET customer list (serial)
router.get("/customer/:customerId", getCustomerDetail); // GET single customer detail
// ── Transporter Management ──────────────────────────────────────────────────
router.delete("/transporters/:txnId", deleteTransporterTransaction); // DELETE transporter transaction (New)
router.post("/generateCustomerId", generateCustomerId); // POST assign CUS-prefixed ID
router.put("/customerStatus/:customerId", updateCustomerStatus); // PUT status + auto verification

// ── Legacy customer routes (internal ID based, kept for backward compat) ────
router.patch("/customers/:id/verify", updateVerification);
router.get("/customers/:id/verify", updateVerification);
router.patch("/customers/:id/status", updateAccountStatus);
router.get("/customers/:id/status", updateAccountStatus);

// ── Merchant Management ─────────────────────────────────────────────────────
router.get("/merchantManagement", getMerchantManagement); // Unified Dashboard & List
router.get("/merchant/:merchantId", getMerchantDetail); // Single Merchant Detail
router.put("/updateMerchantStatus/:merchantId", updateMerchantStatus); // Approve/Reject/Activate Merchant
router.put("/merchant/:merchantId/activate", activateMerchant);        // Shortcut: directly activate merchant

// ── Merchant Admin Dashboard (Super Admin) ──────────────────────────────────
router.get("/merchant-admin-dashboard", getMerchantAdminDashboard);
router.post("/merchant-admin", createMerchantAdmin); // Add new merchant admin
router.get("/merchant-admin-dashboard/merchant/:id/details", getMerchantDetails);
router.post("/merchant-admin-dashboard/merchant/:id/outlet", addMerchantOutlet);
router.put("/merchant-admin-dashboard/minting/:mintId/review", reviewMinting);

// ── Legacy Merchant Management ─────────────────────────────────────────────
router.get("/merchants", getMerchantDashboard); // GET stats + merchant list
router.patch("/merchants/:id/pre-mint", updateMerchantPreMint); // PATCH pre-mint status
router.get("/merchants/:id/pre-mint", updateMerchantPreMint); // GET support for pre-mint

// ── Fuel Station Management (protected) ────────────────────────────────────
router.post("/fuel-stations", addFuelStation); // POST create station
router.patch("/fuel-stations/:id", updateFuelStation); // PATCH update station
router.delete("/fuel-stations/:id", deleteFuelStation); // DELETE remove station

// ── User Management (Common) ────────────────────────────────────────────────
router.delete("/users/:id", deleteCommonUser); // DELETE common user API

// ── Fuel Admin Stations Module (New) ───────────────────────────────────────
router.post("/create-outlet", createSuperAdminOutlet); // POST create new outlet by Super Admin
router.patch("/stations/:stationId/review", reviewAdminStation);
router.get("/fuel-restocks", getFuelRestockRequests);
router.put("/fuel-restocks/approve", approveFuelRestockRequest);

// ── Merchant Inventory Requests ─────────────────────────────────────────────
router.get("/inventory-requests", getAllInventoryRequests);                  // GET all requests
router.get("/pending-inventory-requests", getPendingInventoryRequests);      // GET pending requests
router.put("/pending-inventory-requests/:requestId", approveInventoryRequest); // PUT approve/reject by requestId in param
router.put("/approve-inventory", approveInventoryRequest);                   // PUT approve/reject (requestId in body)

// ── Token Requests (New) ────────────────────────────────────────────────────────
router.get("/tokens/requests", getTokenRequests);                              // GET all token requests
router.put("/tokens/requests/:tokenId/status", updateTokenRequestStatus);      // PUT approve/reject token request

// ── Token Management ────────────────────────────────────────────────────────────
router.get("/tokens/dashboard", getTokensDashboard);                           // GET stats + filtered list
router.post("/tokens/transfer", transferToken);                                // POST transfer token ownership
router.get("/tokens/:tokenId", getTokenDetails);                               // GET single token details
router.put("/tokens/:tokenId/status", markTokenLostStolen);                    // PUT lock status (Lost/Stolen)
router.put("/tokens/:tokenId/burn", burnToken);                                // PUT permanently burn tokens

// ── Transactions & Compliance Management (New) ────────────────────────────────────
router.get("/transactions", getTransactionsDashboard);                         // GET stats + global filtered transactions list
router.get("/transactions/:txnId", getTransactionDetails);                     // GET detailed transaction metadata & audit trail
router.post("/transactions/:txnId/report", submitTransactionReport);           // POST flag transaction, submit compliance logs & freeze account
router.put("/transactions/:txnId/report", submitTransactionReport);            // PUT support (both POST and PUT are accepted)

// ── KYC Management ───────────────────────────────────────────────────────────────────
router.get("/kyc", getAdminKycList);                                           // GET all KYC submissions (?status=pending|approved|rejected)
router.put("/kyc/:merchantId/review", reviewMerchantKyc);                     // PUT approve or reject a Merchant KYC
router.put("/customers/:customerId/review-kyc", reviewCustomerKyc);           // PUT approve or reject a Customer KYC
// ── Compliance Management V2 ────────────────────────────────────────────────────────
router.get("/compliance", getComplianceDashboard);                                 // GET unified compliance dashboard stats & list
router.get("/compliance/:requestId", getComplianceDetails);                        // GET details of a specific compliance request
router.post("/compliance", submitComplianceRequest);                               // POST submit customer/merchant KYC request
router.put("/compliance/:requestId/review", reviewComplianceRequest);              // PUT review (approve/reject) customer/merchant KYC
router.delete("/compliance/:requestId", deleteComplianceRequest);                    // DELETE compliance request



// ── Web Access Requests ───────────────────────────────────────────────────────────────────
router.get("/web-access-requests", getWebAccessRequests);
router.put("/web-access-requests/:merchantId", updateWebAccessRequestStatus);

// ── Dynamic Token Mint Requests ─────────────────────────────────────────────────────────────
router.get("/pending-dynamic-mint-requests", getPendingDynamicMintRequests);
router.put("/pending-dynamic-mint-requests/:requestId", reviewDynamicMintRequest);

// ── Outlet Requests ────────────────────────────────────────────────────────────────────────
router.get("/outlets/requests", getOutletRequests);
router.put("/outlets/:outletId/review", reviewOutletRequest);

export default router;
