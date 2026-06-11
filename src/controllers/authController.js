import {
    registerData,
    loginData,
    verifyOTPData,
    resendOTPData
} from "../services/authService.js";

// ── Controller ───────────────────────────────────────────────────────────────

export const register = async (req, res) => {
    try {
        const { role, email, password, attendant_id } = req.body;
        const result = await registerData(role, email, password, attendant_id, req.body);
        
        if (result.isOtpFlow) {
            return res.status(200).json({
                message: result.message,
                isEmailVerified: result.isEmailVerified
            });
        }
        
        return res.status(201).json({
            message: result.message,
            user: result.user,
            token: result.token,
        });
    } catch (error) {
        console.error("Registration Error:", error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
};

// ── Login Controller ─────────────────────────────────────────────────────────

export const login = async (req, res) => {
    try {
        // Auto-detect web source if not explicitly provided by the frontend
        if (!req.body.source) {
            const origin = req.headers.origin || req.headers.referer || '';
            if (origin.startsWith('http')) {
                req.body.source = 'web';
            }
        }

        const result = await loginData(req.body);

        if (result.isEarlyResponse) {
            return res.status(result.status).json(result.body);
        }

        return res.status(200).json({
            success: true,
            message: result.message,
            data: result.data,
            token: result.token,
        });
    } catch (error) {
        console.error("Login Error:", error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        return res.status(500).json({ message: "Internal server error" });
    }
};


export const verifyOTP = async (req, res) => {
    try {
        const { otp } = req.body;
        const result = await verifyOTPData(otp);

        return res.status(result.status).json(result.body);
    } catch (error) {
        console.error("OTP Verification Error:", error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
};


export const resendOTP = async (req, res) => {
    try {
        const { email } = req.body;
        const result = await resendOTPData(email);

        return res.status(200).json(result);
    } catch (error) {
        console.error("Resend OTP Error:", error);
        if (error.status) {
            return res.status(error.status).json({ message: error.message });
        }
        res.status(500).json({ message: "Internal server error" });
    }
};

export const logout = async (req, res) => {
    try {
        // Since JWT is stateless, we just return a success message.
        // The frontend should remove the token from storage.
        res.status(200).json({ success: true, message: "Logout successful. Please remove the token from client storage." });
    } catch (error) {
        console.error("Logout Error:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
