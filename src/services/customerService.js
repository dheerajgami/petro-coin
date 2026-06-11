import User, { Customer } from "../model/userModel.js";
import { hashPassword, comparePassword } from "../utils/authUtils.js";
import fs from "node:fs";
import path from "node:path";

export const getCustomerProfile = async (userId) => {
    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    return {
        id:            user.id,
        name:          user.full_name,
        email:         user.email,
        mobile_number: user.mobile_number,
        date_of_birth: user.date_of_birth,
        gender:        user.gender,
        location:      user.location,
        profile_photo: user.profile_photo,
    };
};

export const updateCustomerProfile = async (userId, data) => {
    const { mobile_number, date_of_birth, gender, location } = data;

    if (!mobile_number && !date_of_birth && !gender && !location) {
        throw new Error("At least one field is required to update");
    }

    const updated = await User.updateProfile(userId, {
        mobile_number,
        date_of_birth,
        gender,
        location,
    });

    if (!updated) throw new Error("User not found");
    return updated;
};

export const updateCustomerPhoto = async (userId, file) => {
    if (!file) {
        throw new Error("No photo uploaded");
    }

    // Delete old photo if exists
    const existingUser = await User.findById(userId);
    if (existingUser?.profile_photo) {
        const oldPath = path.join(process.cwd(), existingUser.profile_photo);
        if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const photoPath = `/uploads/profiles/${file.filename}`;
    return await User.updateProfilePhoto(userId, photoPath);
};

export const deleteCustomerPhoto = async (userId) => {
    const existingUser = await User.findById(userId);

    if (!existingUser?.profile_photo) {
        throw new Error("No profile photo to delete");
    }

    // Delete file from disk
    const oldPath = path.join(process.cwd(), existingUser.profile_photo);
    if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);

    return await User.deleteProfilePhoto(userId);
};

export const changeCustomerPassword = async (userId, current_password, new_password, confirm_password) => {
    if (!current_password || !new_password || !confirm_password) {
        throw new Error("current_password, new_password, and confirm_password are required");
    }

    if (new_password !== confirm_password) {
        throw new Error("New passwords do not match");
    }

    if (new_password.length < 6) {
        throw new Error("New password must be at least 6 characters");
    }

    if (current_password === new_password) {
        throw new Error("New password must be different from current password");
    }

    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    const isMatch = await comparePassword(current_password, user.password);
    if (!isMatch) {
        throw new Error("Current password is incorrect");
    }

    const hashedPassword = await hashPassword(new_password);
    await User.changePassword(userId, hashedPassword);
};

export const getCustomerDashboard = async (userId) => {
    return await Customer.getDashboardData(userId);
};

export const getCustomerNotificationsData = async (userId) => {
    return await Customer.getNotifications(userId);
};

export const getCustomerTransactionsData = async (userId) => {
    return await Customer.getAllTransactions(userId);
};

export const getCustomerLocateStationsData = async (latitude, longitude) => {
    return await Customer.getLocateStations(latitude, longitude);
};

export const getCustomerTransportTransactionsData = async (userId) => {
    return await Customer.getTransportTransactions(userId);
};

export const getCustomerP2PTransactionsData = async (userId) => {
    const transactions = await Customer.getP2PTransactions(userId);

    // Build summary totals
    const totalSent     = transactions.filter(t => t.direction === 'SENT'     && t.status === 'SUCCESS').reduce((sum, t) => sum + t.rawAmount, 0);
    const totalReceived = transactions.filter(t => t.direction === 'RECEIVED' && t.status === 'SUCCESS').reduce((sum, t) => sum + t.rawAmount, 0);

    return {
        summary: {
            totalSent:      Number.parseFloat(totalSent.toFixed(2)),
            totalReceived:  Number.parseFloat(totalReceived.toFixed(2)),
            totalCount:     transactions.length
        },
        transactions
    };
};

export const getCustomerFAQsData = async () => {
    return await Customer.getFAQs();
};

export const upsertCustomerFAQData = async (id, question, answer) => {
    if (!question || !answer) {
        throw new Error("question and answer are required");
    }

    const data = await Customer.upsertFAQ(id, question, answer);

    if (id && !data) {
        throw new Error("FAQ not found for update");
    }
    return data;
};

export const submitCustomerKYCData = async (userId, bodyData, files) => {
    let { document_type, document_number, nationalIdNumber, passportNumber } = bodyData;

    // Auto-detect if frontend sends specific fields instead of document_type
    if (!document_type || document_type === 'null') {
        if (nationalIdNumber && nationalIdNumber !== 'null') {
            document_type = 'national_id';
            document_number = nationalIdNumber;
        } else if (passportNumber && passportNumber !== 'null') {
            document_type = 'passport';
            document_number = passportNumber;
        } else {
             throw new Error("document_type or specific document number (nationalIdNumber/passportNumber) is required");
        }
    }
    
    if (typeof document_type === 'string') {
        document_type = document_type.toLowerCase();
    }

    // Validation
    if (!["national_id", "passport"].includes(document_type)) {
        throw new Error("document_type must be 'national_id' or 'passport'");
    }
    if (!document_number || document_number.trim() === "" || document_number === 'null') {
        throw new Error("document_number is required");
    }

    // Build file paths from multer
    const document_front = files?.document_front?.[0]
        ? `/uploads/kyc/${files.document_front[0].filename}` : null;
    const document_back  = files?.document_back?.[0]
        ? `/uploads/kyc/${files.document_back[0].filename}`  : null;
    const selfie_photo   = files?.selfie_photo?.[0]
        ? `/uploads/kyc/${files.selfie_photo[0].filename}`   : null;

    return await Customer.submitKYC(userId, {
        document_type,
        document_number: document_number.trim(),
        document_front,
        document_back,
        selfie_photo
    });
};

export const getCustomerKYCStatusData = async (userId) => {
    return await Customer.getKYCStatus(userId);
};
