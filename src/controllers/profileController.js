import { 
    getProfileData, 
    updateProfileData, 
    changeUserPassword, 
    uploadProfilePhoto, 
    removeProfilePhoto,
    getNotificationPreferences,
    updateNotificationPreferences
} from "../services/profileService.js";

// ─── GET /api/auth/profile ────────────────────────────────────────────────────
export const getProfile = async (req, res) => {
    try {
        const profileData = await getProfileData(req.user.id);
        if (!profileData) return res.status(404).json({ success: false, message: "User not found" });

        res.status(200).json({ success: true, data: profileData });
    } catch (error) {
        console.error("Get Profile Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── PATCH /api/auth/profile ─────────────────────────────────────────────────
export const updateProfile = async (req, res) => {
    try {
        const { id, role } = req.user;
        const profileData = await updateProfileData(id, role, req.body);

        res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            data: profileData
        });
    } catch (error) {
        console.error("Update Profile Error:", error);
        if (error.message === "User not found or no changes made") {
            return res.status(404).json({ success: false, message: error.message });
        }
        if (error.message.startsWith("Profile update for role") || error.message.includes("already in use")) {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── PATCH /api/auth/change-password ─────────────────────────────────────────
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword, confirmPassword, current_password, new_password, confirm_password } = req.body;
        
        const curr = currentPassword || current_password;
        const next = newPassword    || new_password;
        const conf = confirmPassword || confirm_password;

        await changeUserPassword(req.user.id, curr, next, conf);

        res.status(200).json({ success: true, message: "Password updated successfully" });
    } catch (error) {
        console.error("Change Password Error:", error);
        if (error.message.includes("are required") || error.message.includes("do not match") || error.message.includes("at least 6 characters")) {
            return res.status(400).json({ success: false, message: error.message });
        }
        if (error.message === "Current password is incorrect") {
            return res.status(401).json({ success: false, message: error.message });
        }
        if (error.message === "User not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── PUT /api/auth/profile/photo ──────────────────────────────────────────────
export const updateProfilePhoto = async (req, res) => {
    try {
        const photoInput = req.body.profile_photo || req.body.profileImage || req.body.profilePhoto;
        const profileData = await uploadProfilePhoto(req.user.id, req.file, photoInput);

        res.status(200).json({ 
            success: true, 
            message: "Profile photo updated successfully",
            data: profileData
        });
    } catch (error) {
        console.error("Update Profile Photo Error:", error);
        if (error.message === "No profile photo uploaded") {
            return res.status(400).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── DELETE /api/auth/profile/photo ───────────────────────────────────────────
export const deleteProfilePhoto = async (req, res) => {
    try {
        const profileData = await removeProfilePhoto(req.user.id);

        res.status(200).json({ 
            success: true, 
            message: "Profile photo deleted successfully",
            data: profileData
        });
    } catch (error) {
        console.error("Delete Profile Photo Error:", error);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── GET /api/auth/notifications/preferences ──────────────────────────────────
export const getNotificationSettings = async (req, res) => {
    try {
        const preferences = await getNotificationPreferences(req.user.id);
        res.status(200).json({ success: true, data: preferences });
    } catch (error) {
        console.error("Get Notification Preferences Error:", error);
        if (error.message === "User not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

// ─── PUT /api/auth/notifications/preferences ──────────────────────────────────
export const updateNotificationSettings = async (req, res) => {
    try {
        const updatedPreferences = await updateNotificationPreferences(req.user.id, req.body);
        res.status(200).json({ 
            success: true, 
            message: "Notification preferences updated successfully",
            data: updatedPreferences
        });
    } catch (error) {
        console.error("Update Notification Preferences Error:", error);
        if (error.message === "User not found") {
            return res.status(404).json({ success: false, message: error.message });
        }
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};
