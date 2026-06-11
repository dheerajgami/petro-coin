import * as adminService from "../services/adminService.js";

export const getDashboard = async (req, res) => {
  try {
    const result = await adminService.getDashboard();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAdminStationsList = async (req, res) => {
    try {
      const result = await adminService.getAdminStationsList(req.query);
      if (result?.success !== undefined) {
          return res.status(200).json(result);
      }
      return res.status(200).json({ success: true, data: result });
    } catch (error) {
      console.error("getAdminStationsList Error:", error);
      if (error.status) {
        return res.status(error.status).json(error.details || { success: false, message: error.message });
      }
      return res.status(500).json({ success: false, message: "Internal server error" });
    }
  };


export const getAdminManagedOutlets = async (req, res) => {
  try {
    const result = await adminService.getAdminManagedOutlets(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getAdminManagedOutlets Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAdminStationDetails = async (req, res) => {
  try {
    const result = await adminService.getAdminStationDetails(req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getAdminStationDetails Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getDashboardSummary = async (req, res) => {
  try {
    const result = await adminService.getDashboardSummary();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getDashboardSummary Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getFuelAdminDashboard = async (req, res) => {
  try {
    const result = await adminService.getFuelAdminDashboard();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getFuelAdminDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getCustomers = async (req, res) => {
  try {
    const result = await adminService.getCustomers();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getCustomers Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getCustomerDetail = async (req, res) => {
  try {
    const result = await adminService.getCustomerDetail(req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getCustomerDetail Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const generateCustomerId = async (req, res) => {
  try {
    const result = await adminService.generateCustomerId(req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("generateCustomerId Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateCustomerStatus = async (req, res) => {
  try {
    const result = await adminService.updateCustomerStatus(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateCustomerStatus Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getMerchantDashboard = async (req, res) => {
  try {
    const result = await adminService.getMerchantDashboard();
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

export const updateMerchantPreMint = async (req, res) => {
  try {
    const result = await adminService.updateMerchantPreMint(req.query, req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateMerchantPreMint Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateVerification = async (req, res) => {
  try {
    const result = await adminService.updateVerification(req.query, req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateVerification Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateAccountStatus = async (req, res) => {
  try {
    const result = await adminService.updateAccountStatus(req.query, req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateAccountStatus Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getMerchantManagement = async (req, res) => {
  try {
    const result = await adminService.getMerchantManagement(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getMerchantManagement Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getMerchantDetail = async (req, res) => {
  try {
    const result = await adminService.getMerchantDetail(req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getMerchantDetail Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateMerchantStatus = async (req, res) => {
  try {
    const result = await adminService.updateMerchantStatus(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateMerchantStatus Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const activateMerchant = async (req, res) => {
  try {
    const result = await adminService.activateMerchant(req.params, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("activateMerchant Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getPendingInventoryRequests = async (req, res) => {
  try {
    const result = await adminService.getPendingInventoryRequests();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getPendingInventoryRequests Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAllInventoryRequests = async (req, res) => {
  try {
    const result = await adminService.getAllInventoryRequests();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getAllInventoryRequests Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const approveInventoryRequest = async (req, res) => {
  try {
    const result = await adminService.approveInventoryRequest(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("approveInventoryRequest Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getTokensDashboard = async (req, res) => {
  try {
    const result = await adminService.getTokensDashboard(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getTokensDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getTokenDetails = async (req, res) => {
  try {
    const result = await adminService.getTokenDetails(req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getTokenDetails Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const transferToken = async (req, res) => {
  try {
    const result = await adminService.transferToken(req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("transferToken Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const markTokenLostStolen = async (req, res) => {
  try {
    const result = await adminService.markTokenLostStolen(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("markTokenLostStolen Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const burnToken = async (req, res) => {
  try {
    const result = await adminService.burnToken(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("burnToken Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getTransactionsDashboard = async (req, res) => {
  try {
    const result = await adminService.getTransactionsDashboard(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getTransactionsDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getTransactionDetails = async (req, res) => {
  try {
    const result = await adminService.getTransactionDetails(req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getTransactionDetails Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const submitTransactionReport = async (req, res) => {
  try {
    const result = await adminService.submitTransactionReport(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("submitTransactionReport Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAdminKycList = async (req, res) => {
  try {
    const result = await adminService.getAdminKycList(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getAdminKycList Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const reviewMerchantKyc = async (req, res) => {
  try {
    const result = await adminService.reviewMerchantKyc(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("reviewMerchantKyc Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const reviewCustomerKyc = async (req, res) => {
  try {
    const result = await adminService.reviewCustomerKyc(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("reviewCustomerKyc Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getWebAccessRequests = async (req, res) => {
  try {
    const result = await adminService.getWebAccessRequests();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getWebAccessRequests Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateWebAccessRequestStatus = async (req, res) => {
  try {
    const result = await adminService.updateWebAccessRequestStatus(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateWebAccessRequestStatus Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getTransporterDashboard = async (req, res) => {
  try {
    const result = await adminService.getTransporterDashboard();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getTransporterDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getPendingDynamicMintRequests = async (req, res) => {
  try {
    const result = await adminService.getPendingDynamicMintRequests();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getPendingDynamicMintRequests Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const reviewDynamicMintRequest = async (req, res) => {
  try {
    const result = await adminService.reviewDynamicMintRequest(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("reviewDynamicMintRequest Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getComplianceDashboard = async (req, res) => {
  try {
    const result = await adminService.getComplianceDashboard(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getComplianceDashboard Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getComplianceDetails = async (req, res) => {
  try {
    const result = await adminService.getComplianceDetails(req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getComplianceDetails Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const submitComplianceRequest = async (req, res) => {
  try {
    const result = await adminService.submitComplianceRequest(req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("submitComplianceRequest Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const reviewComplianceRequest = async (req, res) => {
  try {
    const result = await adminService.reviewComplianceRequest(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("reviewComplianceRequest Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const downloadComplianceDocument = async (req, res) => {
  try {
    const result = await adminService.downloadComplianceDocument(req.params);
    if (result.redirectUrl) {
        return res.redirect(result.redirectUrl);
    }
    if (result.filePath) {
        return res.download(result.filePath);
    }
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("downloadComplianceDocument Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getReportsAnalytics = async (req, res) => {
  try {
    const result = await adminService.getReportsAnalytics();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getReportsAnalytics Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getSystemSettings = async (req, res) => {
  try {
    const result = await adminService.getSystemSettings();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getSystemSettings Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const updateSystemSettings = async (req, res) => {
  try {
    const result = await adminService.updateSystemSettings(req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("updateSystemSettings Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getSettingsFaqs = async (req, res) => {
  try {
    const result = await adminService.getSettingsFaqs();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getSettingsFaqs Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const changeAdminPassword = async (req, res) => {
  try {
    const result = await adminService.changeAdminPassword(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("changeAdminPassword Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getSettingsDocumentation = async (req, res) => {
  try {
    const result = await adminService.getSettingsDocumentation();
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getSettingsDocumentation Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getSettingsSupport = async (req, res) => {
  try {
    const result = await adminService.getSettingsSupport(req.user.id);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getSettingsSupport Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const submitSupportTicket = async (req, res) => {
  try {
    const result = await adminService.submitSupportTicket(req.user.id, req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("submitSupportTicket Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getOutletRequests = async (req, res) => {
  try {
    const result = await adminService.getOutletRequests(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getOutletRequests Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const reviewOutletRequest = async (req, res) => {
  try {
    const result = await adminService.reviewOutletRequest(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("reviewOutletRequest Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ── Merchant Admin Dashboard (Super Admin) ──────────────────────────────────
export const getMerchantAdminDashboard = async (req, res) => {
  try {
    const result = await adminService.getMerchantAdminDashboard(req.query);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getMerchantAdminDashboard Error:", error);
    return res.status(error.status || 500).json({ success: false, message: error.message || "Internal server error" });
  }
};

export const getMerchantDetails = async (req, res) => {
  try {
    const result = await adminService.getMerchantDetails(req.params.id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getMerchantDetails Error:", error);
    return res.status(error.status || 500).json({ success: false, message: error.message || "Internal server error" });
  }
};

export const addMerchantOutlet = async (req, res) => {
  try {
    const result = await adminService.addMerchantOutlet(req.params.id, req.body);
    return res.status(200).json({ success: true, message: "Outlet added successfully", data: result });
  } catch (error) {
    console.error("addMerchantOutlet Error:", error);
    return res.status(error.status || 500).json({ success: false, message: error.message || "Internal server error" });
  }
};

export const reviewMinting = async (req, res) => {
  try {
    const result = await adminService.reviewMinting(req.params.mintId, req.body);
    return res.status(200).json({ success: true, message: "Minting request reviewed successfully", data: result });
  } catch (error) {
    console.error("reviewMinting Error:", error);
    return res.status(error.status || 500).json({ success: false, message: error.message || "Internal server error" });
  }
};



export const createAdminStation = async (req, res) => {
  try {
    const result = await adminService.createAdminStation(req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("createAdminStation Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const createSuperAdminOutlet = async (req, res) => {
  try {
    const result = await adminService.createSuperAdminOutlet(req.body);
    if (result?.success !== undefined) {
        return res.status(201).json(result);
    }
    return res.status(201).json({ success: true, data: result });
  } catch (error) {
    console.error("createSuperAdminOutlet Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getStationAnalytics = async (req, res) => {
  try {
    const result = await adminService.getStationAnalytics(req.query, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getStationAnalytics Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const exportStationReport = async (req, res) => {
  try {
    const result = await adminService.exportStationReport(req.query, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("exportStationReport Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const reviewAdminStation = async (req, res) => {
  try {
    const result = await adminService.reviewAdminStation(req.body, req.params);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("reviewAdminStation Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAdminInventory = async (req, res) => {
  try {
    const result = await adminService.getAdminInventory(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getAdminInventory Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getFuelSettlements = async (req, res) => {
  try {
    const result = await adminService.getFuelSettlements(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getFuelSettlements Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const createFuelSettlement = async (req, res) => {
  try {
    const result = await adminService.createFuelSettlement(req.body);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("createFuelSettlement Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getAdminTransactions = async (req, res) => {
  try {
    const result = await adminService.getAdminTransactions(req.query);
    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getAdminTransactions Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── Common Search API ────────────────────────────────────────────────────────
// GET /api/admin/search?q=keyword&resource=transactions|customers|merchants|transporters|stations
export const commonSearch = async (req, res) => {
  try {
    const result = await adminService.commonSearch(req.query);
    return res.status(200).json(result);
  } catch (error) {
    console.error("commonSearch Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

// ─── Common Filter API ────────────────────────────────────────────────────────
// GET /api/admin/filter?resource=...&status=...&type=...&dateFrom=...&dateTo=...&role=...&page=...&limit=...
export const commonFilter = async (req, res) => {
  try {
    const result = await adminService.commonFilter(req.query);
    return res.status(200).json(result);
  } catch (error) {
    console.error("commonFilter Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
