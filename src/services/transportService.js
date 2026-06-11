import { pool } from "../config/db.js";
import { getIo } from "../socket.js";

const emitToUser = (roomId, event, data) => {
    try {
        getIo().to(roomId).emit(event, data);
    } catch (err) {
        console.error("Socket emit error:", err.message);
    }
};

export const getDashboardData = async (userId) => {
    // Fetch transport operator details
    const userRes = await pool.query(
        "SELECT token_balance, status FROM users WHERE id = $1 AND role = 'transport'",
        [userId]
    );
    if (userRes.rows.length === 0) {
        throw new Error("Transport operator not found");
    }
    const user = userRes.rows[0];

    const totalTokenBalance = Math.max(0, Number.parseFloat(user.token_balance) || 0);

    // As requested: "Total Burn Token" should show the total tokens collected from customers.
    const burnRes = await pool.query(
        "SELECT COALESCE(SUM(amount), 0) AS total_collected FROM transactions WHERE receiver_id = $1 AND type = 'DEBIT' AND status = 'SUCCESS'",
        [userId]
    );
    const dbBurnToken = Number.parseFloat(burnRes.rows[0].total_collected) || 0;

    // Failed Transactions count
    const failedRes = await pool.query(
        "SELECT COUNT(*) AS failed_count FROM transactions WHERE (sender_id = $1 OR receiver_id = $1) AND status = 'FAILED'",
        [userId]
    );
    const dbFailedTokens = Number.parseInt(failedRes.rows[0].failed_count, 10) || 0;

    // Recent Transactions list (Only customer transactions)
    const dbTransactions = await getRecentJourneys(userId);

    return {
        totalTokenBalance: totalTokenBalance.toFixed(2),
        totalBurnToken: dbBurnToken.toFixed(2),
        failedTokens: dbFailedTokens,
        recentTransactions: dbTransactions
    };
};

export const getRecentTransactions = async (userId) => {
    const txRes = await pool.query(
        `SELECT 
            t.id, 
            t.amount, 
            t.status, 
            t.created_at, 
            t.type,
            CASE 
                WHEN t.sender_id = $1 THEN COALESCE(u2.full_name, 'System User')
                ELSE COALESCE(u2.full_name, 'Passenger')
            END AS "otherPartyName",
            COALESCE(t.audit_metadata->>'token_uid', 'TKN-UNKNOWN') AS "tokenUid"
         FROM transactions t
         LEFT JOIN users u2 ON (CASE WHEN t.sender_id = $1 THEN t.receiver_id ELSE t.sender_id END) = u2.id
         WHERE (t.sender_id = $1 OR t.receiver_id = $1)
         ORDER BY t.created_at DESC
         LIMIT 10`,
        [userId]
    );
    return txRes.rows.map(tx => ({
        id: tx.id,
        name: tx.otherPartyName,
        tokenUid: tx.tokenUid,
        amount: Number.parseFloat(tx.amount) || 0,
        time: new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        status: tx.status.toLowerCase()
    }));
};

// Fetch only journey-related transactions (passenger fare payments) for the scanner UI
export const getRecentJourneys = async (transportOperatorId) => {
    const txRes = await pool.query(
        `SELECT 
            t.id, 
            t.amount, 
            t.status, 
            t.created_at, 
            u2.full_name AS name,
            COALESCE(t.audit_metadata->>'token_uid', 'TKN-UNKNOWN') AS "tokenUid"
         FROM transactions t
         JOIN users u2 ON t.sender_id = u2.id
         WHERE t.receiver_id = $1 
           AND (t.audit_metadata->>'boarding_point' IS NOT NULL OR t.type = 'DEBIT')
         ORDER BY t.created_at DESC
         LIMIT 10`,
        [transportOperatorId]
    );
    return txRes.rows.map(tx => ({
        id: tx.id,
        name: tx.name || 'Passenger',
        tokenUid: tx.tokenUid,
        amount: Number.parseFloat(tx.amount) || 0,
        time: new Date(tx.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }),
        status: tx.status.toLowerCase()
    }));
};

export const getRoutesData = () => {
    // Return static routes since transport_routes table was dropped
    return [
        { id: 1, boardingPoint: "Central Station", destination: "Airport Terminal", fare: 35 },
        { id: 2, boardingPoint: "Airport Terminal", destination: "Central Station", fare: 35 },
        { id: 3, boardingPoint: "City Center", destination: "Bus Depot", fare: 20 },
        { id: 4, boardingPoint: "Bus Depot", destination: "City Center", fare: 20 },
        { id: 5, boardingPoint: "Market Square", destination: "University Campus", fare: 25 },
    ];
};

export const validateTokenData = async (transportOperatorId, tokenUid) => {
    if (!tokenUid) {
        throw new Error("Token UID is required");
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        // Fetch token details along with its passenger (owner) from unified tokens table
        const tokenRes = await client.query(
            `SELECT tk.id AS "tokenId", tk.token_uid AS "tokenUid", tk.status AS "tokenStatus", 
                    tk.denomination AS "tokenValue", tk.token_type AS "tokenType",
                    u.id AS "passengerId", u.full_name AS "passengerName", u.token_balance AS "passengerBalance"
             FROM tokens tk
             JOIN users u ON tk.owner_id = u.id
             WHERE (tk.token_uid = $1 OR ('TO' || tk.owner_id || RIGHT(tk.id::text, 4)) = $1)
               AND tk.token_type IN ('fuel', 'pre_minted', 'dynamic')
             FOR UPDATE`,
            [tokenUid.trim()]
        );

        if (tokenRes.rows.length === 0) {
            await client.query("ROLLBACK");
            throw new Error("Invalid Token or Token not found");
        }

        const token = tokenRes.rows[0];

        if (token.tokenStatus !== "active") {
            await client.query("ROLLBACK");
            throw new Error(`Token is not active. Status: ${token.tokenStatus}`);
        }

        const passengerBalance = Number.parseFloat(token.passengerBalance) || 0;
        await client.query("COMMIT");

        const recentTransactions = await getRecentJourneys(transportOperatorId);

        let val = Number.parseFloat(token.tokenValue) || 0;
        let displayTokenType;

        // User requested: all these tokens should show as $0.50 and Pre-minted Token, except dynamic ones
        if (token.tokenType === 'dynamic') {
            displayTokenType = 'Dynamic Token';
        } else {
            val = 0.5;
            displayTokenType = 'Pre-minted Token';
        }

        const formattedValue = `$${val.toFixed(2)}`;

        return {
            tokenUid: token.tokenUid,
            passengerId: token.passengerId,
            passengerName: token.passengerName,
            tokenBalance: `$${passengerBalance.toFixed(2)}`,
            tokenUnit: 1,
            tokenValue: formattedValue,
            tokenType: displayTokenType,
            status: "Valid",
            recentTransactions
        };

    } catch (error) {
        await client.query("ROLLBACK").catch(() => { });
        throw error;
    } finally {
        client.release();
    }
};

export const processPaymentData = async (transportOperatorId, tokenUid, boardingPoint, destination, fare) => {
    if (!tokenUid || !fare) {
        throw new Error("Token UID and Fare are required");
    }

    const journeyFare = Number.parseFloat(fare);
    if (Number.isNaN(journeyFare) || journeyFare <= 0) {
        throw new Error("Fare must be a positive number");
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        // Resolve token and passenger from unified tokens table
        const tokenRes = await client.query(
            `SELECT tk.id AS "tokenId", tk.token_uid AS "tokenUid", tk.status AS "tokenStatus", 
                    tk.denomination AS "tokenValue", tk.token_type AS "tokenType",
                    u.id AS "passengerId", u.full_name AS "passengerName", u.token_balance AS "passengerBalance"
             FROM tokens tk
             JOIN users u ON tk.owner_id = u.id
             WHERE (tk.token_uid = $1 OR ('TO' || tk.owner_id || RIGHT(tk.id::text, 4)) = $1)
               AND tk.token_type IN ('fuel', 'pre_minted', 'dynamic')
             FOR UPDATE`,
            [tokenUid.trim()]
        );

        if (tokenRes.rows.length === 0) {
            await client.query("ROLLBACK");
            throw new Error("Token not found");
        }

        const token = tokenRes.rows[0];

        if (token.tokenStatus !== "active") {
            await client.query("ROLLBACK");
            throw new Error(`Token status is ${token.tokenStatus}. Payment rejected.`);
        }

        const passengerBalance = Number.parseFloat(token.passengerBalance) || 0;

        let val = Number.parseFloat(token.tokenValue) || 0;
        let displayTokenType;

        if (token.tokenType === 'dynamic') {
            displayTokenType = 'Dynamic Token';
        } else {
            val = 0.5;
            displayTokenType = 'Pre-minted Token';
        }
        const formattedValue = `$${val.toFixed(2)}`;

        if (passengerBalance < journeyFare) {
            await client.query(
                `INSERT INTO transactions (sender_id, receiver_id, type, amount, status)
                 VALUES ($1, $2, 'DEBIT', $3::NUMERIC, 'FAILED')`,
                [token.passengerId, transportOperatorId, journeyFare]
            );
            await client.query("COMMIT");

            const recentTransactions = await getRecentJourneys(transportOperatorId);

            throw new Error(`Insufficient passenger token balance|${JSON.stringify({
                tokenUid: token.tokenUid,
                passengerId: token.passengerId,
                passengerName: token.passengerName,
                tokenBalance: `$${passengerBalance.toFixed(2)}`,
                journeyFare: `$${journeyFare.toFixed(2)}`,
                remainingBalance: `$${(passengerBalance - journeyFare).toFixed(2)}`,
                boardingPoint: boardingPoint || "Central Station",
                destination: destination || "Airport Terminal",
                journeyTime: new Date().toISOString(),
                tokenUnit: 1,
                tokenValue: formattedValue,
                tokenType: displayTokenType,
                recentTransactions: recentTransactions
            })}`);
        }

        await client.query(
            "UPDATE users SET token_balance = GREATEST(token_balance - $1::NUMERIC, 0), updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            [journeyFare, token.passengerId]
        );

        await client.query(
            "UPDATE users SET token_balance = token_balance + $1::NUMERIC, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            [journeyFare, transportOperatorId]
        );

        const passengerTxRes = await client.query(
            `INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
             VALUES ($1, $2, 'DEBIT', $3::NUMERIC, 'SUCCESS', $4::jsonb)
             RETURNING id, created_at`,
            [token.passengerId, transportOperatorId, journeyFare, JSON.stringify({ token_uid: token.tokenUid, boarding_point: boardingPoint || 'Central Station', destination: destination || 'Airport Terminal' })]
        );

        // Record journey
        await client.query(
            `INSERT INTO journeys (transaction_id, conductor_id, passenger_id, boarding_point, destination, fare, verification_method, status)
             VALUES ($1, $2, $3, $4, $5, $6, 'QR Code', 'Completed')`,
            [passengerTxRes.rows[0].id, transportOperatorId, token.passengerId, boardingPoint || 'Central Station', destination || 'Airport Terminal', journeyFare]
        );

        await client.query("COMMIT");

        emitToUser(`room_${token.passengerId}`, "transport_payment", {
            message: `You paid $${journeyFare.toFixed(2)} for your journey from ${boardingPoint || 'Central Station'} to ${destination || 'Airport Terminal'}.`,
            fare: journeyFare.toFixed(2),
            boardingPoint: boardingPoint || 'Central Station',
            destination: destination || 'Airport Terminal'
        });

        const recentTransactions = await getRecentJourneys(transportOperatorId);

        return {
            transactionId: passengerTxRes.rows[0].id,
            tokenUid: token.tokenUid,
            passengerId: token.passengerId,
            passengerName: token.passengerName,
            tokenBalance: `$${passengerBalance.toFixed(2)}`,
            journeyFare: `$${journeyFare.toFixed(2)}`,
            remainingBalance: `$${(passengerBalance - journeyFare).toFixed(2)}`,
            boardingPoint: boardingPoint || "Central Station",
            destination: destination || "Airport Terminal",
            journeyTime: passengerTxRes.rows[0].created_at,
            tokenUnit: 1,
            tokenValue: formattedValue,
            tokenType: displayTokenType,
            recentTransactions
        };

    } catch (error) {
        await client.query("ROLLBACK").catch(() => { });
        throw error;
    } finally {
        client.release();
    }
};
