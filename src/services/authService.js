import User from "../model/userModel.js";
import { hashPassword, comparePassword, generateToken, generateResetToken } from "../utils/authUtils.js";
import { sendOtpEmail, sendMerchantCredentialsEmail, sendFuelStationCredentialsEmail } from "../utils/sendMail.js";
import otpGenerator from "otp-generator";
import { getIo } from "../socket.js";

const emitToAdmin = (event, data) => {
    try {
        getIo().to("admin_room").emit(event, data);
        getIo().emit("new_notification", data);
    } catch (err) {
        console.error("Socket emit error:", err.message);
    }
};

// ── Helpers ──────────────────────────────────────────────────────────────────

const generateOtp = () =>
    otpGenerator.generate(6, {
        digits: true,
        lowerCaseAlphabets: false,
        upperCaseAlphabets: false,
        specialChars: false,
    });

const sendOtpSafe = async (email, otp) => {
    const sent = await sendOtpEmail(email, otp);
    if (!sent) console.warn(`⚠️  Could not send OTP email to ${email}`);
};

const OTP_RESPONSE_MSG = "OTP sent to your email. Please verify within 2 minutes to complete registration.";

const handleCustomerRegister = async (body, email, hashedPassword) => {
    const { fullName, mobileNumber } = body;
    const otp = generateOtp();
    await User.upsertPending({ fullName, email, mobileNumber, password: hashedPassword, otp });
    await sendOtpSafe(email, otp);
    return { isOtpFlow: true, message: OTP_RESPONSE_MSG, isEmailVerified: false };
};

const handleMerchantRegister = async (body, email, hashedPassword) => {
    const { merchant_name, mobileNumber, supermarket_name, address } = body;
    const otp = generateOtp();
    await User.upsertPending({
        fullName: merchant_name, email, mobileNumber,
        password: hashedPassword, otp,
        role: "merchant",
        extraData: { supermarket_name, address },
    });
    await sendOtpSafe(email, otp);
    return { isOtpFlow: true, message: OTP_RESPONSE_MSG, isEmailVerified: false };
};

const handleTransportRegister = async (body, email, hashedPassword) => {
    const { fullName, mobileNumber } = body;
    const otp = generateOtp();
    await User.upsertPending({
        fullName, email, mobileNumber,
        password: hashedPassword, otp,
        role: "transport"
    });
    await sendOtpSafe(email, otp);
    return { isOtpFlow: true, message: OTP_RESPONSE_MSG, isEmailVerified: false };
};

const handleFuelRegister = async (body, email, hashedPassword) => {
    const { manager_name, mobileNumber, station_name, address, station_id, attendant_id, shift } = body;
    const otp = generateOtp();
    await User.upsertPending({
        fullName: manager_name, email, mobileNumber,
        password: hashedPassword, otp,
        role: "fuel",
        extraData: { station_name, address, station_id, attendant_id, shift }
    });
    await sendOtpSafe(email, otp);
    return { isOtpFlow: true, message: OTP_RESPONSE_MSG, isEmailVerified: false };
};

const DIRECT_ROLE_MAP = {
    admin: (body, pwd) => User.registerAdmin({ ...body, password: pwd }),
};

const OTP_ROLE_MAP = {
    customer: handleCustomerRegister,
    merchant: handleMerchantRegister,
    transport: handleTransportRegister,
    fuel: handleFuelRegister,
};

const checkRegistrationDuplicates = async (email, attendant_id) => {
    if (email) {
        const existing = await User.findByEmail(email);
        if (existing) {
            if (existing.email_verified) return "Email already registered";
            await User.deletePending(email);
        }
    }
    if (attendant_id) {
        const existing = await User.findByAttendant(attendant_id);
        if (existing) return "Attendant ID already registered";
    }
    return null;
};

export const registerData = async (role, email, password, attendant_id, body) => {
    if (!role || !password) {
        const error = new Error("Role and password are required");
        error.status = 400;
        throw error;
    }

    const duplicateError = await checkRegistrationDuplicates(email, attendant_id);
    if (duplicateError) {
        const error = new Error(duplicateError);
        error.status = 400;
        throw error;
    }

    const hashedPassword = await hashPassword(password);

    // OTP-based roles
    const otpHandler = OTP_ROLE_MAP[role];
    if (otpHandler) {
        return await otpHandler(body, email, hashedPassword);
    }

    // Direct-registration roles
    const roleHandler = DIRECT_ROLE_MAP[role];
    if (!roleHandler) {
        const error = new Error("Unsupported role for this registration");
        error.status = 400;
        throw error;
    }

    const newUser = await roleHandler(body, hashedPassword);
    const token = generateToken(newUser);

    const responseUser = {
        id: newUser.id,
        name: newUser.fullName || newUser.merchant_name || newUser.attendant_id || null,
        email: newUser.email || null,
        mobileNumber: newUser.mobileNumber || null,
        role: newUser.role,
        createdAt: newUser.created_at || null,
    };

    if (newUser.role === "fuel") {
        responseUser.stationId = newUser.stationId || null;
        responseUser.attendantId = newUser.attendantId || null;
        responseUser.shift = newUser.shift || null;
    }

    return {
        isOtpFlow: false,
        message: "Registration successful",
        user: responseUser,
        token,
    };
};

// ── Login Helpers ─────────────────────────────────────────────────────────────

const findUser = async (loginId, station_id, effectiveAttendantId) => {
    if (!loginId) return null;
    const trimmed = String(loginId).trim();
    const upper = trimmed.toUpperCase();
    const lower = trimmed.toLowerCase();

    if (station_id && effectiveAttendantId) {
        return await User.findByStationAndAttendant(station_id.trim(), effectiveAttendantId.trim());
    }
    
    let user = await User.findByEmail(lower);
    if (!user) user = await User.findByEmail(trimmed);
    if (!user) user = await User.findByMobile(trimmed);
    
    if (!user) user = await User.findByAttendant(trimmed);
    if (!user) user = await User.findByAttendant(upper);
    if (!user) user = await User.findByAttendant(lower);
    
    if (!user) user = await User.findByMerchantId(trimmed);
    if (!user) user = await User.findByMerchantId(upper);
    if (!user) user = await User.findByMerchantId(lower);
    
    if (!user) user = await User.findByStationId(trimmed);
    if (!user) user = await User.findByStationId(upper);
    if (!user) user = await User.findByStationId(lower);
    
    return user;
};

const verifyPassword = async (user, password, effectiveAttendantId) => {
    const isFuelIdLogin = user.role === "fuel" && effectiveAttendantId;
    const requiresPassword = !isFuelIdLogin || password;

    if (!requiresPassword) return;

    if (!password) {
        const err = new Error("Password is required");
        err.status = 400;
        throw err;
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
        const err = new Error("Invalid credentials");
        err.status = 401;
        throw err;
    }
};

const checkUserStatus = (user) => {
    if (user.status === "suspended") {
        return {
            status: 403,
            body: { success: false, message: "Your account has been suspended. Please contact support." },
        };
    }
    if (user.status === "blocked" || user.status === "rejected") {
        return {
            status: 403,
            body: { success: false, message: "Your account has been blocked. Access denied." },
        };
    }
    return null;
};

const handleCustomerVerification = async (user) => {
    if (user.role === "customer" && !user.email_verified) {
        const otp = generateOtp();

        await User.setRegistrationOtp(user.id, otp);
        await sendOtpEmail(user.email, otp);

        return {
            status: 403,
            body: {
                message: "Email not verified. A new OTP has been sent to your registered email. Please verify to continue.",
                isEmailVerified: false,
            },
        };
    }
    return null;
};

const formatLoginResponse = (user) => {
    const responseUser = {
        id: user.id,
        name: user.full_name || user.merchant_name || user.attendant_id || null,
        email: user.email || null,
        mobile: user.mobile_number || null,
        role: user.role,
        isEmailVerified: user.email_verified ?? null,
        createdAt: user.created_at || null,
    };

    if (user.role === "customer") {
        responseUser.customerId = "CUS" + String(user.id).padStart(3, "0");
        responseUser.kycStatus = user.verification_status || "not_requested";
    }

    if (user.role === "merchant") {
        responseUser.merchantId      = user.merchant_id || null;
        responseUser.supermarketName = user.business_name || user.supermarket_name || null;
        responseUser.merchantName    = user.full_name || user.merchant_name || null;
        responseUser.mobileNumber    = user.mobile_number || null;
        responseUser.address         = user.address || null;
        responseUser.webAccessStatus = user.web_access_status || "not_requested";
        
        delete responseUser.name;
        delete responseUser.mobile;
    }

    if (user.role === "fuel") {
        responseUser.stationId = user.station_id || null;
        responseUser.stationName = user.station_name || null;
        responseUser.address = user.address || null;
        responseUser.mobileNumber = user.mobile_number || null;
        responseUser.webAccessStatus = user.web_access_status || "not_requested";
    }

    return responseUser;
};

export const loginData = async (body) => {
    const { identifier, email, mobileNumber, attendant_id, attendend_id, merchant_id, merchantId, station_id, password, source } = body;
    const effectiveAttendantId = attendant_id || attendend_id;
    const loginId = identifier || email || mobileNumber || effectiveAttendantId || merchant_id || merchantId || station_id;

    if (!loginId) {
        const err = new Error("Identifier (Email, Mobile, or ID) is required");
        err.status = 400;
        throw err;
    }

    const user = await findUser(loginId, station_id, effectiveAttendantId);
    if (!user) {
        const err = new Error("Invalid credentials");
        err.status = 401;
        throw err;
    }

    await verifyPassword(user, password, effectiveAttendantId);

    if (user.role === 'fuel' && source === 'web') {
        if (user.web_access_status !== 'approved') {
            const err = new Error("Access denied. You do not have web access permissions.");
            err.status = 403;
            throw err;
        }
    }

    const statusResponse = checkUserStatus(user);
    if (statusResponse) {
        return { isEarlyResponse: true, status: statusResponse.status, body: statusResponse.body };
    }

    const verificationResponse = await handleCustomerVerification(user);
    if (verificationResponse) {
        return { isEarlyResponse: true, status: verificationResponse.status, body: verificationResponse.body };
    }

    const token = generateToken(user);
    const responseData = formatLoginResponse(user);

    return {
        isEarlyResponse: false,
        message: "Login successful",
        data: responseData,
        token,
    };
};

export const verifyOTPData = async (otp) => {
    if (!otp) {
        const err = new Error("OTP is required");
        err.status = 400;
        throw err;
    }

    // ── Registration OTP (pending_registrations temp table) ─────────────────────
    const pendingRecord = await User.findPendingByOtp(otp);

    if (pendingRecord) {
        let newUser;

        if (pendingRecord.role === 'merchant') {
            const extraData = pendingRecord.extra_data || {};
            newUser = await User.registerMerchant({
                merchant_name: pendingRecord.full_name,
                email: pendingRecord.email,
                mobileNumber: pendingRecord.mobile_number,
                password: pendingRecord.password,
                supermarket_name: extraData.supermarket_name,
                address: extraData.address
            });
            await User.markEmailVerified(newUser.id);
            await sendMerchantCredentialsEmail(pendingRecord.email, newUser.merchantId, null);
            await User.deletePending(pendingRecord.email);
            emitToAdmin("new_registration", { role: "merchant", message: `New merchant registered: ${pendingRecord.full_name}` });

            const token = generateToken({ ...newUser, id: newUser.id, email: pendingRecord.email, role: 'merchant' });
            return {
                status: 201,
                body: {
                    success: true,
                    message: "Registration successful. Merchant ID sent to your email.",
                    data: newUser,
                    token
                }
            };
        } else if (pendingRecord.role === 'fuel') {
            newUser = await User.registerFuelFromPending({ email: pendingRecord.email });
            await User.markEmailVerified(newUser.id);
            await sendFuelStationCredentialsEmail(pendingRecord.email, newUser.stationId, null);
            await User.deletePending(pendingRecord.email);
            emitToAdmin("new_registration", { role: "fuel", message: `New fuel station registered: ${newUser.fullName || pendingRecord.email}` });

            const token = generateToken({ ...newUser, id: newUser.id, role: 'fuel' });
            return {
                status: 201,
                body: {
                    success: true,
                    message: "Registration successful. Station ID sent to your email.",
                    user: {
                        id:           newUser.id,
                        name:         newUser.fullName,
                        email:        newUser.email,
                        mobileNumber: newUser.mobileNumber,
                        role:         newUser.role,
                        stationId:    newUser.stationId,
                        stationName:  newUser.stationName,
                        attendantId:  newUser.attendantId,
                        shift:        newUser.shift,
                        address:      newUser.address,
                        createdAt:    newUser.created_at
                    },
                    token
                }
            };
        } else if (pendingRecord.role === 'transport') {
            newUser = await User.registerTransport({
                fullName:     pendingRecord.full_name,
                email:        pendingRecord.email,
                mobileNumber: pendingRecord.mobile_number,
                password:     pendingRecord.password
            });
            await User.markEmailVerified(newUser.id);
            await User.deletePending(pendingRecord.email);
            emitToAdmin("new_registration", { role: "transport", message: `New transport operator registered: ${newUser.fullName}` });

            const token = generateToken({ ...newUser, id: newUser.id, role: 'transport' });
            return {
                status: 201,
                body: {
                    success: true,
                    message: "Registration successful.",
                    data: {
                        id:        newUser.id,
                        name:      newUser.fullName,
                        email:     newUser.email,
                        mobile:    newUser.mobileNumber,
                        role:      newUser.role,
                        createdAt: newUser.created_at
                    },
                    token
                }
            };
        } else {
            // Customer promotion
            newUser = await User.promoteToUser({
                fullName:     pendingRecord.full_name,
                email:        pendingRecord.email,
                mobileNumber: pendingRecord.mobile_number,
                password:     pendingRecord.password
            });
            await User.markEmailVerified(newUser.id);
            await User.deletePending(pendingRecord.email);
            emitToAdmin("new_registration", { role: "customer", message: `New customer registered: ${newUser.fullName}` });

            return {
                status: 201,
                body: {
                    message: "Account registered successfully.",
                    isEmailVerified: true,
                    user: {
                        id:         newUser.id,
                        customerId: 'CUS' + String(newUser.id).padStart(3, '0'),
                        name:       newUser.fullName,
                        email:      newUser.email,
                        mobile:     newUser.mobileNumber,
                        role:       newUser.role,
                        createdAt:  newUser.created_at
                    }
                }
            };
        }
    }

    // ── Forgot Password OTP (stored in users.otp_code) ───────────────────────
    const forgotOtpUser = await User.findByForgotOtp(otp);

    if (forgotOtpUser) {
        await User.clearForgotPasswordOtp(forgotOtpUser.id);
        const reset_token = generateResetToken(forgotOtpUser.id);

        return {
            status: 200,
            body: {
                message: "OTP verified. You can now reset your password.",
                type: "forgot_password",
                reset_token
            }
        };
    }

    const err = new Error("Invalid or expired OTP");
    err.status = 401;
    throw err;
};

export const resendOTPData = async (email) => {
    if (!email) {
        const err = new Error("Email is required");
        err.status = 400;
        throw err;
    }

    const otp = generateOtp();

    // ── Flow 1: Registration OTP
    const pending = await User.findPendingByEmail(email);
    if (pending) {
        await User.refreshPendingOtp(email, otp);
        const emailSent = await sendOtpEmail(email, otp);
        if (!emailSent) {
            const err = new Error("Failed to send OTP email. Please try again.");
            err.status = 500;
            throw err;
        }
        return { message: "A new OTP has been sent to your email. Please verify within 2 minutes." };
    }

    // ── Flow 2: Forgot Password OTP
    const user = await User.findByEmail(email);
    if (!user) {
        const err = new Error("No account found with this email");
        err.status = 404;
        throw err;
    }

    const updated = await User.setForgotPasswordOtp(email, otp);
    if (!updated) {
        const err = new Error("Failed to generate OTP. Please try again.");
        err.status = 500;
        throw err;
    }

    const emailSent = await sendOtpEmail(email, otp);
    if (!emailSent) {
        const err = new Error("Failed to send OTP email. Please try again.");
        err.status = 500;
        throw err;
    }

    return { message: "A new OTP has been sent to your email. Please verify within 2 minutes." };
};
