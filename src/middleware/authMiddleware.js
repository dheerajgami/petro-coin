import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { pool } from "../config/db.js";

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || "your_super_secret_key";

export const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader?.startsWith("Bearer ")) {
        return res.status(401).json({ success: false, message: "Access denied. No token provided." });
    }

    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded;
        next();
    } catch (error) {
        if (error.name === "TokenExpiredError") {
            return res.status(401).json({ success: false, message: "Token has expired. Please log in again." });
        }

        return res.status(401).json({ success: false, message: "Invalid token." });
    }
};

export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ success: false, message: "You do not have permission to perform this action" });
        }
        next();
    };
};

export const requireWebAccess = async (req, res, next) => {
    try {
        if (req.user.role === 'fuel') {
            const result = await pool.query("SELECT web_access_status FROM users WHERE id = $1", [req.user.id]);
            if (result.rows.length === 0 || result.rows[0].web_access_status !== 'approved') {
                return res.status(403).json({ success: false, message: "Access denied. You do not have web access permissions." });
            }
        }
        next();
    } catch (error) {
        console.error("requireWebAccess Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error during access verification." });
    }
};
