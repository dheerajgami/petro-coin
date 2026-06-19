import express from "express";
import { upload } from "../middleware/uploadMiddleware.js";
import {
  getMerchantDashboard,
  mintToken,
  verifyToken,

  getVerifyRequests,
  getInventory,
  getProfile,
  updateProfile,
  updateProfilePhoto,
  deleteProfilePhoto,
  getNotificationPreferences,
  updateNotificationPreferences,
  updateKYC,
  submitKyc,
  uploadKycDocuments,
  getKycStatus,
  changePassword,
  getNotifications,
  getLiveNotifications,
  getUnreadNotificationCount,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  getTransactions,
  exportTransactions,
  getDailySettlement,
  getSettlementHistory,
  getSettlementDashboard,
  downloadSettlement,
  getBankDetails,
  updateBankDetails,
  requestInventory,
  getInventoryRequests,
  getInventoryRequestDetail,
  getAvailableTokens,
  getAvailableDenominations,
  generateTokenId,
  getOutlets,
  createOutlet,
  updateOutlet,
  deleteOutlet,
  getOutletDashboard,
  addOutletInventory,
  requestWebAccess,
  getWebAccessStatus,
  createSupportTicket,
  getSupportTickets
} from "../controllers/merchantController.js";
import {
  verifyToken as authenticate,
  authorizeRoles,
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All merchant routes require authentication and 'merchant' or 'admin' role
router.use(authenticate);
router.use(authorizeRoles("merchant"));

// Dashboard
router.get("/dashboard", getMerchantDashboard);

// Notifications
router.get("/notifications", getNotifications);                          // Combined: static + live (?type=all|live|static&limit&offset)
router.get("/notifications/live", getLiveNotifications);                 // Live transactions only
router.get("/notifications/unread-count", getUnreadNotificationCount);   // Unread badge count
router.put("/notifications/read-all", markAllNotificationsAsRead);       // Mark all as read
router.put("/notifications/:id/read", markNotificationAsRead);           // Mark single as read

// Profile
router.get("/profile", getProfile);
router.put("/updateProfile", updateProfile);

// Notification Settings
router.get("/notification-preferences", getNotificationPreferences);
router.put("/notification-preferences", updateNotificationPreferences);
router.put(
  "/updateProfilePhoto",
  upload.single("profilePhoto"),
  updateProfilePhoto,
);
router.delete("/deleteProfilePhoto", deleteProfilePhoto);
router.post(
  "/updateKYC",
  upload.single("kycDocument"),
  updateKYC
);
router.put("/changePassword", changePassword);

// KYC — Full Submission
router.post(
  "/kyc/submit",
  upload.fields([
    { name: "nationalIdDocument", maxCount: 1 },
    { name: "selfiePhoto", maxCount: 1 },
    { name: "bankPassbook", maxCount: 1 },
  ]),
  submitKyc
);
// KYC — Upload/Update Documents Only (works even after approval)
router.post(
  "/kyc/upload-documents",
  upload.fields([
    { name: "nationalIdDocument", maxCount: 1 },
    { name: "selfiePhoto", maxCount: 1 },
    { name: "bankPassbook", maxCount: 1 },
  ]),
  uploadKycDocuments
);
router.get("/kyc/status", getKycStatus);

// Transactions
router.get("/transactions/export", exportTransactions);
router.get("/transactions", getTransactions);

// Settlement
router.get("/dailySettlement", getDailySettlement);
router.get("/settlementHistory", getSettlementHistory);
router.get("/settlementDashboard", getSettlementDashboard);
router.get("/downloadSettlement/:id", downloadSettlement);

// Bank Details
router.get("/bankDetails", getBankDetails);
router.put("/updateBankDetails", updateBankDetails);

// Minting
router.post("/mintToken", mintToken);
router.get("/generate-token-id", generateTokenId);

// Verification & Request Details (Merged unified endpoints)
router.post("/verifyToken", verifyToken);
router.get("/verifyToken", verifyToken);
router.get("/verifyToken/:tokenId", verifyToken);
router.get("/request/:tokenId", verifyToken);
router.get("/verify-requests", getVerifyRequests);

// Inventory
router.get("/inventory", getInventory);
router.get("/available-tokens", getAvailableTokens);

// Inventory Requests (To Admin)
router.post("/inventory-request", requestInventory);
router.get("/inventory/denominations", getAvailableDenominations);
router.get("/inventory-requests", getInventoryRequests);
router.get("/inventory-requests/:requestId", getInventoryRequestDetail);

// Outlets List & CRUD
router.get("/outlets", getOutlets);
router.post("/outlets", createOutlet);
router.put("/outlets/:id", updateOutlet);
router.delete("/outlets/:id", deleteOutlet);
router.get("/outlets/:id/dashboard", getOutletDashboard);
router.post("/outlets/:id/inventory", addOutletInventory);

// Web Access Request
router.post("/request-web-access", requestWebAccess);
router.get("/web-access-status", getWebAccessStatus);
// Support Tickets
router.post("/support-tickets", createSupportTicket);
router.get("/support-tickets", getSupportTickets);

export default router;
