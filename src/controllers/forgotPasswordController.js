import { forgotPassword as forgotPasswordService, resetPassword as resetPasswordService } from "../services/forgotPasswordService.js";

// Step 1: Customer enters email → OTP is sent
export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({ error: "Email is required" });
        }

        const result = await forgotPasswordService(email);
        res.status(200).json(result);
    } catch (error) {
        console.error("Forgot Password Error:", error);
        if (error.message === "No account found with this email") {
            return res.status(404).json({ error: error.message });
        }
        res.status(500).json({ error: error.message || "Internal server error" });
    }
};

// Step 3: Reset password — send reset_token (from verify-otp), new_password, confirm_password
export const resetPassword = async (req, res) => {
    try {
        const { new_password, confirm_password } = req.body;

        // Accept reset_token from body OR Authorization header
        const reset_token =
            req.body.reset_token ||
            (req.headers.authorization?.startsWith("Bearer ")
                ? req.headers.authorization.split(" ")[1]
                : null);

        if (!reset_token) {
            return res.status(400).json({ error: "reset_token is required (in body or Authorization header)" });
        }

        if (!new_password) {
            return res.status(400).json({ error: "new_password is required" });
        }

        if (!confirm_password) {
            return res.status(400).json({ error: "confirm_password is required" });
        }

        if (new_password !== confirm_password) {
            return res.status(400).json({ error: "Passwords do not match" });
        }

        if (new_password.length < 6) {
            return res.status(400).json({ error: "Password must be at least 6 characters" });
        }

        const result = await resetPasswordService(reset_token, new_password);
        res.status(200).json(result);
    } catch (error) {
        console.error("Reset Password Error:", error);
        if (error.message.includes("Invalid or expired reset token")) {
            return res.status(403).json({ error: error.message });
        }
        res.status(500).json({ error: error.message || "Internal server error" });
    }
};
