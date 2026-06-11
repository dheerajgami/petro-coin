import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const transporter = nodemailer.createTransport({
    service: "gmail", // You can change this to your email provider
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS, // Use App Password for Gmail
    },
});

export const sendOtpEmail = async (email, otp) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Your Petro Coin App Verification Code",
        html: `
        <div style="max-width: 620px; margin: 0 auto; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
            
            <!-- Header -->
            <div style="background-color: #1a237e; padding: 20px; text-align: center;">
                <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: bold; letter-spacing: 1px;">
                    Petro Coin App
                </h1>
            </div>

            <!-- Body -->
            <div style="padding: 30px 35px; background-color: #ffffff;">
                <h2 style="color: #1a237e; font-size: 18px; margin-top: 0; margin-bottom: 16px;">
                    Verification Code
                </h2>
                <p style="color: #444444; font-size: 14px; margin: 0 0 6px 0;">Hello,</p>
                <p style="color: #444444; font-size: 14px; margin: 0 0 24px 0;">
                    Your 6-digit verification code for Petro Coin App is:
                </p>

                <!-- OTP Box -->
                <div style="background-color: #f4f4f4; border-radius: 6px; padding: 28px 20px; text-align: center; margin-bottom: 24px;">
                    <span style="font-size: 38px; font-weight: bold; letter-spacing: 12px; color: #1a237e;">
                        ${otp}
                    </span>
                </div>

                <p style="color: #888888; font-size: 13px; margin: 0 0 4px 0;">
                    This code is valid for <strong>2 minutes</strong>.
                </p>
                <p style="color: #888888; font-size: 13px; margin: 0;">
                    If you did not request this, please ignore this email.
                </p>
            </div>

            <!-- Footer -->
            <div style="background-color: #f9f9f9; padding: 14px 35px; border-top: 1px solid #e0e0e0;">
                <p style="color: #aaaaaa; font-size: 12px; margin: 0; text-align: center;">
                    &copy; 2026 Petro Coin App. All rights reserved.
                </p>
            </div>
        </div>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`✅ OTP sent to ${email}`);
        return true;
    } catch (error) {
        console.error("❌ Email Error:", error.message);
        return false;
    }
};

export const sendMerchantCredentialsEmail = async (email, merchantId, password) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Your Merchant Login Credentials - Petro Coin App",
        html: `
        <div style="max-width: 620px; margin: 0 auto; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
            <div style="background-color: #1a237e; padding: 20px; text-align: center;">
                <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: bold;">Petro Coin App</h1>
            </div>
            <div style="padding: 30px 35px; background-color: #ffffff;">
                <h2 style="color: #1a237e; font-size: 18px; margin-top: 0; margin-bottom: 16px;">Welcome to Petro Coin Platform!</h2>
                <p style="color: #444444; font-size: 14px;">Your merchant account has been registered successfully. Use the credentials below to log in:</p>
                
                <div style="background-color: #f4f4f4; border-radius: 6px; padding: 20px; margin: 24px 0;">
                    <p style="margin: 0 0 10px 0; color: #444444; font-size: 14px;"><strong>Merchant ID:</strong> <span style="color: #1a237e;">${merchantId}</span></p>
                    ${password ? `<p style="margin: 0; color: #444444; font-size: 14px;"><strong>Temporary Password:</strong> <span style="color: #1a237e;">${password}</span></p>` : ''}
                </div>

                <p style="color: #888888; font-size: 13px;">Please change your password after your first login for security purposes.</p>
            </div>
            <div style="background-color: #f9f9f9; padding: 14px 35px; border-top: 1px solid #e0e0e0; text-align: center;">
                <p style="color: #aaaaaa; font-size: 12px; margin: 0;">&copy; 2026 Petro Coin App. All rights reserved.</p>
            </div>
        </div>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`✅ Credentials sent to ${email}`);
        return true;
    } catch (error) {
        console.error("❌ Email Error:", error.message);
        return false;
    }
};

export const sendFuelStationCredentialsEmail = async (email, stationId, password) => {
    const mailOptions = {
        from: process.env.EMAIL_USER,
        to: email,
        subject: "Your Fuel Station Login Credentials - Petro Coin App",
        html: `
        <div style="max-width: 620px; margin: 0 auto; font-family: Arial, sans-serif; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
            <div style="background-color: #1a237e; padding: 20px; text-align: center;">
                <h1 style="margin: 0; color: #ffffff; font-size: 22px; font-weight: bold;">Petro Coin App</h1>
            </div>
            <div style="padding: 30px 35px; background-color: #ffffff;">
                <h2 style="color: #1a237e; font-size: 18px; margin-top: 0; margin-bottom: 16px;">Welcome to Petro Coin Platform!</h2>
                <p style="color: #444444; font-size: 14px;">Your fuel station account has been registered successfully. Use the credentials below to log in:</p>
                
                <div style="background-color: #f4f4f4; border-radius: 6px; padding: 20px; margin: 24px 0;">
                    <p style="margin: 0 0 10px 0; color: #444444; font-size: 14px;"><strong>Station ID:</strong> <span style="color: #1a237e;">${stationId}</span></p>
                    ${password ? `<p style="margin: 0; color: #444444; font-size: 14px;"><strong>Temporary Password:</strong> <span style="color: #1a237e;">${password}</span></p>` : ''}
                </div>

                <p style="color: #888888; font-size: 13px;">Please change your password after your first login for security purposes.</p>
            </div>
            <div style="background-color: #f9f9f9; padding: 14px 35px; border-top: 1px solid #e0e0e0; text-align: center;">
                <p style="color: #aaaaaa; font-size: 12px; margin: 0;">&copy; 2026 Petro Coin App. All rights reserved.</p>
            </div>
        </div>
        `,
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`✅ Fuel Station Credentials sent to ${email}`);
        return true;
    } catch (error) {
        console.error("❌ Email Error:", error.message);
        return false;
    }
};
