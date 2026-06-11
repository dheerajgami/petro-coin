import express from "express";
import multer from "multer";
import path from "node:path";
import { verifyToken as verifyTokenAuth } from "../middleware/authMiddleware.js";
import { 
    getProfile, 
    updateProfile, 
    changePassword 
} from "../controllers/profileController.js";
import { getDashboard, getCustomerNotifications, getCustomerTransactions, getCustomerLocateStations, getCustomerTransportTransactions, getCustomerP2PTransactions, submitCustomerKYC, getCustomerKYCStatus } from "../controllers/customerController.js";
import {
    searchCustomer,
    verifyToken,
    createTransferRequest,
    getPendingTransferRequests,
    respondToTransfer,
    getRecentTransfers,
    payMerchant,
} from "../controllers/transferController.js";

const router = express.Router();

// Multer config — store to uploads/profiles/
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/profiles/"),
    filename: (req, file, cb) => {
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
        cb(null, `customer-${unique}${path.extname(file.originalname)}`);
    },
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp/;
        if (allowed.test(path.extname(file.originalname).toLowerCase())) {
            cb(null, true);
        } else {
            cb(new Error("Only image files (jpg, png, webp) are allowed"));
        }
    },
});

// Multer config for KYC documents
const kycStorage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, "uploads/kyc/"),
    filename: (req, file, cb) => {
        const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
        cb(null, `kyc-${file.fieldname}-${unique}${path.extname(file.originalname)}`);
    },
});

const kycUpload = multer({
    storage: kycStorage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per file
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp|pdf/;
        if (allowed.test(path.extname(file.originalname).toLowerCase())) {
            cb(null, true);
        } else {
            cb(new Error("Only image files (jpg, png, webp) or PDF are allowed"));
        }
    },
});

// All routes require JWT auth
router.use(verifyTokenAuth);

// Dashboard
router.get("/dashboard", getDashboard);

// ── Unified Profile routes ──────────────────────────────────────────────────
router.get("/profile",                    getProfile);             // GET  profile
router.put("/profile",                    updateProfile);          // PUT  update profile
router.put("/profile/change-password",    changePassword);         // PUT  change password

// ── P2P Token Transfer routes ───────────────────────────────────────────────
router.post("/search-customer",           searchCustomer);          // STEP 1 – find receiver
router.post("/verify-token",              verifyToken);             // STEP 2 – tap & verify token
router.post("/create-transfer-request",   createTransferRequest);   // STEP 3 – create PENDING request
router.get("/pending-transfer-requests",  getPendingTransferRequests); // STEP 4 – receiver sees requests
router.post("/transfer-response",         respondToTransfer);       // STEP 5 – accept / reject
router.get("/recent-transfers",           getRecentTransfers);      // EXTRA  – history

// ── Direct Merchant Payment ──────────────────────────────────────────────────
router.post("/pay-merchant",              payMerchant);             // Direct payment using MER ID

// ── Notifications, All Transactions & Locate ──────────────────────────────────
router.get("/notifications",              getCustomerNotifications);
router.get("/transactions",               getCustomerTransactions);
router.get("/p2p-transactions",           getCustomerP2PTransactions);  // P2P only — customer to customer
router.get("/locate",                     getCustomerLocateStations);
router.get("/transport-transactions",     getCustomerTransportTransactions);

// ── KYC ─────────────────────────────────────────────────────────────────────
router.get("/kyc-status", getCustomerKYCStatus); // GET  — check KYC status & uploaded docs
router.post("/kyc",                              // POST — submit / re-submit KYC
    kycUpload.fields([
        { name: "document_front", maxCount: 1 }, // National ID front  OR  Passport page
        { name: "document_back",  maxCount: 1 }, // National ID back   (optional for passport)
        { name: "selfie_photo",   maxCount: 1 }, // Selfie photo
    ]),
    submitCustomerKYC
);

export default router;
