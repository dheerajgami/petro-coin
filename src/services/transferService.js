import { pool } from "../config/db.js";
import User, { Transfer, Customer } from "../model/userModel.js";
import { getIo } from "../socket.js";

const emitToUser = (roomId, event, data) => {
    try {
        getIo().to(roomId).emit(event, data);
    } catch (err) {
        console.error("Socket emit error:", err.message);
    }
};

// Allowed token denominations
const VALID_TOKEN_VALUES = [0.5, 0.25, 0.1, 0.05];

// ─────────────────────────────────────────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────────────────────────────────────────

const validateTokensInput = (tokens) => {
    if (!tokens || !Array.isArray(tokens) || tokens.length === 0) {
        return "tokens array is required and must not be empty";
    }

    for (const t of tokens) {
        const val = Number.parseFloat(t.value);
        const qty = Number.parseInt(t.quantity, 10);

        if (!VALID_TOKEN_VALUES.includes(val)) {
            return `Invalid token value: ${t.value}. Allowed: ${VALID_TOKEN_VALUES.join(", ")}`;
        }

        if (!Number.isInteger(qty) || qty <= 0) {
            return `Token quantity must be a positive integer. Got: ${t.quantity}`;
        }
    }

    return null;
};

const calculateTotalAmountAndLines = (tokens) => {
    let totalAmount = 0;
    const tokenLines = tokens.map((t) => {
        const val = Number.parseFloat(t.value);
        const qty = Number.parseInt(t.quantity, 10);
        const subtotal = Number.parseFloat((val * qty).toFixed(2));
        totalAmount += subtotal;
        return { value: val, quantity: qty, subtotal };
    });
    return {
        tokenLines,
        totalAmount: Number.parseFloat(totalAmount.toFixed(2))
    };
};

const verifyTokenMatching = (originalTokens, receiverTokens) => {
    if (!receiverTokens || !Array.isArray(receiverTokens)) {
        return "You must select the matching tokens to accept the transfer";
    }

    if (receiverTokens.length !== originalTokens.length) {
        return "Token selection does not match the sender's request (count mismatch)";
    }

    const sortedOriginal = [...originalTokens].sort((a, b) => b.tokenValue - a.tokenValue);
    const sortedReceiver = [...receiverTokens].sort((a, b) => b.value - a.value);

    for (let i = 0; i < sortedOriginal.length; i++) {
        const origVal = Number.parseFloat(sortedOriginal[i].tokenValue);
        const origQty = Number.parseInt(sortedOriginal[i].quantity, 10);
        const recvVal = Number.parseFloat(sortedReceiver[i].value);
        const recvQty = Number.parseInt(sortedReceiver[i].quantity, 10);

        if (recvVal !== origVal || recvQty !== origQty) {
            return `Token mismatch at selection ${i + 1}. Please ensure denominations and quantities match exactly.`;
        }
    }

    return null;
};

const deductSenderTokens = async (client, senderId, totalAmount) => {
    await client.query(
        "UPDATE users SET token_balance = GREATEST(token_balance - $1::NUMERIC, 0), updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [totalAmount, senderId]
    );

    const senderTokenRes = await client.query(
        "SELECT id, denomination AS quantity FROM tokens WHERE owner_id = $1 AND token_type = 'fuel' AND status = 'active' LIMIT 1",
        [senderId]
    );
    if (senderTokenRes.rows.length > 0) {
        const currentQty = Number.parseFloat(senderTokenRes.rows[0].quantity) || 0;
        const remainingQty = currentQty - totalAmount;
        if (remainingQty <= 0) {
            await client.query(
                "UPDATE tokens SET status = 'burnt', denomination = 0, updated_at = CURRENT_TIMESTAMP WHERE id = $1",
                [senderTokenRes.rows[0].id]
            );
        } else {
            await client.query(
                "UPDATE tokens SET denomination = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
                [remainingQty, senderTokenRes.rows[0].id]
            );
        }
    }
};

const creditReceiverTokens = async (client, receiverId, totalAmount) => {
    // Always update the user's token_balance first
    await client.query(
        "UPDATE users SET token_balance = token_balance + $1::NUMERIC, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
        [totalAmount, receiverId]
    );

    // 1) Active token exists → just top it up
    const receiverTokenRes = await client.query(
        "SELECT id FROM tokens WHERE owner_id = $1 AND token_type = 'fuel' AND status = 'active' LIMIT 1",
        [receiverId]
    );
    if (receiverTokenRes.rows.length > 0) {
        await client.query(
            "UPDATE tokens SET denomination = denomination + $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            [totalAmount, receiverTokenRes.rows[0].id]
        );
        return;
    }

    // 2) Burnt/inactive token exists → reactivate it (avoids duplicate key on INSERT)
    const anyTokenRes = await client.query(
        "SELECT id FROM tokens WHERE owner_id = $1 AND token_type = 'fuel' ORDER BY updated_at DESC LIMIT 1",
        [receiverId]
    );
    if (anyTokenRes.rows.length > 0) {
        await client.query(
            "UPDATE tokens SET denomination = $1, status = 'active', updated_at = CURRENT_TIMESTAMP WHERE id = $2",
            [totalAmount, anyTokenRes.rows[0].id]
        );
        return;
    }

    // 3) No token row at all → INSERT with a guaranteed-unique uid
    const userUidRes = await client.query("SELECT token_uid FROM users WHERE id = $1", [receiverId]);
    let userUid = userUidRes.rows[0]?.token_uid;
    if (!userUid) {
        userUid = `TKN-${receiverId}-${Date.now().toString().slice(-4)}`;
        await client.query("UPDATE users SET token_uid = $1 WHERE id = $2", [userUid, receiverId]);
    }
    // Append full timestamp so token_uid is unique even if user_uid was reused
    const uniqueTokenUid = `${userUid}-${Date.now()}`;
    await client.query(
        `INSERT INTO tokens (token_uid, owner_id, token_type, denomination, status)
         VALUES ($1, $2, 'fuel', $3, 'active')`,
        [uniqueTokenUid, receiverId, totalAmount]
    );
};


// ─────────────────────────────────────────────────────────────────────────────
// SERVICES
// ─────────────────────────────────────────────────────────────────────────────

export const searchCustomerData = async (customerId, senderId) => {
    if (!customerId) {
        const err = new Error("customerId is required");
        err.status = 400;
        throw err;
    }

    const customer = await Transfer.findCustomerByCustomerId(customerId.trim().toUpperCase());

    if (!customer) {
        const err = new Error("Customer not found");
        err.status = 404;
        throw err;
    }

    if (customer.status !== "active") {
        const err = new Error("Receiver account is not active");
        err.status = 400;
        throw err;
    }

    const senderCusId = "CUS" + String(senderId).padStart(3, "0");
    if (customer.customerId === senderCusId) {
        const err = new Error("You cannot transfer tokens to yourself");
        err.status = 400;
        throw err;
    }

    return {
        customerId: customer.customerId,
        name: customer.name,
    };
};

export const verifyTokenData = async (tokenUid, senderId) => {
    if (!tokenUid) {
        const err = new Error("tokenUid is required");
        err.status = 400;
        throw err;
    }

    const tokenRow = await pool.query(
        `SELECT id, token_uid, denomination, owner_id, status, token_type
         FROM tokens WHERE token_uid = $1 LIMIT 1`,
        [tokenUid]
    );

    if (tokenRow.rows.length === 0) {
        const err = new Error(`Token not found: ${tokenUid}`);
        err.status = 404;
        throw err;
    }

    const tok = tokenRow.rows[0];

    if (tok.owner_id !== senderId) {
        const err = new Error("This token does not belong to you");
        err.status = 403;
        throw err;
    }

    if (tok.status !== 'active' && tok.status !== 'available') {
        const err = new Error(`Token is not active (status: ${tok.status})`);
        err.status = 400;
        throw err;
    }

    const denom = Number.parseFloat(tok.denomination);
    if (!VALID_TOKEN_VALUES.includes(denom)) {
        const err = new Error(`Token denomination ${denom} is not a valid P2P denomination`);
        err.status = 400;
        throw err;
    }

    return {
        tokenUid: tok.token_uid,
        denomination: denom,
        status: tok.status,
        type: tok.token_type,
        label: `$${denom.toFixed(2)} Token`
    };
};

// Helper to throw HTTP errors
const throwHttpError = (message, status) => {
    const err = new Error(message);
    err.status = status;
    throw err;
};

const resolveTokenUid = async (tokenUid, senderId) => {
    const tokenRow = await pool.query(
        `SELECT id, token_uid, denomination, owner_id, status, token_type
         FROM tokens WHERE token_uid = $1 LIMIT 1`,
        [tokenUid]
    );

    if (tokenRow.rows.length === 0) throwHttpError(`Token not found: ${tokenUid}`, 404);

    const tok = tokenRow.rows[0];
    if (tok.owner_id !== senderId) throwHttpError("This token does not belong to you", 403);
    
    if (tok.status !== 'active' && tok.status !== 'available') {
        throwHttpError(`Token is not active (status: ${tok.status})`, 400);
    }

    const denom = Number.parseFloat(tok.denomination);
    if (!VALID_TOKEN_VALUES.includes(denom)) {
        throwHttpError(`Token denomination ${denom} is not a valid P2P denomination`, 400);
    }

    return [{ value: denom, quantity: 1 }];
};

const validateSender = async (senderId, totalAmount) => {
    const sender = await User.findById(senderId);
    if (!sender) throwHttpError("Sender account not found", 404);
    
    if (sender.verification_status !== 'approved') {
        throwHttpError("You must complete and get your KYC approved before you can transfer tokens.", 403);
    }

    const senderBalance = Number.parseFloat(sender.token_balance || 0);
    if (senderBalance < totalAmount) {
        throwHttpError(`Insufficient token balance. Required: ${totalAmount}, Available: ${senderBalance}`, 400);
    }
    
    return sender;
};

const validateReceiver = async (receiverCustomerId, senderId) => {
    const receiver = await Transfer.findCustomerByCustomerId(receiverCustomerId.trim().toUpperCase());
    if (!receiver) throwHttpError("Receiver customer not found", 404);
    if (receiver.status !== "active") throwHttpError("Receiver account is not active", 400);
    if (receiver.id === senderId) throwHttpError("You cannot transfer tokens to yourself", 400);
    return receiver;
};

const sendTransferNotification = async (sender, receiver, totalAmount, tokenLines, tokenUid, transferRequestId) => {
    try {
        const senderName  = sender.full_name || `CUS${String(sender.id).padStart(3, '0')}`;
        const senderCusId = `CUS${String(sender.id).padStart(3, '0')}`;

        const tokenSummary = tokenLines
            .map(t => `$${t.value.toFixed(2)} × ${t.quantity}`)
            .join(', ');

        const notifMessage =
            `${senderName} (${senderCusId}) wants to send you PetroCoin tokens worth ` +
            `$${totalAmount.toFixed(2)} (${tokenSummary}).` +
            (tokenUid ? ` Token ID: ${tokenUid}.` : '') +
            ` Transfer Request ID: ${transferRequestId}.`;

        await Customer.createNotification(
            receiver.id,
            "Token Transfer Request",
            notifMessage,
            "Token Transfer Request"
        );

        emitToUser(`room_${receiver.id}`, "transfer_request", {
            message: notifMessage,
            totalAmount,
            transferRequestId
        });
    } catch (notifErr) {
        console.warn("Failed to send transfer request notification to receiver:", notifErr.message);
    }
};

export const createTransferRequestData = async (receiverCustomerId, tokens, senderId, tokenUid = null) => {
    if (!receiverCustomerId) throwHttpError("receiverCustomerId is required", 400);

    if (tokenUid) {
        tokens = await resolveTokenUid(tokenUid, senderId);
    }

    const tokenValidationError = validateTokensInput(tokens);
    if (tokenValidationError) throwHttpError(tokenValidationError, 400);

    const { tokenLines, totalAmount } = calculateTotalAmountAndLines(tokens);

    const sender = await validateSender(senderId, totalAmount);
    const receiver = await validateReceiver(receiverCustomerId, sender.id);

    const hasDuplicate = await Transfer.checkDuplicate(sender.id, receiver.id);
    if (hasDuplicate) throwHttpError("A pending transfer request to this receiver already exists", 409);

    const transferRequest = await Transfer.createRequest(sender.id, receiver.id, totalAmount, tokenUid);

    const savedTokens = [];
    for (const line of tokenLines) {
        const saved = await Transfer.addToken(transferRequest.id, line.value, line.quantity, line.subtotal);
        savedTokens.push(saved);
    }

    await sendTransferNotification(sender, receiver, totalAmount, tokenLines, tokenUid, transferRequest.id);

    return {
        transferRequestId: transferRequest.id,
        senderCustomerId: `CUS${String(sender.id).padStart(3, '0')}`,
        receiverCustomerId: `CUS${String(receiver.id).padStart(3, '0')}`,
        status: transferRequest.status,
        totalAmount: transferRequest.totalAmount,
        createdAt: transferRequest.createdAt,
        tokens: savedTokens,
        ...(tokenUid && { tokenUid })
    };
};


export const getPendingTransferRequestsData = async (userId) => {
    // Returns pending requests with full token details so the receiver's
    // notification screen can auto-display the token info without manual selection.
    const requests = await Transfer.getPendingForReceiver(userId);
    return requests.map((req) => ({
        transferRequestId: req.id,
        senderCustomerId: req.sender_customer_id || ('CUS' + String(req.sender_id).padStart(3, '0')),
        senderName: req.sender_name || 'Customer',
        totalAmount: Number.parseFloat(req.total_amount),
        status: req.status,
        createdAt: req.created_at,
        // Token details auto-populated from sender's request — receiver sees these in notification
        tokens: Array.isArray(req.tokens)
            ? req.tokens.map((t) => ({
                  tokenValue: Number.parseFloat(t.tokenValue ?? t.token_value),
                  quantity: Number.parseInt(t.quantity, 10),
                  subtotal: Number.parseFloat(t.subtotal)
              }))
            : []
    }));
};

export const respondToTransferData = async (transferRequestId, action, receiverId) => {
    // ── Receiver sirf transferRequestId aur action bhejta hai ──────────────────
    // Tokens automatically sender ke saved request se aate hain — receiver ko
    // kuch select ya send karne ki zaroorat nahi hai.
    if (!transferRequestId || !action) {
        const err = new Error("transferRequestId and action are required");
        err.status = 400;
        throw err;
    }

    const upperAction = action.toUpperCase();
    if (!["ACCEPT", "REJECT"].includes(upperAction)) {
        const err = new Error("action must be ACCEPT or REJECT");
        err.status = 400;
        throw err;
    }

    const request = await Transfer.getById(transferRequestId);

    if (!request) {
        const err = new Error("Transfer request not found");
        err.status = 404;
        throw err;
    }

    if (request.receiver_id !== receiverId) {
        const err = new Error("You are not the receiver of this transfer request");
        err.status = 403;
        throw err;
    }

    if (request.status !== "PENDING") {
        const err = new Error(`Transfer request is already ${request.status}`);
        err.status = 400;
        throw err;
    }

    if (upperAction === "REJECT") {
        const updated = await Transfer.updateStatus(transferRequestId, "REJECTED");
        emitToUser(`room_${request.sender_id}`, "transfer_rejected", {
            message: `Your transfer request of $${request.total_amount} was rejected by the receiver.`
        });
        return {
            transferRequestId: updated.id,
            status: updated.status,
            message: "Transfer request rejected"
        };
    }

    // ACCEPT path: tokens sender ke request se automatically lete hain — no manual match needed

    const client = await pool.connect(); 
    try {
        await client.query("BEGIN");

        const senderResult = await client.query(
            "SELECT token_balance, status FROM users WHERE id = $1 FOR UPDATE",
            [request.sender_id]
        );
        const senderRow = senderResult.rows[0];

        if (senderRow?.status !== "active") {
            await client.query("ROLLBACK");
            await Transfer.updateStatus(transferRequestId, "FAILED");
            const err = new Error("Sender account is inactive or not found");
            err.status = 400;
            throw err;
        }

        const senderBalance = Number.parseFloat(senderRow.token_balance);
        const totalAmount   = Number.parseFloat(request.total_amount);

        if (senderBalance < totalAmount) {
            await client.query("ROLLBACK");
            await Transfer.updateStatus(transferRequestId, "FAILED");
            const err = new Error(`Sender has insufficient balance. Required: ${totalAmount}, Available: ${senderBalance}`);
            err.status = 400;
            throw err;
        }

        if (request.source_token_uid) {
            // Mode A: Fixed Denomination Token — Transfer exact physical token UID
            await client.query(
                "UPDATE tokens SET owner_id = $1, updated_at = CURRENT_TIMESTAMP WHERE token_uid = $2",
                [request.receiver_id, request.source_token_uid]
            );
            // Update balances manually since we skip deduct/credit helpers
            await client.query(
                "UPDATE users SET token_balance = GREATEST(token_balance - $1::NUMERIC, 0), updated_at = CURRENT_TIMESTAMP WHERE id = $2",
                [totalAmount, request.sender_id]
            );
            await client.query(
                "UPDATE users SET token_balance = COALESCE(token_balance, 0) + $1::NUMERIC, updated_at = CURRENT_TIMESTAMP WHERE id = $2",
                [totalAmount, request.receiver_id]
            );
        } else {
            // Mode B: Generic token transfer
            await deductSenderTokens(client, request.sender_id, totalAmount);
            await creditReceiverTokens(client, request.receiver_id, totalAmount);
        }

        const updatedTx = await client.query(
            `UPDATE transactions
             SET status = 'SUCCESS', audit_metadata = audit_metadata || '{"completed": true}'::jsonb
             WHERE id = $1 AND type = 'P2P_TRANSFER'
             RETURNING id, type, amount, created_at AS "createdAt"`,
            [transferRequestId]
        );

        await client.query("COMMIT");

        try {
            await Customer.createNotification(
                request.receiver_id,
                "Token Received",
                `You have received PetroCoin tokens worth $${totalAmount.toFixed(2)} from ${request.sender_name || 'Another Customer'}.`,
                "Token Received"
            );

            await Customer.createNotification(
                request.sender_id,
                "Token Redeemed",
                `Your PetroCoin token worth $${totalAmount.toFixed(2)} has been successfully redeemed/transferred to ${request.receiver_name || 'Another Customer'}.`,
                "Token Redeemed"
            );

            emitToUser(`room_${request.receiver_id}`, "transfer_received", {
                message: `You have received PetroCoin tokens worth $${totalAmount.toFixed(2)} from ${request.sender_name || 'Another Customer'}.`,
                amount: totalAmount
            });

            emitToUser(`room_${request.sender_id}`, "transfer_accepted", {
                message: `Your PetroCoin token worth $${totalAmount.toFixed(2)} has been successfully redeemed/transferred to ${request.receiver_name || 'Another Customer'}.`,
                amount: totalAmount
            });
        } catch (notifErr) {
            console.error("Failed to insert P2P notifications:", notifErr);
        }

        return {
            transferRequestId: Number.parseInt(transferRequestId, 10),
            senderCustomerId: 'CUS' + String(request.sender_id).padStart(3, '0'),
            receiverCustomerId: 'CUS' + String(request.receiver_id).padStart(3, '0'),
            totalAmount,
            status: "SUCCESS",
            transaction: {
                id: updatedTx.rows[0]?.id,
                type: updatedTx.rows[0]?.type,
                amount: updatedTx.rows[0]?.amount,
                createdAt: updatedTx.rows[0]?.createdAt
            },
            message: "Transfer completed successfully"
        };
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
    } finally {
        client.release();
    }
};

export const getRecentTransfersData = async (userId) => {
    const [stats, transactions] = await Promise.all([
        Transfer.getStats(userId),
        Transfer.getRecentTransfers(userId)
    ]);

    return {
        totalTransferred: Number.parseFloat(stats.totalTransferred) || 0,
        totalReceived: Number.parseFloat(stats.totalReceived) || 0,
        transactions: transactions
    };
};

export const payMerchantData = async (merchantId, amount, senderId) => {
    const sender = await User.findById(senderId);
    if (!sender) {
        const err = new Error("Sender account not found");
        err.status = 404;
        throw err;
    }

    if (sender.verification_status !== 'approved') {
        const err = new Error("You must complete and get your KYC approved before making payments.");
        err.status = 403;
        throw err;
    }

    if (!merchantId || amount === undefined) {
        const err = new Error("merchantId and amount are required");
        err.status = 400;
        throw err;
    }

    const numericAmount = Number.parseFloat(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
        const err = new Error("amount must be a positive number");
        err.status = 400;
        throw err;
    }

    const merchant = await User.findByMerchantId(merchantId.trim().toUpperCase());
    if (!merchant) {
        const err = new Error("Merchant not found");
        err.status = 404;
        throw err;
    }

    if (merchant.role !== 'merchant') {
        const err = new Error("Recipient user is not a merchant");
        err.status = 400;
        throw err;
    }

    if (merchant.status !== 'active') {
        const err = new Error("Merchant account is not active");
        err.status = 400;
        throw err;
    }

    if (merchant.id === senderId) {
        const err = new Error("You cannot transfer tokens to yourself");
        err.status = 400;
        throw err;
    }

    if (sender.role !== 'customer') {
        const err = new Error("Only customers can initiate merchant payments");
        err.status = 400;
        throw err;
    }

    const senderBalance = Number.parseFloat(sender.token_balance || 0);
    if (senderBalance < numericAmount) {
        const err = new Error(`Insufficient token balance. Required: ${numericAmount}, Available: ${senderBalance}`);
        err.status = 400;
        throw err;
    }

    const client = await pool.connect();
    try {
        await client.query("BEGIN");

        const lockedUsers = await client.query(
            "SELECT id, token_balance, status FROM users WHERE id IN ($1, $2) FOR UPDATE",
            [senderId, merchant.id]
        );

        const lockedSender = lockedUsers.rows.find(u => u.id === senderId);

        if (lockedSender?.status !== 'active') {
            await client.query("ROLLBACK");
            const err = new Error("Sender account is inactive or not found");
            err.status = 400;
            throw err;
        }

        if (Number.parseFloat(lockedSender.token_balance) < numericAmount) {
            await client.query("ROLLBACK");
            const err = new Error(`Insufficient token balance. Required: ${numericAmount}, Available: ${lockedSender.token_balance}`);
            err.status = 400;
            throw err;
        }

        await deductSenderTokens(client, senderId, numericAmount);
        await creditReceiverTokens(client, merchant.id, numericAmount);

        const tx = await client.query(
            `INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
             VALUES ($1, $2, 'DEBIT', $3::NUMERIC, 'SUCCESS',
                     jsonb_build_object('payment_type', 'merchant_payment', 'merchant_id', $4::TEXT))
             RETURNING id, type, amount, created_at AS "createdAt"`,
            [senderId, merchant.id, numericAmount, merchantId.trim().toUpperCase()]
        );

        await client.query("COMMIT");

        try {
            const mName = merchant.merchant_name || merchant.full_name || merchant.supermarket_name || "Merchant";
            await Customer.createNotification(
                senderId,
                "Token Redeemed",
                `Your PetroCoin token worth $${numericAmount.toFixed(2)} has been successfully redeemed at ${mName}.`,
                "Token Redeemed"
            );

            await Customer.createNotification(
                merchant.id,
                "Token Received",
                `You have received a payment of $${numericAmount.toFixed(2)} from ${sender.full_name || 'Customer'}.`,
                "Token Received"
            );

            emitToUser(`room_${merchant.id}`, "payment_received", {
                message: `You have received a payment of $${numericAmount.toFixed(2)} from ${sender.full_name || 'Customer'}.`,
                amount: numericAmount,
                senderName: sender.full_name
            });

            emitToUser(`room_${senderId}`, "payment_sent", {
                message: `Your PetroCoin token worth $${numericAmount.toFixed(2)} has been successfully redeemed at ${mName}.`,
                amount: numericAmount,
                merchantName: mName
            });
        } catch (notifErr) {
            console.error("Failed to insert merchant payment notifications:", notifErr);
        }

        return {
            senderId,
            merchantId: merchantId.trim().toUpperCase(),
            merchantName: merchant.merchant_name || merchant.full_name || merchant.business_name,
            amount: numericAmount,
            transaction: tx.rows[0]
        };
    } catch (error) {
        await client.query("ROLLBACK").catch(() => {});
        throw error;
    } finally {
        client.release();
    }
};
