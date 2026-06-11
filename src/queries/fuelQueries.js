// Fuel queries remapped to unified tables (fuel_tokens and fuel_transactions dropped)

// --- Dashboard Queries --- (remapped to transactions table)
export const getFuelDashboardStatsQuery = `
SELECT 
    COALESCE(SUM(amount) FILTER (WHERE status = 'SUCCESS' AND DATE(created_at) = CURRENT_DATE), 0) as "totalSalesToday",
    COALESCE(SUM(amount) FILTER (WHERE status = 'SUCCESS' AND DATE(created_at) = CURRENT_DATE), 0) as "fuelDispensed",
    COUNT(*) FILTER (WHERE status = 'SUCCESS' AND DATE(created_at) = CURRENT_DATE) as "tokensRedeemedToday",
    COALESCE(SUM(amount) FILTER (WHERE status = 'SUCCESS' AND DATE(created_at) = CURRENT_DATE), 0) as "valueViaTokens",
    COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE) as "totalTransactions",
    COUNT(*) FILTER (WHERE status IN ('FAILED') AND DATE(created_at) = CURRENT_DATE) as "transactionsFailed"
FROM transactions
WHERE receiver_id = $1 AND type IN ('REDEEM', 'DEBIT', 'MINT');
`;

export const getRecentFuelTransactionsQuery = `
SELECT 
    'TXN-' || LPAD(t.id::text, 8, '0') as "transactionId",
    COALESCE(t.audit_metadata->>'fuel_type', 'Petrol') as "fuelType",
    t.amount,
    LOWER(t.status) as status,
    t.created_at as "createdAt",
    CASE 
        WHEN t.created_at > NOW() - INTERVAL '1 hour' THEN EXTRACT(MINUTE FROM (NOW() - t.created_at))::INT || ' minutes ago'
        WHEN t.created_at > NOW() - INTERVAL '24 hours' THEN EXTRACT(HOUR FROM (NOW() - t.created_at))::INT || ' hours ago'
        ELSE TO_CHAR(t.created_at, 'YYYY-MM-DD')
    END as time
FROM transactions t
WHERE t.receiver_id = $1 AND t.type IN ('REDEEM', 'DEBIT', 'MINT')
ORDER BY t.created_at DESC
LIMIT 10;
`;

// --- Token Verification Queries --- (remapped to tokens table)
export const findFuelTokenByUidQuery = `
SELECT id, token_uid, denomination, status, token_type, owner_id, created_at
FROM tokens WHERE token_uid = $1;
`;

// --- Transaction Queries --- (remapped to transactions table)
export const insertFuelTransactionQuery = `
INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
VALUES (
    $3,
    $3,
    'REDEEM',
    $4,
    CASE WHEN $8 = 'success' THEN 'SUCCESS' ELSE 'FAILED' END,
    jsonb_build_object(
        'transaction_id', $1::TEXT,
        'token_id', $2::INTEGER,
        'denomination', $4::DECIMAL,
        'fuel_equivalent', $5::DECIMAL,
        'fuel_type', $7::TEXT
    )::jsonb
)
RETURNING *;
`;

export const updateFuelTransactionStatusQuery = `
UPDATE transactions
SET status = CASE WHEN $1 = 'success' THEN 'SUCCESS' ELSE 'FAILED' END
WHERE id = $2
RETURNING *;
`;

export const updateFuelTokenStatusQuery = `
UPDATE tokens
SET status = CASE WHEN $1 = 'used' THEN 'used' ELSE $1 END, updated_at = CURRENT_TIMESTAMP
WHERE id = $2
RETURNING *;
`;

// --- Settlement Queries --- (remapped to transactions table)
export const getTodayFuelSettlementQuery = `
SELECT 
    COUNT(*) as "totalTransactions",
    COUNT(*) FILTER (WHERE status = 'SUCCESS') as "successfulTransactions",
    COUNT(*) FILTER (WHERE status = 'FAILED') as "failedTransactions",
    COALESCE(SUM(amount) FILTER (WHERE status = 'SUCCESS'), 0) as "totalRevenue",
    COALESCE(SUM(amount) FILTER (WHERE status = 'SUCCESS'), 0) as "totalFuelDispensed"
FROM transactions
WHERE receiver_id = $1 AND DATE(created_at) = CURRENT_DATE;
`;

// Legacy CREATE TABLE exports (no-ops now; tables are dropped)
export const createFuelTokensTableQuery = `SELECT 1;`;
export const createFuelTransactionsTableQuery = `SELECT 1;`;
export const createFuelSettlementsTableQuery = `SELECT 1;`;
