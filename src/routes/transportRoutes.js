import express from "express";
import { getDashboard, getRoutes, validateToken, processPayment } from "../controllers/transportController.js";
import { verifyToken as authenticate, authorizeRoles } from "../middleware/authMiddleware.js";

const router = express.Router();

// All transport routes require authentication and 'transport' role
router.use(authenticate);
router.use(authorizeRoles("transport"));

// Dashboard API
router.get("/dashboard", getDashboard);

// Route APIs
router.get("/routes", getRoutes);

// Token Scan APIs
router.post("/validate-token", validateToken);
router.post("/process-payment", processPayment);

export default router;
