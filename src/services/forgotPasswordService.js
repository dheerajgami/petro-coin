import User from "../model/userModel.js";
import { hashPassword, verifyResetToken } from "../utils/authUtils.js";
import { sendOtpEmail } from "../utils/sendMail.js";
import otpGenerator from "otp-generator";

export const forgotPassword = async (email) => {
    const user = await User.findByEmail(email);
    if (!user) {
        throw new Error("No account found with this email");
    }

    // Generate 6-digit OTP
    const otp = otpGenerator.generate(6, {
        upperCaseAlphabets: false,
        specialChars: false,
        lowerCaseAlphabets: false
    });

    // Store OTP directly in users table (120 second expiry)
    const updated = await User.setForgotPasswordOtp(email, otp);
    if (!updated) {
        throw new Error("Failed to generate OTP");
    }

    // Send email
    await sendOtpEmail(email, otp);

    return {
        message: "OTP sent to your registered email. Valid for 120 seconds.",
    };
};

export const resetPassword = async (reset_token, new_password) => {
    // Decode the reset token to get user_id securely
    const decoded = verifyResetToken(reset_token);
    if (!decoded) {
        throw new Error("Invalid or expired reset token. Please request a new OTP.");
    }

    const hashedPassword = await hashPassword(new_password);
    await User.resetPassword(decoded.id, hashedPassword);

    return {
        message: "Password reset successfully. You can now log in with your new password.",
    };
};
