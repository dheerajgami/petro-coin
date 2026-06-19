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

export const updateTokenRequestStatus = async (req, res) => {
  try {
    const { tokenId } = req.params;
    const { status } = req.body;
    
    if (!status || !['approved', 'rejected'].includes(status.toLowerCase())) {
        return res.status(400).json({ success: false, message: "Invalid status. Must be 'approved' or 'rejected'." });
    }

    let result;
    if (tokenId && String(tokenId).startsWith("REQ-")) {
        const numericId = Number.parseInt(String(tokenId).replace(/\D/g, ""), 10);
        const { pool } = await import('../config/db.js');
        const txRes = await pool.query("SELECT audit_metadata FROM transactions WHERE id = $1", [numericId]);
        const metadata = txRes.rows[0]?.audit_metadata || {};
        
        if (metadata.is_dynamic_mint_request) {
             result = await adminService.reviewDynamicMintRequest({ status }, { requestId: tokenId });
        } else {
             result = await adminService.approveInventoryRequest({ status }, { requestId: tokenId });
        }
    } else if (status.toLowerCase() === 'approved') {
        result = await adminService.approveTokenRequest(tokenId);
    } else {
        result = await adminService.rejectTokenRequest(tokenId);
    }

    if (result?.success !== undefined) {
        return res.status(200).json(result);
    }
    return res.status(200).json({ success: true, message: `Token request ${status} successfully`, data: result });
  } catch (error) {
    console.error("updateTokenRequestStatus Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const getTokenRequests = async (req, res) => {
  try {
    const result = await adminService.getTokenRequests();
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error("getTokenRequests Error:", error);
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
        const downloadName = result.fileName || "compliance_document.pdf";
        return res.download(result.filePath, downloadName, (err) => {
            if (result.isTemporary) {
                import("node:fs").then((fs) => {
                    fs.unlink(result.filePath, (unlinkErr) => {
                        if (unlinkErr) console.error("Error unlinking temporary file:", unlinkErr);
                    });
                });
            }
        });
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
    if (result?.isFile) {
      res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
      res.setHeader('Content-Type', result.contentType);
      return res.status(200).send(result.fileData);
    }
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

export const getLiveNotifications = async (req, res) => {
  try {
    const result = await adminService.getLiveNotifications(req.query, req.user);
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

export const markNotificationAsRead = async (req, res) => {
  try {
    const result = await adminService.markNotificationAsRead(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    console.error("markNotificationAsRead Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const result = await adminService.deleteNotification(req.params.id);
    return res.status(200).json(result);
  } catch (error) {
    console.error("deleteNotification Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};


import { getPendingRestocks, approveRestockRequest } from "../services/fuelService.js";

export const getFuelRestockRequests = async (req, res) => {
  try {
    const data = await getPendingRestocks();
    return res.status(200).json({ success: true, data });
  } catch (error) {
    console.error("getFuelRestockRequests Error:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const approveFuelRestockRequest = async (req, res) => {
  try {
    const { requestId, status } = req.body;
    if (!requestId || !status) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }
    const data = await approveRestockRequest(requestId, status);
    return res.status(200).json({ success: true, message: `Request ${status} successfully`, data });
  } catch (error) {
    console.error("approveFuelRestockRequest Error:", error);
    return res.status(500).json({ success: false, message: error.message || "Internal server error" });
  }
};

// ─── GET /api/fuel/settlements/export ────────────────────────────────────────
// Returns a PDF file of all settlement records for the logged-in fuel admin
export const exportSettlementsPDF = async (req, res) => {
  import("pdfkit").then(async ({ default: PDFDocument }) => {
    const { pool } = await import("../config/db.js");
      const { getSettlementListQuery, getSettlementStatsQuery } = await import("../queries/fuelStationQueries.js");

      // Fetch stats + settlement list
      const [statsRes, listRes] = await Promise.all([
        pool.query(getSettlementStatsQuery),
        pool.query(getSettlementListQuery, [null])
      ]);

      const stats = statsRes.rows[0] || {};
      const settlements = listRes.rows || [];

      // Create PDF document
      const doc = new PDFDocument({ margin: 40, size: "A4" });

      // Stream directly to response
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="settlement_report_${new Date().toISOString().split("T")[0]}.pdf"`
      );
      doc.pipe(res);

      // ── Header ──────────────────────────────────────────────────────────────
      doc
        .rect(0, 0, doc.page.width, 80)
        .fill("#1b2b4d");

      doc
        .fillColor("#ffffff")
        .fontSize(20)
        .font("Helvetica-Bold")
        .text("Petro-Coin", 40, 20)
        .fontSize(10)
        .font("Helvetica")
        .text("Settlement Reports & Reconciliation", 40, 46)
        .text(`Generated: ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`, 40, 60);

      doc.moveDown(4);

      // ── Summary Stats Cards ──────────────────────────────────────────────────
      const cardY = 100;
      const cardW = 160;
      const cardGap = 10;
      const cardStartX = 40;

      const cards = [
        { label: "Total Settled", value: `₹${Number(stats.total_settled || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}` },
        { label: "Pending Settlements", value: `₹${Number(stats.pending_settlements || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}` },
        { label: "Total Transactions", value: String(stats.total_transactions || 0) },
      ];

      cards.forEach((card, i) => {
        const x = cardStartX + i * (cardW + cardGap);
        doc.roundedRect(x, cardY, cardW, 55, 6).fillAndStroke("#f0f4ff", "#d0daf0");
        doc.fillColor("#1b2b4d").fontSize(9).font("Helvetica").text(card.label, x + 10, cardY + 10);
        doc.fillColor("#1b2b4d").fontSize(14).font("Helvetica-Bold").text(card.value, x + 10, cardY + 26);
      });

      doc.y = cardY + 75;
      doc.moveDown(0.5);

      // ── Table Header ────────────────────────────────────────────────────────
      const tableTop = doc.y;
      const colWidths = [75, 110, 100, 80, 70, 70];
      const colHeaders = ["ID", "Station Name", "Period", "Amount (INR)", "Status", "Date"];
      const colX = [40, 115, 225, 325, 405, 475];

      // Header row background
      doc.rect(40, tableTop, 515, 22).fill("#1b2b4d");

      colHeaders.forEach((header, i) => {
        doc
          .fillColor("#ffffff")
          .fontSize(8)
          .font("Helvetica-Bold")
          .text(header, colX[i], tableTop + 7, { width: colWidths[i], align: "left" });
      });

      doc.y = tableTop + 22;

      // ── Table Rows ──────────────────────────────────────────────────────────
      if (settlements.length === 0) {
        doc
          .fillColor("#64748b")
          .fontSize(10)
          .font("Helvetica")
          .text("No settlement records found.", 40, doc.y + 20, { align: "center", width: 515 });
      } else {
        settlements.forEach((row, idx) => {
          const rowY = doc.y;
          const rowH = 20;

          // Alternate row colors
          const bgColor = idx % 2 === 0 ? "#f8fafc" : "#ffffff";
          doc.rect(40, rowY, 515, rowH).fill(bgColor);

          // Status badge color
          const statusColor =
            row.status?.toLowerCase() === "processed" ? "#16a34a" :
            row.status?.toLowerCase() === "pending"   ? "#d97706" : "#dc2626";

          const rowData = [
            row.settlement_id || "-",
            row.station_name || "-",
            row.period_description || "-",
            `₹${Number(row.amount || 0).toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
            null, // status rendered separately
            row.date ? new Date(row.date).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-",
          ];

          rowData.forEach((cell, ci) => {
            if (cell === null) return; // skip status column here
            doc
              .fillColor("#1e293b")
              .fontSize(7.5)
              .font("Helvetica")
              .text(cell, colX[ci], rowY + 6, { width: colWidths[ci], align: "left" });
          });

          // Status badge
          doc
            .fillColor(statusColor)
            .fontSize(7.5)
            .font("Helvetica-Bold")
            .text((row.status || "-").toUpperCase(), colX[4], rowY + 6, { width: colWidths[4], align: "left" });

          // Row bottom border
          doc.moveTo(40, rowY + rowH).lineTo(555, rowY + rowH).strokeColor("#e2e8f0").lineWidth(0.5).stroke();

          doc.y = rowY + rowH;

          // New page if needed
          if (doc.y > doc.page.height - 80) {
            doc.addPage();
            doc.y = 40;
          }
        });
      }

      // ── Footer ───────────────────────────────────────────────────────────────
      doc.moveDown(2);
      doc
        .moveTo(40, doc.y)
        .lineTo(555, doc.y)
        .strokeColor("#cbd5e1")
        .lineWidth(1)
        .stroke();
      doc.moveDown(0.5);
      doc
        .fillColor("#94a3b8")
        .fontSize(8)
        .font("Helvetica")
        .text(
          `Petro-Coin Settlement Report  |  Total Records: ${settlements.length}  |  Report generated on ${new Date().toLocaleString("en-IN")}`,
          40,
          doc.y,
          { align: "center", width: 515 }
        );

      doc.end();
    }).catch(err => {
      console.error("PDF Export Error:", err);
      if (!res.headersSent) {
        res.status(500).json({ success: false, message: "Failed to generate PDF" });
      }
    });
};

export const deleteCommonUser = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, message: "User ID is required" });
    }
    const result = await adminService.deleteCommonUser(id);
    return res.status(200).json(result);
  } catch (error) {
    console.error("deleteCommonUser Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const deleteComplianceRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    if (!requestId) {
      return res.status(400).json({ success: false, message: "Request ID is required" });
    }
    const result = await adminService.deleteComplianceRequest(requestId);
    return res.status(200).json(result);
  } catch (error) {
    console.error("deleteComplianceRequest Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const deleteTransporterTransaction = async (req, res) => {
  try {
    const { txnId } = req.params;
    if (!txnId) {
      return res.status(400).json({ success: false, message: "Transaction ID is required" });
    }
    const result = await adminService.deleteTransporterTransaction(txnId);
    return res.status(200).json(result);
  } catch (error) {
    console.error("deleteTransporterTransaction Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

export const createMerchantAdmin = async (req, res) => {
  try {
    const result = await adminService.createMerchantAdmin(req.body);
    return res.status(201).json(result);
  } catch (error) {
    console.error("createMerchantAdmin Error:", error);
    if (error.status) {
      return res.status(error.status).json(error.details || { success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};
