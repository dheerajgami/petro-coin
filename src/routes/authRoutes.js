import express from "express";
import { register, login, verifyOTP, resendOTP, logout } from "../controllers/authController.js";
import { forgotPassword, resetPassword } from "../controllers/forgotPasswordController.js";
import { getProfile, updateProfile, changePassword, updateProfilePhoto, deleteProfilePhoto, getNotificationSettings, updateNotificationSettings } from "../controllers/profileController.js";
import { registerValidator, loginValidator, validateRequest } from "../validators/authValidator.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.post("/register", registerValidator, validateRequest, register);
router.post("/login", loginValidator, validateRequest, login);
router.post("/logout", verifyToken, logout);

// ── Profile Routes (all roles) ────────────────────────────────────────────────
router.get("/profile",           verifyToken, getProfile);
router.patch("/profile",         verifyToken, updateProfile);
router.patch("/change-password", verifyToken, changePassword);
router.put("/profile/photo",     verifyToken, upload.single("profilePhoto"), updateProfilePhoto);
router.delete("/profile/photo",  verifyToken, deleteProfilePhoto);

// ── Notification Preferences ──────────────────────────────────────────────────
router.get("/notifications/preferences", verifyToken, getNotificationSettings);
router.put("/notifications/preferences", verifyToken, updateNotificationSettings);

// ── Registration OTP Flow ─────────────────────────────────────────────────────
// Step 1: POST /register            → creates account, sends OTP email
// Step 2: POST /verify-otp { otp }  → verifies OTP, account activated
// Step 2b: POST /resend-otp { email }→ resends fresh OTP if old one expired
router.post("/verify-otp",  verifyOTP);
router.post("/resend-otp",  resendOTP);

// ── Forgot Password Flow ──────────────────────────────────────────────────────
router.post("/forgot-password", forgotPassword);
router.post("/reset-password",  resetPassword);

export default router;


