import express from "express";
import { AdminSettings, Customer } from "../model/userModel.js";

const router = express.Router();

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
