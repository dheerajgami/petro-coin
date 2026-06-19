import * as merchantService from "../services/merchantService.js";

export const getMerchantDashboard = async (req, res) => {
  try {
    const result = await merchantService.getMerchantDashboard(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getMerchantDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const result = await merchantService.getNotifications(req.user.id, req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getNotifications Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getLiveNotifications = async (req, res) => {
  try {
    const result = await merchantService.getLiveNotifications(req.user.id, req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getLiveNotifications Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getUnreadNotificationCount = async (req, res) => {
  try {
    const result = await merchantService.getUnreadNotificationCount(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getUnreadNotificationCount Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const markNotificationAsRead = async (req, res) => {
  try {
    const result = await merchantService.markNotificationAsRead(req.user.id, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("markNotificationAsRead Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const markAllNotificationsAsRead = async (req, res) => {
  try {
    const result = await merchantService.markAllNotificationsAsRead(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("markAllNotificationsAsRead Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getProfile = async (req, res) => {
  try {
    const result = await merchantService.getProfile(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getProfile Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const result = await merchantService.updateProfile(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateProfile Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getTransactions = async (req, res) => {
  try {
    const result = await merchantService.getTransactions(req.user.id, req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getTransactions Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const exportTransactions = async (req, res) => {
  try {
    const result = await merchantService.exportTransactions(req.user.id, req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("exportTransactions Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getDailySettlement = async (req, res) => {
  try {
    const result = await merchantService.getDailySettlement(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getDailySettlement Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getSettlementHistory = async (req, res) => {
  try {
    const result = await merchantService.getSettlementHistory(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getSettlementHistory Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getSettlementDashboard = async (req, res) => {
  try {
    const result = await merchantService.getSettlementDashboard(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getSettlementDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const downloadSettlement = async (req, res) => {
  try {
    const result = await merchantService.downloadSettlement(req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("downloadSettlement Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getBankDetails = async (req, res) => {
  try {
    const result = await merchantService.getBankDetails(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getBankDetails Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateBankDetails = async (req, res) => {
  try {
    const result = await merchantService.updateBankDetails(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateBankDetails Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const requestInventory = async (req, res) => {
  try {
    const result = await merchantService.requestInventory(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("requestInventory Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAvailableDenominations = async (req, res) => {
  try {
    const result = await merchantService.getAvailableDenominations();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getAvailableDenominations Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getInventoryRequests = async (req, res) => {
  try {
    const result = await merchantService.getInventoryRequests(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getInventoryRequests Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getInventoryRequestDetail = async (req, res) => {
  try {
    const result = await merchantService.getInventoryRequestDetail(req.user.id, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getInventoryRequestDetail Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const mintToken = async (req, res) => {
  try {
    const result = await merchantService.mintToken(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("mintToken Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const verifyToken = async (req, res) => {
  try {
    const result = await merchantService.verifyToken(req.query, req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("verifyToken Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getRequestDetail = async (req, res) => {
  try {
    const result = await merchantService.getRequestDetail(req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getRequestDetail Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getVerifyRequests = async (req, res) => {
  try {
    const result = await merchantService.getVerifyRequests(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getVerifyRequests Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getInventory = async (req, res) => {
  try {
    const result = await merchantService.getInventory(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getInventory Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAvailableTokens = async (req, res) => {
  try {
    const result = await merchantService.getAvailableTokens(req.user.id, req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getAvailableTokens Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const generateTokenId = async (req, res) => {
  try {
    const result = await merchantService.generateTokenId();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("generateTokenId Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateProfilePhoto = async (req, res) => {
  try {
    const result = await merchantService.updateProfilePhoto(req.user.id, req.file);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateProfilePhoto Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const deleteProfilePhoto = async (req, res) => {
  try {
    const result = await merchantService.deleteProfilePhoto(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("deleteProfilePhoto Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getNotificationPreferences = async (req, res) => {
  try {
    const result = await merchantService.getNotificationPreferences(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getNotificationPreferences Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateNotificationPreferences = async (req, res) => {
  try {
    const result = await merchantService.updateNotificationPreferences(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateNotificationPreferences Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const changePassword = async (req, res) => {
  try {
    const result = await merchantService.changePassword(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("changePassword Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateKYC = async (req, res) => {
  try {
    const result = await merchantService.updateKYC(req.user.id, req.file);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateKYC Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const submitKyc = async (req, res) => {
  try {
    const result = await merchantService.submitKyc(req.user.id, req.body, req.files);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("submitKyc Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const uploadKycDocuments = async (req, res) => {
  try {
    const result = await merchantService.uploadKycDocuments(req.user.id, req.files);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("uploadKycDocuments Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getKycStatus = async (req, res) => {
  try {
    const result = await merchantService.getKycStatus(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getKycStatus Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const requestWebAccess = async (req, res) => {
  try {
    const result = await merchantService.requestWebAccess(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("requestWebAccess Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getWebAccessStatus = async (req, res) => {
  try {
    const result = await merchantService.getWebAccessStatus(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getWebAccessStatus Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getOutlets = async (req, res) => {
  try {
    const result = await merchantService.getOutlets(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getOutlets Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const createOutlet = async (req, res) => {
  try {
    const result = await merchantService.createOutlet(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("createOutlet Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateOutlet = async (req, res) => {
  try {
    const result = await merchantService.updateOutlet(req.user.id, req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateOutlet Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const deleteOutlet = async (req, res) => {
  try {
    const result = await merchantService.deleteOutlet(req.user.id, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("deleteOutlet Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getOutletDashboard = async (req, res) => {
  try {
    const result = await merchantService.getOutletDashboard(req.user.id, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getOutletDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const addOutletInventory = async (req, res) => {
  try {
    const result = await merchantService.addOutletInventory(req.user.id, req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("addOutletInventory Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const createSupportTicket = async (req, res) => {
  try {
    const result = await merchantService.createSupportTicket(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("createSupportTicket Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getSupportTickets = async (req, res) => {
  try {
    const result = await merchantService.getSupportTickets(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getSupportTickets Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
