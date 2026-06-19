// ============================================================
// fuelService.js  (combined: fuelService + fuelStationService + fuelStationManagementService)
// ============================================================

import { Fuel, FuelStation, FuelStationManagement } from "../model/userModel.js";
import { pool } from "../config/db.js";
import { getIo } from "../socket.js";

const emitToUser = (roomId, event, data) => {
    try {
        getIo().to(roomId).emit(event, data);
    } catch (err) {
        console.error("Socket emit error:", err.message);
    }
};

// ──────────────────────────────────────────────────────────────
// From fuelService.js
// ──────────────────────────────────────────────────────────────

export const getDashboardData = async (userId) => {
    const [dashboard, recentTransactions] = await Promise.all([
        Fuel.getDashboardStats(userId),
        Fuel.getRecentTransactions(userId)
    ]);

    return {
        dashboard: {
            totalSalesToday: Number.parseFloat(dashboard.totalSalesToday) || 0,
            fuelDispensed: Number.parseFloat(dashboard.fuelDispensed) || 0,
            tokensRedeemedToday: Number.parseInt(dashboard.tokensRedeemedToday, 10) || 0,
            valueViaTokens: Number.parseFloat(dashboard.valueViaTokens) || 0,
            totalTransactions: Number.parseInt(dashboard.totalTransactions, 10) || 0,
            transactionsFailed: Number.parseInt(dashboard.transactionsFailed, 10) || 0
        },
        recentTransactions
    };
};

export const verifyTokenData = async (tokenUid) => {
    const token = await Fuel.findTokenByUid(tokenUid);

    if (!token) {
        return {
            success: false,
            valid: false,
            message: "Token not found",
            data: { tokenUid, verificationStatus: "invalid" }
        };
    }

    if (token.token_type !== 'pre_minted' && token.token_type !== 'fuel') {
        return {
            success: false,
            valid: false,
            message: "Only pre-minted and fuel customer tokens can be verified/redeemed at the fuel station",
            data: {
                tokenUid: token.token_uid,
                verificationStatus: "invalid"
            }
        };
    }

    if (token.status !== 'valid') {
        let message = "Token already redeemed";
        if (token.status === 'cancelled') message = "Token cancelled";
        if (token.status === 'disputed') message = "Token under dispute";
        if (token.status === 'unminted') message = "Token not yet minted";
        
        return {
            success: false,
            valid: false,
            message,
            data: {
                tokenUid: token.token_uid,
                denomination: "$" + Number.parseFloat(token.denomination).toFixed(2),
                fuelEquivalent: Number.parseFloat(token.fuel_equivalent).toFixed(2) + " L",
                fuelType: token.fuel_type || "Petrol",
                issuer: token.issuer || "PetroCoin Inc",
                issuedDate: (() => {
                    const parts = (token.issued_date || "").split('-');
                    return parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : token.issued_date;
                })(),
                verificationStatus: "invalid"
            }
        };
    }

    const formattedDate = (() => {
        const parts = (token.issued_date || "").split('-');
        return parts.length === 3 ? `${parts[2]}-${parts[1]}-${parts[0]}` : token.issued_date;
    })();

    return {
        success: true,
        valid: true,
        message: "Token verification successful",
        data: {
            tokenUid: token.token_uid,
            denomination: "$" + Number.parseFloat(token.denomination).toFixed(2),
            fuelEquivalent: Number.parseFloat(token.fuel_equivalent).toFixed(2) + " L",
            issuer: token.issuer || "PetroCoin Inc",
            issuedDate: formattedDate,
            verificationStatus: "valid",
            owner: {
                id: token.owner_id,
                name: token.owner_name || "Customer"
            }
        }
    };
};

export const completeTokenTransaction = async (tokenUid, fuelType, fuelStationId, fuelStationName) => {
    const tokenRecord = await Fuel.findTokenByUid(tokenUid);

    if (!tokenRecord) {
        throw new Error("Token not found");
    }

    if (tokenRecord.token_type !== 'pre_minted' && tokenRecord.token_type !== 'fuel') {
        throw new Error("Only pre-minted and fuel customer tokens can be redeemed at the fuel station");
    }

    if (tokenRecord.status !== 'valid') {
        throw new Error("Invalid or already used token");
    }

    // Execute DB Transaction
    const transaction = await Fuel.redeemPreMintedToken(tokenRecord.id, fuelStationId, fuelType);

    // Safe notification insertion for Customer
    if (tokenRecord.owner_id) {
        try {
            const { Customer } = await import("../model/userModel.js");
            const amountStr = Number.parseFloat(tokenRecord.denomination).toFixed(2);
            await Customer.createNotification(
                tokenRecord.owner_id,
                "Token Redeemed",
                `Your PetroCoin token worth $${amountStr} has been successfully redeemed at ${fuelStationName}.`,
                "Token Redeemed"
            );

            emitToUser(`room_${tokenRecord.owner_id}`, "token_redeemed", {
                message: `Your PetroCoin token worth $${amountStr} has been successfully redeemed at ${fuelStationName}.`,
                amount: amountStr,
                stationName: fuelStationName
            });
        } catch (notifErr) {
            console.error("Failed to insert fuel redemption notification:", notifErr);
        }
    }

    return {
        transactionId: transaction.audit_metadata?.transaction_id || `TXN-${transaction.id}`,
        status: "success"
    };
};

export const disputeTokenTransaction = async (tokenUid, reason) => {
    const token = await Fuel.findTokenByUid(tokenUid);

    if (!token) {
        throw new Error("Token not found");
    }

    await Fuel.updateTokenStatus(token.id, 'disputed', token.table);

    return {
        tokenUid,
        status: "disputed",
        reason
    };
};

export const getSettlementData = async (userId) => {
    const formatTimeLabel = (createdAt) => {
        const date = new Date(createdAt);
        const now = new Date();
        
        if (date.toDateString() === now.toDateString()) {
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
        }
        
        const yesterday = new Date();
        yesterday.setDate(now.getDate() - 1);
        if (date.toDateString() === yesterday.toDateString()) {
            return "yesterday";
        }
        
        const diffMs = now - date;
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        if (diffHours > 0 && diffHours < 24) {
            return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        }
        
        const day = String(date.getDate()).padStart(2, '0');
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const year = date.getFullYear();
        return `${day}-${month}-${year}`;
    };

    const statsRes = await pool.query(`
        SELECT 
            COUNT(*)::INT as "totalTransactions",
            COALESCE(SUM(amount), 0.00)::DECIMAL as "totalRevenue"
        FROM transactions
        WHERE receiver_id = $1 AND DATE(created_at) = CURRENT_DATE;
    `, [userId]);

    const stats = statsRes.rows[0];

    const txRes = await pool.query(`
        SELECT 
            id,
            amount,
            status,
            created_at,
            COALESCE(audit_metadata->>'fuel_type', 'Petrol') as "fuelType",
            COALESCE(audit_metadata->>'token_uid', 'TKN-UNKNOWN') as "tokenUid"
        FROM transactions
        WHERE receiver_id = $1
        ORDER BY created_at DESC
        LIMIT 20;
    `, [userId]);

    const recentTransactions = txRes.rows.map(tx => {
        const amountVal = Number.parseFloat(tx.amount) || 0;
        return {
            transactionId: `TXN-${String(tx.id).padStart(3, '0')}`,
            fuelType: tx.fuelType,
            amount: "$" + amountVal.toFixed(2),
            time: formatTimeLabel(tx.created_at),
            status: tx.status.toLowerCase() === 'success' ? 'success' : 'failed'
        };
    });

    const totalRevenueVal = Number.parseFloat(stats.totalRevenue) || 0;
    const totalLiters = totalRevenueVal * 10;
    let totalFuelDispensed = "";
    if (totalLiters >= 1000) {
        totalFuelDispensed = (totalLiters / 1000).toFixed(1) + "K L";
    } else {
        totalFuelDispensed = totalLiters.toFixed(2) + " L";
    }

    return {
        totalTransactions: stats.totalTransactions,
        totalRevenue: "$" + totalRevenueVal.toFixed(2),
        totalFuelDispensed,
        recentTransactions
    };
};

export const submitReview = async (txnId, fillingTimeMinutes, customerRating) => {
    if (customerRating !== undefined && (customerRating < 1 || customerRating > 5)) {
        throw new Error("Rating must be between 1 and 5");
    }

    const numericTxnId = Number.parseInt(txnId.toString().replaceAll(/\D/g, ''), 10);

    const result = await pool.query(`
        UPDATE transactions 
        SET 
            filling_time_minutes = COALESCE($1, filling_time_minutes),
            customer_rating = COALESCE($2, customer_rating)
        WHERE id = $3 
        RETURNING *
    `, [fillingTimeMinutes || null, customerRating || null, numericTxnId]);

    if (result.rows.length === 0) {
        throw new Error("Transaction not found");
    }

    return result.rows[0];
};

// ──────────────────────────────────────────────────────────────
// From fuelStationService.js
// ──────────────────────────────────────────────────────────────

export const getFuelStationDashboard = async () => {
    const [stats, stations] = await Promise.all([
        FuelStation.getStats(),
        FuelStation.getAll()
    ]);

    const activeCount   = Number.parseInt(stats.active_stations) || 0;
    const totalCount    = stations.length;
    const inactiveCount = totalCount - activeCount;

    return {
        message: "Fuel station management data fetched successfully",
        statistics: {
            active_stations:   activeCount,
            inactive_stations: inactiveCount,
            total_stations:    totalCount,
            total_capacity:    Number.parseFloat(stats.total_capacity) || 0,
            fuel_available:    Number.parseFloat(stats.fuel_available) || 0,
            total_revenue:     Number.parseFloat(stats.total_revenue)  || 0
        },
        fields: [
            "id", "name", "location", "fuel_available", "total_capacity",
            "pumps", "staff", "status", "revenue", "last_activity", "created_at"
        ],
        total: totalCount,
        stations: stations.map(s => ({
            id:             s.id,
            name:           s.name,
            location:       s.location,
            fuel_available: Number.parseFloat(s.fuel_available) || 0,
            total_capacity: Number.parseFloat(s.total_capacity) || 0,
            pumps:          s.pumps,
            staff:          s.staff,
            status:         s.status,
            revenue:        Number.parseFloat(s.revenue) || 0,
            last_activity:  s.last_activity,
            created_at:     s.created_at
        }))
    };
};

export const addStation = async (data) => {
    return await FuelStation.create(data);
};

export const updateStation = async (id, data) => {
    return await FuelStation.update(id, data);
};

export const deleteStation = async (id) => {
    return await FuelStation.delete(id);
};

// ──────────────────────────────────────────────────────────────
// From fuelStationManagementService.js
// ──────────────────────────────────────────────────────────────

// Helper to format last activity (e.g., "2 minutes ago")
function formatLastActivity(timestamp) {
    if (!timestamp) return "Never";
    const now = new Date();
    const activity = new Date(timestamp);
    const diffInMs = now - activity;
    const diffInMins = Math.floor(diffInMs / (1000 * 60));

    if (diffInMins < 1) return "Just now";
    if (diffInMins < 60) return `${diffInMins} minutes ago`;
    const diffInHours = Math.floor(diffInMins / 60);
    if (diffInHours < 24) return `${diffInHours} hours ago`;
    return activity.toLocaleDateString();
}

// Helper to format fuel station details response
const formatStationResponse = (station) => {
    if (!station) return null;

    const available = Number.parseFloat(station.fuelAvailable).toLocaleString();
    const capacity = Number.parseFloat(station.capacityFuel).toLocaleString();

    return {
        stationId: station.stationId,
        stationName: station.stationName,
        fuelAvailable: `${available}L / ${capacity}L`,
        capacityFuel: `${capacity}L`,
        currentFuel: station.fuelAvailable,
        operatingHours: station.operatingHours,
        stationStatus: station.stationStatus,
        city: station.city,
        state: station.state,
        numberOfPumps: station.numberOfPumps,
        staffMembers: station.staffMembers,
        locationInformation: {
            address: station.address,
            phone: station.phone,
            email: station.email
        },
        tokenActivity: station.tokenActivity || []
    };
};

export const getFuelManagementData = async ({ search, status }) => {
    const [dashboard, fuelStations] = await Promise.all([
        FuelStationManagement.getDashboardStats(),
        FuelStationManagement.getStationsList({ search, status })
    ]);

    const formattedStations = fuelStations.map(station => ({
        ...station,
        fuelAvailable: `${(Number.parseFloat(station.fuelAvailable) / 1000).toFixed(1)}K L`,
        lastActivity: formatLastActivity(station.lastActivity)
    }));

    return {
        dashboard: {
            totalActiveStations: Number.parseInt(dashboard.total_active_stations, 10),
            totalCapacity: Number.parseFloat(dashboard.total_capacity),
            fuelAvailable: Number.parseFloat(dashboard.fuel_available),
            totalRevenue: Number.parseFloat(dashboard.total_revenue)
        },
        fuelStations: formattedStations
    };
};

export const getStationDetailsData = async (stationId) => {
    const station = await FuelStationManagement.getStationDetails(stationId);
    return formatStationResponse(station);
};

export const updateStationData = async (stationId, data) => {
    const updatedStation = await FuelStationManagement.updateStation(stationId, data);
    if (!updatedStation) {
        return null;
    }

    const updatedDetails = await FuelStationManagement.getStationDetails(stationId);
    return formatStationResponse(updatedDetails);
};

export const restockFuelData = async (stationId, amount) => {
    const { restockFuelQuery } = await import("../queries/fuelStationQueries.js");
    const result = await pool.query(restockFuelQuery, [amount, stationId]);
    if (result.rows.length === 0) {
        throw new Error("Station not found");
    }
    return result.rows[0];
};

export const createRestockRequest = async (stationId, amount, userId) => {
    const { insertRestockRequestQuery } = await import("../queries/fuelStationQueries.js");
    const result = await pool.query(insertRestockRequestQuery, [stationId, amount, userId]);
    return result.rows[0];
};

export const getPendingRestocks = async () => {
    const { getPendingRestockRequestsQuery } = await import("../queries/fuelStationQueries.js");
    const result = await pool.query(getPendingRestockRequestsQuery);
    return result.rows;
};

export const approveRestockRequest = async (requestId, status) => {
    const { getRestockRequestByIdQuery, updateRestockRequestStatusQuery } = await import("../queries/fuelStationQueries.js");
    
    // Check if valid status
    if (!['approved', 'rejected'].includes(status)) {
        throw new Error("Invalid status");
    }

    const reqResult = await pool.query(getRestockRequestByIdQuery, [requestId]);
    if (reqResult.rows.length === 0) {
        throw new Error("Restock request not found");
    }
    
    const request = reqResult.rows[0];
    if (request.status !== 'pending') {
        throw new Error(`Request is already ${request.status}`);
    }

    // If approved, restock the fuel
    if (status === 'approved') {
        await restockFuelData(request.station_id, request.amount);
    }

    // Update the request status
    const updateResult = await pool.query(updateRestockRequestStatusQuery, [status, requestId]);
    return updateResult.rows[0];
};

