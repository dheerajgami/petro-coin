import User from "../model/userModel.js";
import { hashPassword, comparePassword } from "../utils/authUtils.js";
import fs from "node:fs";
import path from "node:path";
import { pool } from "../config/db.js";

// Helper to construct profile data for any role
const getConstructedProfileData = async (userId) => {
    const user = await User.getProfile(userId);
    if (!user) return null;

    let profileData = { 
        id:     user.id, 
        role:   user.role, 
        status: user.status,
        email:  user.email 
    };

    if (user.role === 'customer') {
        profileData = {
            ...profileData,
            fullName:      user.fullName,
            mobileNumber:  user.mobileNumber,
            date_of_birth: user.date_of_birth ? 
                `${new Date(user.date_of_birth).getFullYear()}-${String(new Date(user.date_of_birth).getMonth() + 1).padStart(2, '0')}-${String(new Date(user.date_of_birth).getDate()).padStart(2, '0')}` 
                : null,
            gender:        user.gender,
            location:      user.location,
            profile_photo: user.profile_photo,
        };
    } else if (user.role === 'merchant') {
        profileData = {
            ...profileData,
            businessName:    user.supermarket_name,
            merchantId:      `MER${String(user.id).padStart(3, '0')}`,
            username:        user.merchant_name,
            phoneNumber:     user.mobileNumber,
            businessAddress: user.address,
            profileImage:    user.profile_photo,
        };
    } else if (user.role === 'fuel' || user.role === 'admin') {
        profileData = {
            ...profileData,
            fullName:     user.fullName,
            mobileNumber: user.mobileNumber,
            station_id:   user.station_id,
            stationName:  user.station_name,
            address:      user.address,
            attendant_id: user.attendant_id,
            shift:        user.shift,
            profile_photo: user.profile_photo,
            webAccessStatus: user.web_access_status || "not_requested",
        };
    } else if (user.role === 'transport') {
        profileData = {
            ...profileData,
            fullName:     user.fullName,
            mobileNumber: user.mobileNumber,
        };
    }
    return profileData;
};

const processProfilePhotoUpload = async (userId, photoInput) => {
    if (!photoInput || typeof photoInput !== 'string') return;
    
    const cleanPhoto = photoInput.trim();
    if (cleanPhoto.startsWith("data:image")) {
        const base64Data = cleanPhoto.replace(/^data:image\/\w+;base64,/, "");
        const extension = cleanPhoto.substring("data:image/".length, cleanPhoto.indexOf(";base64"));
        const fileName = `profile_${userId}_${Date.now()}.${extension}`;
        const uploadPath = path.join("uploads", "profiles", fileName);
        
        if (!fs.existsSync(path.join("uploads", "profiles"))) {
            fs.mkdirSync(path.join("uploads", "profiles"), { recursive: true });
        }
        
        fs.writeFileSync(uploadPath, base64Data, 'base64');
        await User.updateProfilePhoto(userId, uploadPath);
    } else if (cleanPhoto.startsWith("http://") || cleanPhoto.startsWith("https://")) {
        // Direct URL provided (e.g. from Pexels, S3, etc.)
        await User.updateProfilePhoto(userId, cleanPhoto);
    }
};

export const getProfileData = async (userId) => {
    return await getConstructedProfileData(userId);
};

export const updateProfileData = async (userId, role, updateData = {}) => {
    updateData = updateData || {};
    let updated;

    try {
        if (role === 'customer') {
            const { fullName, mobileNumber, date_of_birth, gender, location, profile_photo } = updateData;
            updated = await User.updateCustomerProfile(userId, { fullName, mobileNumber, date_of_birth, gender, location });
            await processProfilePhotoUpload(userId, profile_photo);
        } else if (role === 'merchant') {
            const { businessName, phoneNumber, businessAddress, profileImage, profile_photo } = updateData;
            updated = await User.updateMerchantProfile(userId, { 
                businessName, 
                mobileNumber: phoneNumber, 
                address: businessAddress 
            });
            await processProfilePhotoUpload(userId, profileImage || profile_photo);
        } else if (role === 'fuel' || role === 'admin') {
            const { fullName, mobileNumber, shift, profile_photo, profileImage, address, phone } = updateData;
            const actualPhone = phone || mobileNumber;
            updated = await User.updateFuelProfile(userId, { fullName, mobileNumber: actualPhone, shift, address });
            await processProfilePhotoUpload(userId, profile_photo || profileImage);
        } else if (role === 'transport') {
            const { fullName, mobileNumber } = updateData;
            updated = await User.updateTransportProfile(userId, { fullName, mobileNumber });
        } else {
            throw new Error(`Profile update for role '${role}' is not supported`);
        }
    } catch (dbError) {
        if (dbError.code === '23505') {
            if (dbError.constraint === 'users_mobile_number_key' || (dbError.detail && dbError.detail.includes("mobile_number"))) {
                throw new Error("Mobile number is already in use by another account");
            }
            if (dbError.constraint === 'users_email_key' || (dbError.detail && dbError.detail.includes("email"))) {
                throw new Error("Email address is already in use by another account");
            }
        }
        throw dbError;
    }

    if (!updated) {
        throw new Error("User not found or no changes made");
    }

    return await getConstructedProfileData(userId);
};

export const changeUserPassword = async (userId, curr, next, conf) => {
    if (!curr || !next || !conf) {
        throw new Error("currentPassword, newPassword, and confirmPassword are required");
    }

    if (next !== conf) {
        throw new Error("New passwords do not match");
    }

    if (next.length < 6) {
        throw new Error("New password must be at least 6 characters");
    }

    const user = await User.findById(userId);
    if (!user) throw new Error("User not found");

    const isMatch = await comparePassword(curr, user.password);
    if (!isMatch) {
        throw new Error("Current password is incorrect");
    }

    const hashedPassword = await hashPassword(next);
    await User.changePassword(userId, hashedPassword);
};

export const uploadProfilePhoto = async (userId, file, photoInput) => {
    let photoPath = null;

    if (file) {
        photoPath = file.path || file.secure_url;
    } else if (photoInput && typeof photoInput === 'string') {
        const cleanPhoto = photoInput.trim();
        if (cleanPhoto.startsWith("data:image")) {
            const base64Data = cleanPhoto.replace(/^data:image\/\w+;base64,/, "");
            const extension = cleanPhoto.substring("data:image/".length, cleanPhoto.indexOf(";base64"));
            const fileName = `profile_${userId}_${Date.now()}.${extension}`;
            photoPath = path.join("uploads", "profiles", fileName);
            
            if (!fs.existsSync(path.join("uploads", "profiles"))) {
                fs.mkdirSync(path.join("uploads", "profiles"), { recursive: true });
            }
            
            fs.writeFileSync(photoPath, base64Data, 'base64');
        } else if (cleanPhoto.startsWith("http://") || cleanPhoto.startsWith("https://")) {
            photoPath = cleanPhoto;
        }
    }

    if (!photoPath) {
        throw new Error("No profile photo uploaded");
    }
    
    await User.updateProfilePhoto(userId, photoPath);
    return await getConstructedProfileData(userId);
};

export const removeProfilePhoto = async (userId) => {
    await User.deleteProfilePhoto(userId);
    return await getConstructedProfileData(userId);
};

export const getNotificationPreferences = async (userId) => {
    const query = `SELECT notification_preferences FROM users WHERE id = $1`;
    const res = await pool.query(query, [userId]);
    if (res.rows.length === 0) throw new Error("User not found");
    return res.rows[0].notification_preferences || { email: true, sms: true, transaction: true, settlement: true };
};

export const updateNotificationPreferences = async (userId, preferences) => {
    const current = await getNotificationPreferences(userId);
    const updated = { ...current, ...preferences };
    const query = `UPDATE users SET notification_preferences = $1::jsonb WHERE id = $2 RETURNING notification_preferences`;
    const res = await pool.query(query, [JSON.stringify(updated), userId]);
    if (res.rows.length === 0) throw new Error("User not found");
    return res.rows[0].notification_preferences;
};
