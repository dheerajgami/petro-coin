import express from "express";
import { AdminSettings, Customer } from "../model/userModel.js";
import { pool } from "../config/db.js";
import { verifyToken } from "../middleware/authMiddleware.js";

const router = express.Router();

// POST /api/user/tokens/request - Request new tokens (creates pending tokens)
router.post("/tokens/request", verifyToken, async (req, res) => {
    try {
        const { denomination, quantity, tokenType } = req.body;
        const userId = req.user.id;

        if (!denomination || !quantity) {
            return res.status(400).json({ success: false, message: "Denomination and quantity are required" });
        }

        const type = tokenType || 'pre_minted';

        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            
            const insertedTokens = [];
            for (let i = 0; i < quantity; i++) {
                // Generate a temporary pending token UID
                const tokenUid = 'REQ-' + Math.random().toString(36).substring(2, 10).toUpperCase();
                const result = await client.query(`
                    INSERT INTO tokens (token_uid, denomination, owner_id, token_type, status)
                    VALUES ($1, $2, $3, $4, 'pending')
                    RETURNING id, token_uid
                `, [tokenUid, denomination, userId, type]);
                insertedTokens.push(result.rows[0]);
            }

            const userRes = await client.query("SELECT full_name, role FROM users WHERE id = $1", [userId]);
            const userName = userRes.rows[0]?.full_name || 'User';
            const userRole = userRes.rows[0]?.role || 'unknown';

            await client.query(`
                INSERT INTO admin_notifications (type, message, data, sender_id, is_read)
                VALUES ($1, $2, $3, $4, false)
            `, [
                'TOKEN_REQUEST',
                `${userName} (${userRole}) has requested ${quantity} tokens of denomination $${denomination}.`,
                JSON.stringify({ quantity, denomination, tokenType: type, requesterId: userId }),
                userId
            ]);

            await client.query("COMMIT");

            return res.status(200).json({
                success: true,
                message: "Token request submitted successfully",
                data: insertedTokens
            });
        } catch (err) {
            await client.query("ROLLBACK");
            throw err;
        } finally {
            client.release();
        }
    } catch (error) {
        console.error("Token Request Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

// GET /api/user/faqs - fetch all FAQs
router.get("/faqs", async (req, res) => {
    try {
        const faqs = await AdminSettings.getFaqs();
        return res.status(200).json({
            success: true,
            message: "FAQs fetched successfully",
            data: faqs
        });
    } catch (error) {
        console.error("Get FAQs Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

// POST /api/user/faqs - create or update a FAQ
router.post("/faqs", async (req, res) => {
    try {
        const { id, question, answer } = req.body;
        if (!question || !answer) {
            return res.status(400).json({ success: false, message: "Question and answer are required" });
        }
        
        const updatedFaq = await Customer.upsertFAQ(id, question, answer);
        
        return res.status(200).json({
            success: true,
            message: id ? "FAQ updated successfully" : "FAQ added successfully",
            data: updatedFaq
        });
    } catch (error) {
        console.error("Upsert FAQ Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

// PUT /api/user/faqs/:id - update an existing FAQ
router.put("/faqs/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { question, answer } = req.body;
        
        if (!question || !answer) {
            return res.status(400).json({ success: false, message: "Question and answer are required" });
        }
        
        const updatedFaq = await Customer.upsertFAQ(id, question, answer);
        
        if (!updatedFaq) {
            return res.status(404).json({ success: false, message: "FAQ not found" });
        }
        
        return res.status(200).json({
            success: true,
            message: "FAQ updated successfully",
            data: updatedFaq
        });
    } catch (error) {
        console.error("Update FAQ Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

// DELETE /api/user/faqs/:id - delete an FAQ
router.delete("/faqs/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const deleted = await Customer.deleteFAQ(id);
        if (!deleted) {
            return res.status(404).json({ success: false, message: "FAQ not found" });
        }
        return res.status(200).json({
            success: true,
            message: "FAQ deleted successfully"
        });
    } catch (error) {
        console.error("Delete FAQ Error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
});

export default router;
