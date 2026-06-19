// ─── Pending Registrations (Consolidated directly into users table) ────────────

export const createPendingRegistrationsTableQuery = `
-- Deprecated: pending_registrations table is no longer used
SELECT 1;
`;

// Upsert: insert or refresh OTP for a pending (unverified) user in users table
export const upsertPendingRegistrationQuery = `
INSERT INTO users (
    full_name, email, mobile_number, password, role, 
    otp_code, otp_expires_at, email_verified, status, extra_profile,
    supermarket_name, merchant_name, address, station_id, attendant_id, shift, merchant_id, business_name, station_name
) VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE, 'pending', $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
ON CONFLICT (email)
DO UPDATE SET
    full_name     = EXCLUDED.full_name,
    mobile_number = EXCLUDED.mobile_number,
    password      = EXCLUDED.password,
    otp_code      = EXCLUDED.otp_code,
    otp_expires_at = EXCLUDED.otp_expires_at,
    role          = EXCLUDED.role,
    extra_profile = EXCLUDED.extra_profile,
    supermarket_name = EXCLUDED.supermarket_name,
    merchant_name = EXCLUDED.merchant_name,
    address       = EXCLUDED.address,
    station_id    = EXCLUDED.station_id,
    attendant_id  = EXCLUDED.attendant_id,
    shift         = EXCLUDED.shift,
    merchant_id   = EXCLUDED.merchant_id,
    business_name = EXCLUDED.business_name,
    station_name  = EXCLUDED.station_name
WHERE users.email_verified = FALSE
RETURNING id, email, full_name AS "fullName", role, extra_profile AS "extraProfile", station_name AS "stationName";
`;

// Find a pending record by a still-valid OTP in users table
export const findPendingByOtpQuery = `
SELECT *, full_name AS "full_name", mobile_number AS "mobile_number", extra_profile AS "extra_data" FROM users
WHERE otp_code = $1 AND otp_expires_at > CURRENT_TIMESTAMP AND email_verified = FALSE;
`;

// Find a pending record by email (to resend OTP) in users table
export const findPendingByEmailQuery = `
SELECT *, full_name AS "full_name", mobile_number AS "mobile_number", extra_profile AS "extra_data" FROM users 
WHERE email = $1 AND email_verified = FALSE;
`;

// Refresh OTP on an existing pending row in users table
export const refreshPendingOtpQuery = `
UPDATE users
SET otp_code = $1, otp_expires_at = $2
WHERE email = $3 AND email_verified = FALSE
RETURNING id, email, full_name AS "fullName";
`;

// Delete a pending registration row — ONLY deletes users that are still unverified/pending
// NEVER touches verified (email_verified=TRUE) or active users
export const deletePendingRegistrationQuery = `
DELETE FROM users 
WHERE email = $1 AND email_verified = FALSE AND status = 'pending';
`;

export const createUserTableQuery = `
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    full_name VARCHAR(255),
    email VARCHAR(255) UNIQUE,
    mobile_number VARCHAR(20) UNIQUE,
    password TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'merchant', 'fuel', 'transport', 'admin')),

    -- Merchant specific fields
    supermarket_name VARCHAR(255),
    merchant_name VARCHAR(255),
    address TEXT,

    -- Fuel specific fields
    station_id VARCHAR(50),
    attendant_id VARCHAR(50),
    shift VARCHAR(20) CHECK (shift IN ('Morning', 'Day', 'Night', NULL)),

    -- Customer profile fields
    date_of_birth DATE,
    gender VARCHAR(10) CHECK (gender IN ('Male', 'Female', 'Other', NULL)),
    location VARCHAR(255),
    profile_photo TEXT,

    -- OTP fields (for forgot password & email verification, stored directly in user record)
    otp_code VARCHAR(6),
    otp_expires_at TIMESTAMP WITH TIME ZONE,

    -- Email verification flag (customers must verify email before they can log in)
    email_verified BOOLEAN DEFAULT FALSE,

    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const insertUserQuery = `
INSERT INTO users (
    full_name, email, mobile_number, password, role, 
    supermarket_name, merchant_name, address, station_id, attendant_id, shift,
    merchant_id, business_name, email_verified, status
) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, TRUE, 'active')
RETURNING id, full_name AS "fullName", merchant_name, business_name AS "businessName", merchant_id AS "merchantId", email, mobile_number AS "mobileNumber", role, station_id AS "stationId", attendant_id AS "attendantId", shift, created_at;
`;

export const findUserByEmailQuery = `
SELECT * FROM users WHERE email = $1;
`;

export const findUserByMobileQuery = `
SELECT * FROM users WHERE mobile_number = $1;
`;

export const findUserByAttendantQuery = `
SELECT * FROM users WHERE attendant_id = $1;
`;

export const findUserByStationAndAttendantQuery = `
SELECT * FROM users 
WHERE role = 'fuel' 
  AND LOWER(TRIM(station_id)) = LOWER(TRIM($1)) 
  AND LOWER(TRIM(attendant_id)) = LOWER(TRIM($2));
`;

export const findUserByMerchantIdQuery = `
SELECT * FROM users 
WHERE role = 'merchant' AND (merchant_id = $1 OR 'MER' || LPAD(id::text, 3, '0') = $1);
`;

export const findUserByStationIdQuery = `
SELECT * FROM users 
WHERE role = 'fuel' AND (station_id = $1 OR 'STN' || LPAD(id::text, 3, '0') = $1);
`;

export const findUserByIdQuery = `
SELECT * FROM users WHERE id = $1;
`;

// ─── Forgot Password Queries (stored in users table) ───────────────────────

export const setForgotPasswordOtpQuery = `
UPDATE users 
SET otp_code = $1, otp_expires_at = $2 
WHERE email = $3 
RETURNING id, email, full_name AS "fullName";
`;

export const findUserByForgotOtpQuery = `
SELECT * FROM users 
WHERE otp_code = $1 AND otp_expires_at > CURRENT_TIMESTAMP;
`;

export const clearForgotPasswordOtpQuery = `
UPDATE users 
SET otp_code = NULL, otp_expires_at = NULL 
WHERE id = $1;
`;

export const resetPasswordQuery = `
UPDATE users 
SET password = $1, otp_code = NULL, otp_expires_at = NULL 
WHERE id = $2 
RETURNING id, email, role;
`;

// ─── Registration Email Verification Queries ─────────────────────────────────

// Set registration OTP on user record (2-minute expiry)
export const setRegistrationOtpQuery = `
UPDATE users 
SET otp_code = $1, otp_expires_at = $2 
WHERE id = $3 
RETURNING id, email, full_name AS "fullName";
`;

// Find a customer by their valid registration OTP
export const findUserByRegistrationOtpQuery = `
SELECT * FROM users 
WHERE role = 'customer' 
  AND otp_code = $1 
  AND otp_expires_at > CURRENT_TIMESTAMP 
  AND email_verified = FALSE;
`;

// Mark the customer's email as verified and clear OTP
export const markEmailVerifiedQuery = `
UPDATE users 
SET email_verified = TRUE, otp_code = NULL, otp_expires_at = NULL, updated_at = CURRENT_TIMESTAMP 
WHERE id = $1 
RETURNING id, full_name AS "fullName", email, role;
`;

// ─── Customer Profile Queries ────────────────────────────────────────────────

export const updateCustomerProfileQuery = `
UPDATE users
SET 
    mobile_number = COALESCE($1, mobile_number),
    date_of_birth = COALESCE($2, date_of_birth),
    gender        = COALESCE($3, gender),
    location      = COALESCE($4, location),
    updated_at    = CURRENT_TIMESTAMP
WHERE id = $5
RETURNING id, full_name AS "fullName", email, mobile_number AS "mobileNumber", date_of_birth, gender, location, profile_photo, role;
`;

export const updateProfilePhotoQuery = `
UPDATE users
SET profile_photo = $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2
RETURNING id, full_name AS "fullName", profile_photo;
`;

export const deleteProfilePhotoQuery = `
UPDATE users
SET profile_photo = NULL, updated_at = CURRENT_TIMESTAMP
WHERE id = $1
RETURNING id, full_name AS "fullName", profile_photo;
`;

export const changePasswordQuery = `
UPDATE users
SET password = $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2
RETURNING id, email, role;
`;

// ─── Admin Dashboard Queries ──────────────────────────────────────────────────

export const getAdminStatsQuery = `
SELECT 
    COUNT(*) as total_customers,
    COUNT(*) FILTER (WHERE status = 'active') as active_customers,
    COUNT(*) FILTER (WHERE status = 'suspended') as suspended_customers,
    COUNT(*) FILTER (WHERE status = 'block') as blocked_customers
FROM users 
WHERE role = 'customer';
`;

export const getAdminCustomerListQuery = `
SELECT 
    'CUS' || LPAD(id::text, 4, '0') as customer_id,
    full_name as name, 
    COALESCE(mobile_number, email) as contact, 
    COALESCE(users.token_uid, (SELECT token_uid FROM tokens WHERE owner_id = users.id AND status = 'active' LIMIT 1)) AS token_uid,
    TO_CHAR(created_at, 'DD/MM/YYYY') as registration,
    status,
    verification_status as verifiaction,
    token_balance as tokens,
    id as internal_id
FROM users 
WHERE role = 'customer'
ORDER BY created_at DESC;
`;

export const updateVerificationStatusQuery = `
UPDATE users 
SET verification_status = $1, updated_at = CURRENT_TIMESTAMP 
WHERE id = $2 
RETURNING id, verification_status;
`;

export const updateUserStatusQuery = `
UPDATE users 
SET status = $1, updated_at = CURRENT_TIMESTAMP 
WHERE id = $2 
RETURNING id, status;
`;

export const updateTokenUidQuery = `
UPDATE users 
SET token_uid = $1, updated_at = CURRENT_TIMESTAMP 
WHERE id = $2 
RETURNING id, token_uid;
`;

// ─── Admin Merchant Management Queries ───────────────────────────────────────

export const getAdminMerchantStatsQuery = `
SELECT 
    COUNT(*) as total_merchants,
    COUNT(*) FILTER (WHERE verification_status = 'pending') as pending_approval,
    COUNT(*) FILTER (WHERE verification_status = 'verified') as approved,
    COUNT(*) FILTER (WHERE pre_mint_status = 'pending') as pre_mint_pending
FROM users 
WHERE role = 'merchant';
`;

export const getAdminMerchantListQuery = `
SELECT 
    'MER' || LPAD(id::text, 4, '0') as merchant_id, 
    supermarket_name as business_name, 
    merchant_name as applicant, 
    COALESCE(mobile_number, email) as contact, 
    TO_CHAR(created_at, 'YYYY-MM-DD') as date,
    verification_status as status,
    CASE 
        WHEN pre_mint_status = 'none' THEN 'Not Requested'
        ELSE '$' || pre_mint_amount::text
    END as pre_mint,
    id as internal_id, -- Keep for actions
    pre_mint_status
FROM users 
WHERE role = 'merchant'
ORDER BY created_at DESC;
`;

export const updatePreMintStatusQuery = `
UPDATE users 
SET pre_mint_status = $1, updated_at = CURRENT_TIMESTAMP 
WHERE id = $2 
RETURNING id, pre_mint_status;
`;

// OTP operations remapped to users table (otp_code, otp_expires_at columns)
export const insertOtpQuery = `
UPDATE users SET otp_code = $2, otp_expires_at = $3 WHERE id = $1;
`;

export const findOtpQuery = `
SELECT id AS user_id, otp_code, otp_expires_at AS expires_at 
FROM users 
WHERE id = $1 AND otp_code = $2 AND otp_expires_at > CURRENT_TIMESTAMP;
`;

export const findOtpByCodeQuery = `
SELECT id AS user_id, otp_code, otp_expires_at AS expires_at 
FROM users 
WHERE otp_code = $1 AND otp_expires_at > CURRENT_TIMESTAMP;
`;

export const deleteOtpQuery = `
UPDATE users SET otp_code = NULL, otp_expires_at = NULL WHERE id = $1;
`;

// ─── Unified Profile Queries (role-aware) ────────────────────────────────────

// Customer: update full_name, mobile_number, date_of_birth, gender, location
export const updateCustomerProfileUnifiedQuery = `
UPDATE users
SET 
    full_name     = COALESCE($1, full_name),
    mobile_number = COALESCE($2, mobile_number),
    date_of_birth = COALESCE($3, date_of_birth),
    gender        = COALESCE($4, gender),
    location      = COALESCE($5, location),
    updated_at    = CURRENT_TIMESTAMP
WHERE id = $6 AND role = 'customer'
RETURNING id, full_name AS "fullName", email, mobile_number AS "mobileNumber", date_of_birth, gender, location, profile_photo, role;
`;

// Get full profile for any role
export const getProfileByIdQuery = `
SELECT 
    id, full_name AS "fullName", email, mobile_number AS "mobileNumber", role,
    supermarket_name, merchant_name, address,
    station_id, station_name, attendant_id, shift,
    date_of_birth, gender, location, profile_photo,
    status, created_at, web_access_status
FROM users WHERE id = $1;
`;

// ─── P2P Transfer Queries ─────────────────────────────────────────────────────

// Find a customer by their generated customer ID (CUS001 etc.) for search
export const findCustomerByCustomerIdQuery = `
SELECT 
    id,
    'CUS' || LPAD(id::text, 3, '0') AS "customerId",
    full_name AS "name",
    status,
    token_balance AS "token"
FROM users
WHERE role = 'customer'
  AND 'CUS' || LPAD(id::text, 3, '0') = $1;
`;

// ─── Create Tables ────────────────────────────────────────────────────────────

export const createTransferRequestsTableQuery = `
CREATE TABLE IF NOT EXISTS transfer_requests (
    id            SERIAL PRIMARY KEY,
    sender_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total_amount  DECIMAL(15, 2) NOT NULL,
    status        VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
                  CHECK (status IN ('PENDING', 'SUCCESS', 'REJECTED', 'FAILED')),
    created_at    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at    TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const createTransferRequestTokensTableQuery = `
CREATE TABLE IF NOT EXISTS transfer_request_tokens (
    id                  SERIAL PRIMARY KEY,
    transfer_request_id INTEGER NOT NULL REFERENCES transfer_requests(id) ON DELETE CASCADE,
    token_value         DECIMAL(10, 2) NOT NULL,
    quantity            INTEGER        NOT NULL,
    subtotal            DECIMAL(15, 2) NOT NULL
);
`;

export const createTransactionsTableQuery = `
CREATE TABLE IF NOT EXISTS transactions (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(30)  NOT NULL CHECK (type IN ('TRANSFERRED', 'RECEIVED', 'CREDIT', 'DEBIT')),
    amount      DECIMAL(15, 2) NOT NULL,
    reference_id INTEGER,          -- links to transfer_requests.id
    status      VARCHAR(20)  NOT NULL DEFAULT 'SUCCESS'
                CHECK (status IN ('SUCCESS', 'FAILED', 'PENDING')),
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

// ─── Transfer Request CRUD (remapped to transactions table) ────────────────────

// Insert a P2P transfer request (stored as PENDING P2P_TRANSFER transaction)
export const insertTransferRequestQuery = `
INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
VALUES ($1, $2, 'P2P_TRANSFER', $3, 'PENDING', $4::jsonb)
RETURNING id, sender_id AS "senderId", receiver_id AS "receiverId", amount AS "totalAmount", status, created_at AS "createdAt";
`;

// Insert token breakdown into a P2P transfer (stored as audit_metadata update)
export const insertTransferRequestTokenQuery = `
UPDATE transactions
SET audit_metadata = jsonb_set(
    COALESCE(audit_metadata, '{}'::jsonb),
    '{tokens}',
    COALESCE(audit_metadata->'tokens', '[]'::jsonb) || jsonb_build_array(
        jsonb_build_object('tokenValue', $2::DECIMAL, 'quantity', $3::INTEGER, 'subtotal', $4::DECIMAL)
    )
)
WHERE id = $1
RETURNING id AS "transferRequestId", audit_metadata;
`;

// Get pending P2P requests for a receiver (with sender info)
export const getPendingTransferRequestsQuery = `
SELECT
    t.id                 AS "transferRequestId",
    t.amount             AS "totalAmount",
    t.status,
    t.created_at         AS "createdAt",
    'CUS' || LPAD(s.id::text, 3, '0') AS "senderCustomerId",
    s.full_name          AS "senderName",
    COALESCE(t.audit_metadata->'tokens', '[]'::jsonb) AS tokens
FROM transactions t
JOIN users s ON s.id = t.sender_id
WHERE t.receiver_id = $1
  AND t.type = 'P2P_TRANSFER'
  AND t.status = 'PENDING'
ORDER BY t.created_at DESC;
`;

// Get a single P2P transfer by ID
export const getTransferRequestByIdQuery = `
SELECT
    t.id,
    t.sender_id,
    t.receiver_id,
    t.amount AS total_amount,
    t.status,
    t.created_at,
    s.full_name  AS sender_name,
    r.full_name  AS receiver_name,
    s.token_balance AS sender_balance,
    s.status     AS sender_status,
    r.status     AS receiver_status,
    t.audit_metadata->>'source_token_uid' AS source_token_uid,
    COALESCE(t.audit_metadata->'tokens', '[]'::jsonb) AS tokens
FROM transactions t
JOIN users s ON s.id = t.sender_id
JOIN users r ON r.id = t.receiver_id
WHERE t.id = $1 AND t.type = 'P2P_TRANSFER';
`;

// Update P2P transfer status
export const updateTransferRequestStatusQuery = `
UPDATE transactions
SET status = $1
WHERE id = $2 AND type = 'P2P_TRANSFER'
RETURNING id, status, created_at AS "updatedAt";
`;

// Deduct token balance from sender
export const deductTokenBalanceQuery = `
UPDATE users
SET token_balance = token_balance - $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2
RETURNING id, token_balance AS "tokenBalance";
`;

// Add token balance to receiver
export const addTokenBalanceQuery = `
UPDATE users
SET token_balance = token_balance + $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2
RETURNING id, token_balance AS "tokenBalance";
`;

// Insert a transaction record (legacy path, for P2P success logging)
export const insertTransactionQuery = `
INSERT INTO transactions (sender_id, receiver_id, type, amount, status)
VALUES ($1, $3, 'P2P_TRANSFER', $2, 'SUCCESS')
RETURNING id, sender_id AS "userId", type, amount, status, created_at AS "createdAt";
`;

// Get recent P2P transfers for a customer (sent or received)
export const getRecentTransfersQuery = `
SELECT
    t.id,
    t.amount              AS "amount",
    t.status,
    t.created_at          AS "createdAt",
    TO_CHAR(t.created_at, 'YYYY-MM-DD') AS "date",
    'CUS' || LPAD(s.id::text, 3, '0') AS "senderCustomerId",
    s.full_name           AS "senderName",
    'CUS' || LPAD(r.id::text, 3, '0') AS "receiverCustomerId",
    r.full_name           AS "receiverName",
    CASE WHEN t.sender_id = $1 THEN 'TRANSFERRED' ELSE 'RECEIVED' END AS type
FROM transactions t
JOIN users s ON s.id = t.sender_id
JOIN users r ON r.id = t.receiver_id
WHERE (t.sender_id = $1 OR t.receiver_id = $1)
  AND t.type = 'P2P_TRANSFER'
  AND t.status = 'SUCCESS'
ORDER BY t.created_at DESC
LIMIT 20;
`;

// Get P2P Totals (Total Sent and Total Received)
export const getP2PStatsQuery = `
SELECT
    COALESCE(SUM(CASE WHEN sender_id = $1 THEN amount ELSE 0 END), 0) AS "totalTransferred",
    COALESCE(SUM(CASE WHEN receiver_id = $1 THEN amount ELSE 0 END), 0) AS "totalReceived"
FROM transactions
WHERE (sender_id = $1 OR receiver_id = $1)
  AND type = 'P2P_TRANSFER'
  AND status = 'SUCCESS';
`;

// Check for an already-pending request between same sender/receiver
export const checkDuplicatePendingRequestQuery = `
SELECT id FROM transactions
WHERE sender_id = $1 AND receiver_id = $2 AND type = 'P2P_TRANSFER' AND status = 'PENDING';
`;

// ─── P2P-Only Transactions (Customer to Customer, pre-minted tokens) ──────────
// Returns full detail of all P2P transfers involving this customer (sent or received)
export const getP2PTransactionsQuery = `
SELECT
    t.id                                                    AS "transactionId",
    t.amount                                                AS "amount",
    t.status,
    t.created_at                                            AS "createdAt",
    TO_CHAR(t.created_at, 'YYYY-MM-DD')                    AS "date",
    TO_CHAR(t.created_at, 'HH24:MI')                       AS "time",
    -- Sender details
    'CUS' || LPAD(s.id::text, 3, '0')                     AS "senderCustomerId",
    s.full_name                                             AS "senderName",
    s.email                                                 AS "senderEmail",
    -- Receiver details
    'CUS' || LPAD(r.id::text, 3, '0')                     AS "receiverCustomerId",
    r.full_name                                             AS "receiverName",
    r.email                                                 AS "receiverEmail",
    -- Direction from this user's perspective
    CASE WHEN t.sender_id = $1 THEN 'SENT' ELSE 'RECEIVED' END AS "direction",
    -- Token breakdown (denominations & quantities stored in audit_metadata)
    COALESCE(t.audit_metadata->'tokens', '[]'::jsonb)      AS "tokens",
    -- Token UID if present (stored as source_token_uid)
    COALESCE(t.audit_metadata->>'source_token_uid', NULL)  AS "tokenUid"
FROM transactions t
JOIN users s ON s.id = t.sender_id  AND s.role = 'customer'
JOIN users r ON r.id = t.receiver_id AND r.role = 'customer'
WHERE (t.sender_id = $1 OR t.receiver_id = $1)
  AND t.type = 'P2P_TRANSFER'
  AND t.status IN ('SUCCESS', 'PENDING', 'REJECTED', 'FAILED')
ORDER BY t.created_at DESC
LIMIT 100;
`;

// ─── Admin Customer Management Queries (new spec) ─────────────────────────────

// Dashboard stats: camelCase keys via aliases
export const getAdminDashboardStatsQuery = `
SELECT
    COUNT(*)                                           AS "total",
    COUNT(*) FILTER (WHERE status = 'active')          AS "active",
    COUNT(*) FILTER (WHERE status = 'suspended')       AS "suspended",
    COUNT(*) FILTER (WHERE status = 'blocked')         AS "blocked"
FROM users
WHERE role = 'customer';
`;

// Customer list – ordered by id ascending (serial-wise)
export const getAdminCustomerListV2Query = `
SELECT
    'CUS' || LPAD(id::text, 3, '0')            AS "customerId",
    full_name                                   AS "name",
    COALESCE(mobile_number, email)              AS "contact",
    COALESCE(users.token_uid, (SELECT token_uid FROM tokens WHERE owner_id = users.id AND status = 'active' LIMIT 1)) AS "tokenUid",
    TO_CHAR(created_at, 'YYYY-MM-DD')          AS "registration",
    status,
    COALESCE(verification_status, 'pending')   AS "verification",
    COALESCE(token_balance, 0)                 AS "tokens",
    id                                          AS "internalId"
FROM users
WHERE role = 'customer'
ORDER BY id ASC;
`;

// Single customer detail by CUS-prefixed ID
export const getCustomerByCustomerIdQuery = `
SELECT
    COALESCE(customer_id, 'CUS' || LPAD(id::text, 3, '0')) AS "customerId",
    full_name AS "customerName",
    email,
    status,
    json_build_object(
        'currentTokenBalance', '$' || COALESCE(token_balance, 0),
        'preMintRequested', CASE COALESCE(pre_mint_status, 'none')
            WHEN 'none' THEN 'NO'
            WHEN 'pending' THEN 'PENDING'
            WHEN 'approved' THEN 'YES'
            ELSE 'NO'
        END
    ) AS "tokenInformation"
FROM users
WHERE role = 'customer'
  AND (
    customer_id = $1 
    OR ('CUS' || LPAD(id::text, 3, '0')) = $1 
    OR ('CUST-' || LPAD(id::text, 4, '0')) = $1
    OR id = $2
  );
`;

// Assign a generated customer_id string to a user row
export const assignCustomerIdQuery = `
UPDATE users
SET customer_id = $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2 AND role = 'customer'
RETURNING
    customer_id                                 AS "customerId",
    full_name                                   AS "name",
    COALESCE(mobile_number, email)              AS "contact",
    token_uid                                   AS "tokenUid",
    TO_CHAR(created_at, 'YYYY-MM-DD')          AS "registration",
    status,
    COALESCE(verification_status, 'pending')   AS "verification",
    COALESCE(token_balance, 0)                 AS "token",
    id                                          AS "internalId";
`;

// Atomically update account status AND derive verificationStatus from it
export const updateCustomerStatusWithVerificationQuery = `
UPDATE users
SET
    status = $1::VARCHAR,
    verification_status = CASE $1::VARCHAR
        WHEN 'active'    THEN 'verified'
        WHEN 'suspended' THEN 'pending'
        WHEN 'blocked'   THEN 'rejected'
        ELSE verification_status
    END,
    updated_at = CURRENT_TIMESTAMP
WHERE role = 'customer'
  AND (customer_id = $2 OR ('CUS' || LPAD(id::text, 3, '0')) = $2)
RETURNING
    COALESCE(customer_id, 'CUS' || LPAD(id::text, 3, '0')) AS "customerId",
    full_name AS "customerName",
    email,
    status,
    json_build_object(
        'currentTokenBalance', '$' || COALESCE(token_balance, 0),
        'preMintRequested', CASE COALESCE(pre_mint_status, 'none')
            WHEN 'none' THEN 'NO'
            WHEN 'pending' THEN 'PENDING'
            WHEN 'approved' THEN 'YES'
            ELSE 'NO'
        END
    ) AS "tokenInformation",
    id                                          AS "internalId";
`;

// ─────────────────────────────────────────────────────────────────────────────
// MERCHANT TOKEN MANAGEMENT QUERIES
// ─────────────────────────────────────────────────────────────────────────────

export const createTokenInventoryTableQuery = `
CREATE TABLE IF NOT EXISTS token_inventory (
    id                  SERIAL PRIMARY KEY,
    token_id            VARCHAR(50) UNIQUE NOT NULL, 
    token_type          VARCHAR(20) NOT NULL CHECK (token_type IN ('dynamic', 'pre_minted')),
    denomination        DECIMAL(15, 2) NOT NULL,
    total_tokens        INTEGER NOT NULL DEFAULT 0,
    used_tokens         INTEGER NOT NULL DEFAULT 0,
    available_tokens    INTEGER GENERATED ALWAYS AS (total_tokens - used_tokens) STORED,
    total_value         DECIMAL(15, 2) GENERATED ALWAYS AS (total_tokens * denomination) STORED,
    status              VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'depleted')),
    created_by          INTEGER REFERENCES users(id), 
    created_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS individual_pre_minted_tokens (
    id                  SERIAL PRIMARY KEY,
    token_uid           VARCHAR(100) UNIQUE NOT NULL,
    denomination        DECIMAL(15, 2) NOT NULL,
    merchant_id         INTEGER REFERENCES users(id),
    status              VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'used', 'locked')),
    created_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const createMintTransactionsTableQuery = `
CREATE TABLE IF NOT EXISTS mint_transactions (
    id                  SERIAL PRIMARY KEY,
    merchant_id         INTEGER NOT NULL REFERENCES users(id),
    customer_id         INTEGER NOT NULL REFERENCES users(id),
    token_id            VARCHAR(50) NOT NULL, 
    token_type          VARCHAR(20) NOT NULL,
    denomination        DECIMAL(15, 2) NOT NULL,
    number_of_tokens    INTEGER NOT NULL,
    token_value         DECIMAL(15, 2) NOT NULL,
    blockchain_fee      DECIMAL(15, 2) DEFAULT 0,
    final_value         DECIMAL(15, 2) NOT NULL,
    status              VARCHAR(20) DEFAULT 'active' CHECK (status IN ('pending', 'active', 'redeemed', 'expired', 'invalid')),
    minted_at           TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

// Dashboard Stats for Merchant
export const getMerchantDashboardStatsQuery = `
SELECT
    (SELECT COUNT(*) FROM tokens WHERE owner_id = $1 AND token_type = 'pre_minted' AND status = 'available') AS "dfsBlankTokens",
    (SELECT COALESCE(token_balance, 0) FROM users WHERE id = $1) AS "availableBalance",
    (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS' AND DATE(created_at) = CURRENT_DATE AND (audit_metadata->>'is_inventory_request') IS NULL) AS "todaysMinted",
    (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE sender_id = $1 AND type = 'MINT' AND status = 'SUCCESS' AND (audit_metadata->>'is_inventory_request') IS NULL) AS "totalTokenMinted",
    (SELECT COUNT(*) FROM tokens WHERE owner_id = $1 AND token_type = 'fuel' AND status = 'active') AS "activeTokens",
    (SELECT COUNT(*) FROM transactions WHERE receiver_id = $1 AND type = 'MINT' AND status = 'PENDING' AND (audit_metadata->>'is_dynamic_mint_request')::boolean = true) AS "pendingTokens",
    (SELECT COUNT(*) FROM transactions WHERE receiver_id = $1 AND type IN ('REDEEM', 'CREDIT') AND status = 'SUCCESS') AS "redeemedTokens";
`;

// Recent Transactions for Merchant Dashboard
export const getMerchantRecentTransactionsQuery = `
WITH all_merchant_tx AS (
    -- 1. Tokens minted to customers (MINT type, non-inventory)
    SELECT 
        u.full_name AS "name",
        'Mint' AS "type",
        t.amount AS "amount",
        CASE WHEN t.status = 'PENDING' THEN 'pending' ELSE 'completed' END AS "status",
        'TXN' || LPAD(t.id::text, 3, '0') AS "transactionId",
        t.created_at AS "timestamp"
    FROM transactions t
    JOIN users u ON u.id = t.receiver_id
    WHERE t.sender_id = $1
      AND t.type = 'MINT'
      AND (t.audit_metadata->>'is_inventory_request') IS NULL

    UNION ALL

    -- 2. Pending Dynamic Mint Requests (Verify)
    SELECT 
        'Verification' AS "name",
        'Verify' AS "type",
        t.amount AS "amount",
        'pending' AS "status",
        'DYN' || LPAD(t.id::text, 3, '0') AS "transactionId",
        t.created_at AS "timestamp"
    FROM transactions t
    WHERE t.receiver_id = $1
      AND t.type = 'MINT'
      AND t.status = 'PENDING'
      AND (t.audit_metadata->>'is_dynamic_mint_request')::boolean = true
)
SELECT 
    "name",
    "type",
    "amount",
    "status",
    "transactionId",
    "timestamp",
    CASE 
        WHEN "timestamp" > NOW() - INTERVAL '1 minute' THEN 'Just now'
        WHEN "timestamp" > NOW() - INTERVAL '1 hour' THEN EXTRACT(MINUTE FROM (NOW() - "timestamp"))::INT || ' minutes ago'
        WHEN "timestamp" > NOW() - INTERVAL '24 hours' THEN EXTRACT(HOUR FROM (NOW() - "timestamp"))::INT || ' hours ago'
        ELSE TO_CHAR("timestamp", 'YYYY-MM-DD')
    END AS "time"
FROM all_merchant_tx
ORDER BY "timestamp" DESC
LIMIT 10;
`;

// Minting Logic: Get pre_minted tokens (was token_inventory)
export const getTokenFromInventoryQuery = `
SELECT id AS internal_id, token_uid AS token_id, denomination, 1 AS available_tokens 
FROM tokens 
WHERE owner_id = $3 AND token_type = 'pre_minted' AND denomination = $1 AND status = 'available'
LIMIT $2;
`;

// Mark pre_minted tokens as used (replaces updateInventoryAfterMintQuery)
export const updateInventoryAfterMintQuery = `
UPDATE tokens
SET status = 'used', updated_at = CURRENT_TIMESTAMP
WHERE id = $1 AND token_type = 'pre_minted' AND status = 'available'
RETURNING *;
`;

// Insert Mint Transaction
export const insertMintTransactionQuery = `
INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
VALUES ($1, $2, 'MINT', $7, 'SUCCESS', jsonb_build_object(
    'token_id', $3::TEXT,
    'token_type', $4::TEXT,
    'denomination', $5::DECIMAL,
    'number_of_tokens', $6::INTEGER,
    'outlet_id', $8::INTEGER
))
RETURNING 
    id,
    sender_id AS merchant_id,
    receiver_id AS customer_id,
    (audit_metadata->>'token_id') AS token_id,
    (audit_metadata->>'token_type') AS token_type,
    (audit_metadata->>'denomination')::DECIMAL AS denomination,
    (audit_metadata->>'number_of_tokens')::INTEGER AS number_of_tokens,
    amount AS token_value,
    0.00 AS blockchain_fee,
    amount AS final_value,
    status,
    created_at AS minted_at,
    created_at;
`;

// Verify Token by ID
export const verifyTokenByIdQuery = `
SELECT
    u.full_name         AS "customerName",
    (mt.audit_metadata->>'token_id') AS "tokenId",
    mt.amount           AS "tokenValue",
    (mt.audit_metadata->>'token_type') AS "tokenType",
    (mt.audit_metadata->>'token_type') AS "mintedType",
    TO_CHAR(mt.created_at, 'YYYY-MM-DD') AS "mintedDate",
    CASE WHEN mt.status = 'SUCCESS' THEN 'active' ELSE 'inactive' END AS "currentStatus"
FROM transactions mt
JOIN users u ON u.id = mt.receiver_id
WHERE mt.type = 'MINT' AND (mt.audit_metadata->>'token_id' = $1 OR mt.audit_metadata->>'token_id' LIKE '%,' || $1 OR mt.audit_metadata->>'token_id' LIKE $1 || ',%' OR mt.audit_metadata->>'token_id' LIKE '%,' || $1 || ',%');
`;

// Fetch list of verification requests for merchant
export const getMerchantVerifyRequestsQuery = `
SELECT 
    r.id,
    c.full_name AS "customerName",
    (r.audit_metadata->>'token_id') AS "tokenId",
    CASE WHEN r.status = 'PENDING' THEN 'pending' WHEN r.status = 'SUCCESS' THEN 'approved' WHEN r.status = 'REJECTED' THEN 'rejected' ELSE LOWER(r.status) END AS status,
    r.created_at AS "createdAt",
    (r.audit_metadata->>'token_denomination')::DECIMAL AS "tokenDenomination",
    (r.audit_metadata->>'number_of_tokens')::INTEGER AS "numberOfTokens",
    r.amount AS "totalValue"
FROM transactions r
JOIN users c ON c.id = r.receiver_id
WHERE r.sender_id = $1 AND r.type = 'MINT' AND (r.audit_metadata->>'is_dynamic_mint_request')::BOOLEAN = true
ORDER BY r.created_at DESC;
`;

// Inventory Summary for Merchant (both pre_minted + dynamic tokens)
export const getMerchantInventoryQuery = `
SELECT
    COALESCE(SUM(CASE WHEN status = 'available' THEN denomination ELSE 0 END), 0) AS "totalAvailableValue",
    COALESCE(COUNT(*) FILTER (WHERE status = 'available'), 0)::INT AS "totalAvailableUnits",
    COALESCE(COUNT(DISTINCT denomination) FILTER (WHERE status = 'available'), 0)::INT AS "denominationCount"
FROM tokens
WHERE owner_id = $1 AND token_type IN ('pre_minted', 'dynamic');
`;

// Denomination Breakdown — includes BOTH pre_minted and dynamic tokens
export const getDenominationBreakdownQuery = `
SELECT
    denomination,
    token_type AS "tokenType",
    COUNT(*) FILTER (WHERE status = 'available')::INT AS "availableTokens",
    COUNT(*) FILTER (WHERE status = 'used')::INT AS "usedTokens",
    COUNT(*)::INT AS "totalTokens"
FROM tokens
WHERE owner_id = $1 AND token_type IN ('pre_minted', 'dynamic')
GROUP BY denomination, token_type
ORDER BY denomination DESC, token_type ASC;
`;

// ─── Merchant Profile Queries ────────────────────────────────────────────────

export const getMerchantProfileQuery = `
SELECT 
    supermarket_name AS "businessName",
    'MER' || LPAD(id::text, 3, '0') AS "merchantId",
    COALESCE(merchant_name, full_name) AS "username",
    mobile_number AS "phoneNumber",
    email,
    address AS "businessAddress",
    profile_photo AS "profileImage"
FROM users 
WHERE id = $1 AND role IN ('merchant', 'admin');
`;

export const updateMerchantProfileQuery = `
UPDATE users
SET 
    supermarket_name = COALESCE($1, supermarket_name),
    mobile_number    = COALESCE($2, mobile_number),
    address         = COALESCE($3, address),
    updated_at      = CURRENT_TIMESTAMP
WHERE id = $4 AND role IN ('merchant', 'admin')
RETURNING id, supermarket_name AS "businessName", mobile_number AS "phoneNumber", address AS "businessAddress", email;
`;

export const updateMerchantProfilePhotoQuery = `
UPDATE users
SET profile_photo = $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2 AND role IN ('merchant', 'admin')
RETURNING profile_photo AS "profileImage";
`;

export const getNotificationPreferencesQuery = `
SELECT COALESCE(notification_preferences, '{"email": true, "sms": true, "transaction": true, "settlement": true}'::jsonb) AS preferences
FROM users
WHERE id = $1 AND role IN ('merchant', 'admin');
`;

export const updateNotificationPreferencesQuery = `
UPDATE users
SET notification_preferences = $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2 AND role IN ('merchant', 'admin')
RETURNING notification_preferences AS preferences;
`;

export const deleteMerchantProfilePhotoQuery = `
UPDATE users
SET profile_photo = NULL, updated_at = CURRENT_TIMESTAMP
WHERE id = $1 AND role = 'merchant'
RETURNING id;
`;

export const updateFuelProfileQuery = `
UPDATE users
SET 
    full_name     = COALESCE($1, full_name),
    mobile_number = COALESCE($2, mobile_number),
    shift         = COALESCE($3, shift),
    address       = COALESCE($5, address),
    updated_at    = CURRENT_TIMESTAMP
WHERE id = $4 AND role IN ('fuel', 'admin')
RETURNING id, full_name AS "fullName", email, mobile_number AS "mobileNumber", station_id, station_name, address, attendant_id, shift;
`;

export const updateTransportProfileQuery = `
UPDATE users
SET 
    full_name     = COALESCE($1, full_name),
    mobile_number = COALESCE($2, mobile_number),
    updated_at    = CURRENT_TIMESTAMP
WHERE id = $3 AND role = 'transport'
RETURNING id, full_name AS "fullName", email, mobile_number AS "mobileNumber";
`;

// ─── Admin Merchant Management Queries ────────────────────────────────────────

export const getAdminMerchantManagementStatsQuery = `
SELECT 
    COUNT(*) AS "totalMerchant",
    COUNT(*) FILTER (WHERE status = 'pending') AS "pendingApproval",
    COUNT(*) FILTER (WHERE status = 'approved') AS "approved",
    COUNT(*) FILTER (WHERE pre_mint_status = 'pending') AS "preMintPending"
FROM users
WHERE role = 'merchant';
`;

export const getAdminMerchantListV2Query = `
SELECT 
    COALESCE(merchant_id, 'MER' || LPAD(id::text, 3, '0')) AS "merchantId",
    COALESCE(business_name, supermarket_name, merchant_name) AS "businessName",
    COALESCE(full_name, merchant_name) AS "applicant",
    mobile_number AS "contact",
    TO_CHAR(created_at, 'YYYY-MM-DD') AS "date",
    status,
    CASE 
        WHEN COALESCE(pre_mint_status, 'none') != 'none' THEN '$' || COALESCE(pre_mint_amount, 0)::text
        ELSE 'Not Requested'
    END AS "preMint"
FROM users
WHERE role = 'merchant'
  AND ($1::TEXT IS NULL OR merchant_id ILIKE '%' || $1 || '%' OR business_name ILIKE '%' || $1 || '%')
  AND ($2::TEXT IS NULL OR status = $2)
  AND ($3::BOOLEAN IS NULL OR (COALESCE(pre_mint_status, 'none') != 'none') = $3)
ORDER BY id ASC;
`;

export const getAdminMerchantDetailV2Query = `
SELECT 
    COALESCE(u.merchant_id, 'MER' || LPAD(u.id::text, 3, '0')) AS "merchantId",
    COALESCE(u.business_name, u.supermarket_name, u.merchant_name) AS "businessName",
    COALESCE(u.full_name, u.merchant_name) AS "applicantName",
    u.status,
    json_build_object(
        'email', u.email,
        'phone', u.mobile_number,
        'address', u.address,
        'dateSubmitted', TO_CHAR(u.created_at, 'YYYY-MM-DD')
    ) AS "contactInformation",
    json_build_object(
        'currentTokenBalance', '$' || COALESCE(u.token_balance, 0),
        'preMintRequested', CASE COALESCE(u.pre_mint_status, 'none')
            WHEN 'none' THEN 'NO'
            WHEN 'pending' THEN 'PENDING'
            WHEN 'approved' THEN 'YES'
            ELSE 'NO'
        END
    ) AS "tokenInformation"
FROM users u
WHERE (
    u.merchant_id = $1 
    OR ('MER' || LPAD(u.id::text, 3, '0')) = $1 
    OR ('MRCH-' || LPAD(u.id::text, 4, '0')) = $1
    OR u.id = $2
  ) 
  AND u.role = 'merchant';
`;

export const updateMerchantStatusV2Query = `
UPDATE users
SET status = $1, updated_at = CURRENT_TIMESTAMP
WHERE (merchant_id = $2 OR ('MER' || LPAD(id::text, 3, '0')) = $2) AND role = 'merchant'
RETURNING *;
`;

// ─── Merchant Token Inventory Request Queries ────────────────────────────────

export const createMerchantTokenRequestsTableQuery = `
CREATE TABLE IF NOT EXISTS merchant_token_requests (
    id              SERIAL PRIMARY KEY,
    merchant_id     INTEGER NOT NULL REFERENCES users(id),
    token_type      VARCHAR(20) NOT NULL CHECK (token_type IN ('dynamic', 'pre_minted')),
    denomination    DECIMAL(15, 2) NOT NULL,
    quantity        INTEGER NOT NULL,
    total_value     DECIMAL(15, 2) NOT NULL,
    status          VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const insertMerchantTokenRequestQuery = `
INSERT INTO transactions (receiver_id, type, amount, status, audit_metadata)
VALUES ($1, 'MINT', $5, 'PENDING', jsonb_build_object(
    'is_inventory_request', true,
    'token_type', $2::TEXT,
    'denomination', $3::DECIMAL,
    'quantity', $4::INTEGER,
    'total_value', $5::DECIMAL
))
RETURNING 
    id AS "requestId",
    receiver_id AS "merchantId", 
    (audit_metadata->>'token_type') AS "tokenType", 
    (audit_metadata->>'denomination')::DECIMAL AS "denomination", 
    (audit_metadata->>'quantity')::INTEGER AS "quantity", 
    amount AS "totalValue", 
    status, 
    created_at;
`;

export const getMerchantTokenRequestsQuery = `
SELECT 
    id AS "requestId",
    (audit_metadata->>'token_type') AS "tokenType",
    CASE (audit_metadata->>'token_type')
        WHEN 'pre_minted' THEN 'Pre-Minted'
        WHEN 'dynamic'    THEN 'Dynamic'
        ELSE (audit_metadata->>'token_type')
    END AS "tokenTypeLabel",
    (audit_metadata->>'denomination')::DECIMAL AS denomination,
    (audit_metadata->>'quantity')::INTEGER AS quantity,
    amount AS "totalValue",
    CASE status
        WHEN 'PENDING'  THEN 'pending'
        WHEN 'SUCCESS'  THEN 'approved'
        WHEN 'REJECTED' THEN 'rejected'
        ELSE LOWER(status)
    END AS status,
    TO_CHAR(created_at, 'DD/MM/YYYY HH12:MI AM') AS "requestDate",
    created_at AS "createdAt"
FROM transactions
WHERE receiver_id = $1
  AND type = 'MINT'
  AND (audit_metadata->>'is_inventory_request')::BOOLEAN = true
ORDER BY created_at DESC;
`;

// All inventory requests for admin (all statuses) — used by getAllInventoryRequests
export const getAllTokenRequestsForAdminQuery = `
SELECT 
    t.id AS "requestId",
    u.full_name AS "merchantName",
    COALESCE(u.business_name, u.supermarket_name, u.merchant_name) AS "businessName",
    'MER' || LPAD(u.id::text, 3, '0') AS "merchantId",
    (t.audit_metadata->>'token_type') AS "tokenType",
    CASE (t.audit_metadata->>'token_type')
        WHEN 'pre_minted' THEN 'Pre-Minted'
        WHEN 'dynamic'    THEN 'Dynamic'
        ELSE (t.audit_metadata->>'token_type')
    END AS "tokenTypeLabel",
    (t.audit_metadata->>'denomination')::DECIMAL AS denomination,
    (t.audit_metadata->>'quantity')::INTEGER AS quantity,
    t.amount AS "totalValue",
    CASE t.status
        WHEN 'PENDING'  THEN 'pending'
        WHEN 'SUCCESS'  THEN 'approved'
        WHEN 'REJECTED' THEN 'rejected'
        ELSE LOWER(t.status)
    END AS status,
    TO_CHAR(t.created_at, 'DD/MM/YYYY HH12:MI AM') AS "requestDate",
    t.created_at AS "createdAt"
FROM transactions t
JOIN users u ON u.id = t.receiver_id
WHERE t.type = 'MINT'
  AND (t.audit_metadata->>'is_inventory_request')::BOOLEAN = true
ORDER BY t.created_at DESC;
`;

// Pending-only inventory requests for admin
export const getPendingTokenRequestsForAdminQuery = `
SELECT 
    t.id AS "requestId",
    u.full_name AS "merchantName",
    COALESCE(u.business_name, u.supermarket_name, u.merchant_name) AS "businessName",
    'MER' || LPAD(u.id::text, 3, '0') AS "merchantId",
    (t.audit_metadata->>'token_type') AS "tokenType",
    CASE (t.audit_metadata->>'token_type')
        WHEN 'pre_minted' THEN 'Pre-Minted'
        WHEN 'dynamic'    THEN 'Dynamic'
        ELSE (t.audit_metadata->>'token_type')
    END AS "tokenTypeLabel",
    (t.audit_metadata->>'denomination')::DECIMAL AS denomination,
    (t.audit_metadata->>'quantity')::INTEGER AS quantity,
    t.amount AS "totalValue",
    'pending' AS status,
    TO_CHAR(t.created_at, 'DD/MM/YYYY HH12:MI AM') AS "requestDate",
    t.created_at AS "createdAt"
FROM transactions t
JOIN users u ON u.id = t.receiver_id
WHERE t.status = 'PENDING'
  AND t.type = 'MINT'
  AND (t.audit_metadata->>'is_inventory_request')::BOOLEAN = true
ORDER BY t.created_at DESC;
`;

export const updateMerchantTokenRequestStatusQuery = `
UPDATE transactions
SET status = CASE WHEN $1 = 'approved' THEN 'SUCCESS' WHEN $1 = 'rejected' THEN 'REJECTED' ELSE $1 END
WHERE id = $2
RETURNING 
    id AS "requestId",
    receiver_id AS "merchantId", 
    (audit_metadata->>'token_type') AS "tokenType", 
    (audit_metadata->>'denomination')::DECIMAL AS "denomination", 
    (audit_metadata->>'quantity')::INTEGER AS "quantity", 
    amount AS "totalValue", 
    status;
`;

export const getMerchantTokenRequestByIdQuery = `
SELECT 
    id AS "requestId",
    receiver_id AS "merchantId", 
    (audit_metadata->>'token_type') AS "tokenType", 
    (audit_metadata->>'denomination')::DECIMAL AS "denomination", 
    (audit_metadata->>'quantity')::INTEGER AS "quantity", 
    amount AS "totalValue", 
    status,
    created_at
FROM transactions 
WHERE id = $1;
`;

// Upsert Inventory for Merchant (No-op legacy query placeholder)
export const upsertMerchantInventoryQuery = `
SELECT $1::TEXT, $2::TEXT, $3::DECIMAL, $4::INTEGER, $5::INTEGER WHERE 1=0;
`;

// Insert individual tokens
export const insertIndividualTokenQuery = `
INSERT INTO tokens (token_uid, denomination, owner_id, token_type, status)
VALUES ($1, $2, $3, 'pre_minted', 'available')
RETURNING id, token_uid, denomination, owner_id AS merchant_id, status, created_at;
`;

// Get available individual tokens for merchant
export const getAvailableIndividualTokensQuery = `
SELECT 
    token_uid AS "tokenUid", 
    denomination, 
    status,
    TO_CHAR(created_at, 'YYYY-MM-DD') AS "dateGenerated"
FROM tokens
WHERE owner_id = $1 AND token_type = 'pre_minted' AND status = 'available'
ORDER BY denomination DESC, created_at ASC;
`;

// Mark individual token as used
export const markTokenAsUsedQuery = `
UPDATE tokens
SET status = 'used', updated_at = CURRENT_TIMESTAMP
WHERE token_uid = $1 AND owner_id = $2 AND token_type = 'pre_minted' AND status = 'available'
RETURNING *;
`;

// ─── Customer Dashboard Queries ─────────────────────────────────────────────

export const getCustomerDashboardStatsQuery = `
SELECT 
    COALESCE(token_balance, 0) AS "totalTokenBalance",
    (SELECT COALESCE(COUNT(*), 0) FROM tokens WHERE owner_id = $1 AND status = 'active') AS "activeTokenCount",
    (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE sender_id = $1 AND type IN ('DEBIT', 'TRANSFERRED', 'REDEEM', 'P2P_TRANSFER') AND status = 'SUCCESS') AS "totalSpent",
    (SELECT COUNT(*) FROM transactions WHERE sender_id = $1 AND type IN ('DEBIT', 'TRANSFERRED', 'REDEEM', 'P2P_TRANSFER') AND status = 'SUCCESS') AS "tokensUsed"
FROM users
WHERE id = $1;
`;

export const getCustomerRecentTransactionsQuery = `
WITH all_tx AS (
    -- 1. Tokens from Merchants (Minting)
    SELECT 
        'Received' AS "type",
        COALESCE(u.business_name, u.supermarket_name, u.merchant_name, u.full_name, 'Merchant') AS "otherParty",
        t.amount AS "amount",
        t.created_at AS "timestamp"
    FROM transactions t
    JOIN users u ON u.id = t.sender_id
    WHERE t.receiver_id = $1 AND t.type = 'MINT' AND (t.audit_metadata->>'is_inventory_request') IS NULL AND t.status = 'SUCCESS'

    UNION ALL

    -- 2. Tokens spent at Fuel Stations or Transport (Redeemed)
    SELECT 
        'Redeemed' AS "type",
        CASE 
            WHEN tj.id IS NOT NULL THEN 'Transport'
            WHEN u_rec.role = 'transport' THEN 'Transport'
            WHEN u_rec.role = 'merchant' THEN COALESCE(u_rec.business_name, u_rec.supermarket_name, u_rec.merchant_name, u_rec.full_name, 'Merchant')
            ELSE 'Fuel Station'
        END AS "otherParty",
        t.amount AS "amount",
        t.created_at AS "timestamp"
    FROM transactions t
    LEFT JOIN journeys tj ON tj.transaction_id = t.id
    LEFT JOIN users u_rec ON t.receiver_id = u_rec.id
    WHERE t.sender_id = $1 AND t.type IN ('REDEEM', 'DEBIT') AND t.status = 'SUCCESS'

    UNION ALL

    -- 3. P2P Received from other customers
    SELECT 
        'Received (P2P)' AS "type",
        COALESCE(u.full_name, 'Another Customer') AS "otherParty",
        t.amount AS "amount",
        t.created_at AS "timestamp"
    FROM transactions t
    JOIN users u ON u.id = t.sender_id
    WHERE t.receiver_id = $1 AND t.type IN ('P2P_TRANSFER', 'RECEIVED') AND t.status = 'SUCCESS'

    UNION ALL

    -- 4. P2P Transferred to other customers
    SELECT 
        'Transferred' AS "type",
        COALESCE(u.full_name, 'Another Customer') AS "otherParty",
        t.amount AS "amount",
        t.created_at AS "timestamp"
    FROM transactions t
    JOIN users u ON u.id = t.receiver_id
    WHERE t.sender_id = $1 AND t.type IN ('P2P_TRANSFER', 'TRANSFERRED') AND t.status = 'SUCCESS'
)
SELECT 
    "type",
    "otherParty",
    "amount",
    "timestamp",
    TO_CHAR("timestamp", 'YYYY-MM-DD HH12:MI AM') AS "formattedTime"
FROM all_tx
ORDER BY "timestamp" DESC
LIMIT 10;
`;

// ─── Admin Dashboard Summary Queries ────────────────────────────────────────

export const getAdminGlobalStatsQuery = `
SELECT 
    (SELECT COUNT(*) FROM users WHERE role IN ('customer', 'merchant')) AS "activeUsers",
    (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE status = 'SUCCESS') AS "totalTransactions",
    (
        SELECT COUNT(*) FROM users WHERE role = 'merchant' AND status = 'pending'
    ) + (
        SELECT COUNT(*) FROM transactions WHERE type = 'MINT' AND (audit_metadata->>'is_inventory_request')::BOOLEAN = true AND status = 'PENDING'
    ) AS "pendingApprovals"
`;

export const getAdminRecentMerchantsQuery = `
SELECT 
    'MER' || LPAD(id::text, 3, '0') AS "merchantId",
    COALESCE(business_name, supermarket_name, merchant_name) AS "businessName",
    full_name AS "ownerName",
    mobile_number AS "phone",
    status,
    TO_CHAR(created_at, 'YYYY-MM-DD') AS "date"
FROM users
WHERE role = 'merchant'
ORDER BY created_at DESC
LIMIT 5;
`;

export const getAdminRecentFuelStationsQuery = `
SELECT 
    station_id AS "stationId",
    station_name AS "stationName",
    city,
    pumps,
    fuel_capacity AS "capacity",
    status
FROM fuel_stations
ORDER BY created_at DESC
LIMIT 5;
`;

// ─── Token Management Dashboard SQL Queries ───
export const createIssuedTokensTableQuery = `
CREATE TABLE IF NOT EXISTS issued_tokens (
    id SERIAL PRIMARY KEY,
    token_id VARCHAR(20) UNIQUE NOT NULL,
    token_uid VARCHAR(100) UNIQUE NOT NULL,
    owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quantity DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Lost/Stolen', 'Burned')),
    issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
    expiry_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '1 year'),
    last_transaction TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const createTokenIncidentsTableQuery = `
CREATE TABLE IF NOT EXISTS token_incidents (
    id SERIAL PRIMARY KEY,
    token_id VARCHAR(20) NOT NULL REFERENCES issued_tokens(token_id) ON DELETE CASCADE,
    incident_type VARCHAR(10) NOT NULL CHECK (incident_type IN ('Lost', 'Stolen')),
    date_reported DATE NOT NULL DEFAULT CURRENT_DATE,
    location VARCHAR(255),
    description TEXT,
    reported_by VARCHAR(100) DEFAULT 'Admin User',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const createTokenBurnsTableQuery = `
CREATE TABLE IF NOT EXISTS token_burns (
    id SERIAL PRIMARY KEY,
    token_id VARCHAR(20) NOT NULL REFERENCES issued_tokens(token_id) ON DELETE CASCADE,
    quantity DECIMAL(15, 2) NOT NULL,
    reason VARCHAR(50) NOT NULL CHECK (reason IN (
        'Fraudulent Activity', 'Damaged/Defective', 'Duplicate Token', 
        'Expired Token', 'System Maintenance', 'Other Reason'
    )),
    burn_date DATE NOT NULL DEFAULT CURRENT_DATE,
    description TEXT,
    burned_by VARCHAR(100) DEFAULT 'Admin User',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const createTokenTransfersTableQuery = `
CREATE TABLE IF NOT EXISTS token_transfers (
    id SERIAL PRIMARY KEY,
    token_id VARCHAR(20) NOT NULL REFERENCES issued_tokens(token_id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id),
    receiver_id INTEGER NOT NULL REFERENCES users(id),
    quantity DECIMAL(15, 2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const getAdminTokensDashboardStatsQuery = `
SELECT 
    COUNT(*)::INT AS "totalTokens",
    COUNT(*) FILTER (WHERE status IN ('active', 'available'))::INT AS "activeTokens",
    COUNT(*) FILTER (WHERE status = 'lost')::INT AS "lostStolenTokens",
    COUNT(*) FILTER (WHERE status = 'used' OR status = 'redeemed')::INT AS "redeemedTokens",
    COALESCE(SUM(denomination) FILTER (WHERE status != 'burnt' AND status != 'used'), 0)::NUMERIC AS "totalValue",
    COUNT(*) FILTER (WHERE EXTRACT(MONTH FROM created_at) = EXTRACT(MONTH FROM CURRENT_DATE) AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE))::INT AS "issuedThisMonth"
FROM tokens;
`;

export const getAdminTokensListQuery = `
SELECT 
    'TO' || t.owner_id || RIGHT(t.id::text, 4) AS "tokenId",
    t.token_uid AS "tokenUid",
    u.full_name AS "ownerName",
    INITCAP(u.role) AS "ownerType",
    t.denomination AS "quantity",
    CASE 
        WHEN t.status = 'active' THEN 'Active'
        WHEN t.status = 'lost' THEN 'Lost/Stolen'
        WHEN t.status = 'burnt' THEN 'Burned'
        WHEN t.status = 'used' THEN 'Redeemed'
        ELSE INITCAP(t.status)
    END AS "status",
    INITCAP(REPLACE(t.token_type, '_', ' ')) AS "tokenCategory",
    TO_CHAR(t.created_at, 'YYYY-MM-DD') AS "issueDate",
    TO_CHAR(COALESCE(t.expiry_date, t.created_at + INTERVAL '1 year'), 'YYYY-MM-DD') AS "expiryDate",
    TO_CHAR(t.updated_at, 'YYYY-MM-DD HH24:MI') AS "lastTransaction",
    (
        SELECT COALESCE(u_issuer.business_name, u_issuer.full_name)
        FROM transactions tr
        JOIN users u_issuer ON tr.sender_id = u_issuer.id
        WHERE tr.audit_metadata->>'token_id' ILIKE '%' || t.token_uid || '%'
          AND tr.type NOT IN ('REDEEM', 'BURN')
        ORDER BY tr.created_at ASC LIMIT 1
    ) AS "issuedBy",
    (
        SELECT COALESCE(u_redeem.station_name, u_redeem.full_name)
        FROM transactions tr
        JOIN users u_redeem ON tr.receiver_id = u_redeem.id
        WHERE tr.audit_metadata->>'token_id' ILIKE '%' || t.token_uid || '%'
          AND tr.type = 'REDEEM'
        ORDER BY tr.created_at DESC LIMIT 1
    ) AS "usedAt"
FROM tokens t
JOIN users u ON u.id = t.owner_id
WHERE ($1::TEXT IS NULL OR ('TO' || t.owner_id || RIGHT(t.id::text, 4)) ILIKE $1 OR t.token_uid ILIKE $1 OR u.full_name ILIKE $1)
  AND ($2::TEXT IS NULL OR u.role = $2)
  AND ($3::TEXT IS NULL OR 
       (LOWER($3) IN ('available') AND t.status = 'available') OR
       (LOWER($3) IN ('active') AND t.status = 'active') OR 
       (LOWER($3) IN ('lost', 'stolen', 'lost/stolen') AND t.status = 'lost') OR 
       (LOWER($3) IN ('burnt', 'burned') AND t.status = 'burnt') OR
       (LOWER($3) IN ('used', 'redeemed') AND t.status = 'used')
      )
ORDER BY t.created_at DESC;
`;

export const getAdminTokenDetailsQuery = `
SELECT 
    'TO' || t.owner_id || RIGHT(t.id::text, 4) AS "tokenId",
    t.token_uid AS "tokenUid",
    u.full_name AS "owner",
    INITCAP(u.role) AS "ownerType",
    t.denomination AS "currentBalance",
    CASE 
        WHEN t.status = 'active' THEN 'Active'
        WHEN t.status = 'lost' THEN 'Lost/Stolen'
        WHEN t.status = 'burnt' THEN 'Burned'
        ELSE INITCAP(t.status)
    END AS "status",
    (
        SELECT COUNT(*)::INT 
        FROM transactions 
        WHERE sender_id = t.owner_id OR receiver_id = t.owner_id
    ) AS "totalTransactions",
    COALESCE(u.token_uid, '0x' || MD5(u.id::text || u.email)) AS "walletAddress",
    COALESCE(TO_CHAR(t.updated_at, 'YYYY-MM-DD HH24:MI'), 'Never') AS "lastRedemption",
    COALESCE(TO_CHAR(t.updated_at, 'YYYY-MM-DD HH24:MI'), 'Never') AS "lastTxn",
    'System Admin' AS "createdBy"
FROM tokens t
JOIN users u ON u.id = t.owner_id
WHERE ('TO' || t.owner_id || RIGHT(t.id::text, 4)) = $1 OR t.token_uid = $1;
`;

// ─── Admin Transactions & Compliance Queries ───
export const createGlobalTransactionAuditsTableQuery = `
CREATE TABLE IF NOT EXISTS global_transaction_audits (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER UNIQUE NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    tx_hash VARCHAR(100) NOT NULL,
    location VARCHAR(100) DEFAULT 'Los Angeles, CA',
    device_type VARCHAR(100) DEFAULT 'iOS Mobile App',
    ip_address VARCHAR(100) DEFAULT '192.168.1.101',
    network_fee VARCHAR(50) DEFAULT '0.005 ETH',
    block_number VARCHAR(50) DEFAULT '18442109',
    audit_trail JSONB,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const createComplianceReportsTableQuery = `
CREATE TABLE IF NOT EXISTS compliance_reports (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    reason VARCHAR(255) NOT NULL,
    severity_level VARCHAR(50) NOT NULL,
    detailed_description TEXT,
    freeze_account BOOLEAN DEFAULT FALSE,
    notify_user BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const getAdminTransactionsDashboardStatsQuery = `
SELECT 
    COUNT(*)::INT AS "totalTransactions",
    COUNT(*) FILTER (WHERE status = 'SUCCESS')::INT AS "completed",
    COUNT(*) FILTER (WHERE status = 'FAILED')::INT AS "flagged", -- Map Failed status as flagged/failed review for display
    COUNT(*) FILTER (WHERE status = 'PENDING')::INT AS "pendingReview",
    COALESCE(SUM(amount), 0)::NUMERIC AS "totalVolume"
FROM transactions;
`;

export const getAdminTransactionsListQuery = `
SELECT 
    'TXN' || LPAD(t.id::text, 3, '0') AS "transactionId",
    t.id AS "rawId",
    TO_CHAR(t.created_at, 'YYYY-MM-DD HH24:MI:SS') AS "timestamp",
    u_from.full_name AS "from",
    COALESCE(u_to.full_name, 'Downtown Fuels') AS "to",
    CASE 
        WHEN t.type = 'DEBIT' THEN 'Redemption'
        ELSE 'Transfer'
    END AS "type",
    t.amount AS "amount",
    CASE 
        WHEN t.status = 'SUCCESS' THEN 'Active'
        WHEN t.status = 'FAILED' THEN 'Failed'
        ELSE 'Pending'
    END AS "status",
    COALESCE(gta.description, 'Token transaction executed') AS "description"
FROM transactions t
JOIN users u_from ON u_from.id = t.sender_id
LEFT JOIN users u_to ON u_to.id = t.receiver_id
LEFT JOIN global_transaction_audits gta ON gta.transaction_id = t.id
WHERE ($1::TEXT IS NULL OR ('TXN' || LPAD(t.id::text, 3, '0')) ILIKE $1 OR u_from.full_name ILIKE $1 OR u_to.full_name ILIKE $1)
  AND ($2::TEXT IS NULL OR (CASE WHEN t.type = 'DEBIT' THEN 'Redemption' ELSE 'Transfer' END) = $2)
  AND ($3::TEXT IS NULL OR (CASE WHEN t.status = 'SUCCESS' THEN 'Active' WHEN t.status = 'FAILED' THEN 'Failed' ELSE 'Pending' END) = $3)
ORDER BY t.created_at DESC;
`;

export const getAdminTransactionDetailsQuery = `
SELECT 
    'TXN' || LPAD(t.id::text, 3, '0') AS "transactionId",
    t.id AS "rawId",
    t.status AS "transactionStatus",
    t.amount AS "amount",
    u_from.full_name AS "senderName",
    COALESCE(u_from.customer_id, 'CUST-' || LPAD(u_from.id::text, 4, '0')) AS "senderId",
    COALESCE(u_to.full_name, 'Downtown Fuels') AS "recipientName",
    COALESCE(u_to.merchant_id, 'MRCH-' || LPAD(COALESCE(u_to.id, 99)::text, 4, '0')) AS "recipientId",
    COALESCE(gta.tx_hash, '0x7a9f3bc2b9c02d1844bca3b844bc454e4438f156') AS "txHash",
    COALESCE(gta.location, 'Los Angeles, CA') AS "location",
    COALESCE(gta.device_type, 'iOS Mobile App') AS "deviceType",
    COALESCE(gta.ip_address, '192.168.1.101') AS "ipAddress",
    CASE 
        WHEN t.type = 'DEBIT' THEN 'Redemption'
        ELSE 'Transfer'
    END AS "transactionType",
    TO_CHAR(t.created_at, 'Mon DD, YYYY HH24:MI:SS') AS "timestampFormatted",
    COALESCE(gta.network_fee, '0.005 ETH') AS "networkFee",
    COALESCE(gta.block_number, '18,442,109') AS "blockNumber",
    COALESCE(gta.audit_trail, '[
        {"title": "Transaction completed", "time": "14:32:20"},
        {"title": "Payment authorized", "time": "14:32:18"},
        {"title": "Security check passed", "time": "14:32:17"},
        {"title": "Transaction initiated", "time": "14:32:15"}
    ]'::jsonb) AS "auditTrail",
    COALESCE(gta.description, 'Token redemption at fuel station. Customer utilized loyalty tokens for purchase.') AS "notes"
FROM transactions t
JOIN users u_from ON u_from.id = t.sender_id
LEFT JOIN users u_to ON u_to.id = t.receiver_id
LEFT JOIN global_transaction_audits gta ON gta.transaction_id = t.id
WHERE t.id = NULLIF(REGEXP_REPLACE($1::text, '[^0-9]', '', 'g'), '')::int OR ('TXN' || LPAD(t.id::text, 3, '0')) = $1::text;
`;

export const insertComplianceReportQuery = `
INSERT INTO compliance_reports (transaction_id, reason, severity_level, detailed_description, freeze_account, notify_user)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING *;
`;

export const flagTransactionQuery = `
UPDATE transactions
SET status = $1
WHERE id = NULLIF(REGEXP_REPLACE($2::text, '[^0-9]', '', 'g'), '')::int OR ('TXN' || LPAD(id::text, 3, '0')) = $2::text
RETURNING *;
`;

export const freezeUserAccountQuery = `
UPDATE users
SET status = 'suspended', verification_status = 'rejected'
WHERE id = (SELECT sender_id FROM transactions WHERE id = NULLIF(REGEXP_REPLACE($1::text, '[^0-9]', '', 'g'), '')::int OR ('TXN' || LPAD(id::text, 3, '0')) = $1::text)
RETURNING *;
`;

export const getPendingWebAccessRequestsQuery = `
SELECT 
    id AS "internalId",
    merchant_id AS "merchantId", 
    full_name AS "merchantName", 
    business_name AS "businessName", 
    email,
    mobile_number AS "contact",
    web_access_status AS "webAccessStatus",
    TO_CHAR(updated_at, 'YYYY-MM-DD HH12:MI AM') AS "requestedAt"
FROM users
WHERE role = 'merchant' AND web_access_status = 'pending'
ORDER BY updated_at DESC;
`;

export const updateAdminWebAccessRequestStatusQuery = `
UPDATE users
SET web_access_status = $2, updated_at = CURRENT_TIMESTAMP
WHERE id = $1 AND role = 'merchant'
RETURNING 
    id,
    full_name,
    business_name,
    email,
    mobile_number,
    role,
    web_access_status AS "webAccessStatus",
    created_at AS "createdAt",
    updated_at AS "updatedAt";
`;

// ─── Dynamic Token Mint Requests Approval Flow ───
export const createDynamicTokenMintRequestsTableQuery = `
-- Deprecated: dynamic_token_mint_requests table is no longer used
SELECT 1;
`;

export const insertDynamicTokenMintRequestQuery = `
INSERT INTO transactions (sender_id, receiver_id, type, amount, status, audit_metadata)
VALUES ($1, $2, 'MINT', $5, 'PENDING', jsonb_build_object(
    'is_dynamic_mint_request', true,
    'token_id', $6::TEXT,
    'token_denomination', $3::DECIMAL,
    'number_of_tokens', $4::INTEGER
))
RETURNING 
    id, 
    sender_id AS merchant_id, 
    receiver_id AS customer_id, 
    (audit_metadata->>'token_denomination')::DECIMAL AS token_denomination, 
    (audit_metadata->>'number_of_tokens')::INTEGER AS number_of_tokens, 
    amount AS total_value, 
    (audit_metadata->>'token_id') AS token_id, 
    status, 
    created_at, 
    created_at AS updated_at;
`;

export const getPendingDynamicTokenMintRequestsQuery = `
SELECT 
    r.id,
    r.sender_id AS "merchantId",
    r.receiver_id AS "customerId",
    COALESCE(m.business_name, m.supermarket_name, m.merchant_name, m.full_name) AS "merchantName",
    'MER' || LPAD(m.id::text, 3, '0') AS "formattedMerchantId",
    c.full_name AS "customerName",
    'CUS' || LPAD(c.id::text, 3, '0') AS "formattedCustomerId",
    COALESCE(r.audit_metadata->>'token_denomination', r.audit_metadata->>'denomination')::DECIMAL AS "tokenDenomination",
    (r.audit_metadata->>'number_of_tokens')::INTEGER AS "numberOfTokens",
    r.amount AS "totalValue",
    (r.audit_metadata->>'token_id') AS "tokenId",
    CASE WHEN r.status = 'PENDING' THEN 'pending' WHEN r.status = 'SUCCESS' THEN 'approved' WHEN r.status = 'REJECTED' THEN 'rejected' ELSE LOWER(r.status) END AS status,
    TO_CHAR(r.created_at, 'YYYY-MM-DD HH12:MI AM') AS "requestedAt"
FROM transactions r
JOIN users m ON m.id = r.sender_id
JOIN users c ON c.id = r.receiver_id
WHERE r.status = 'PENDING' AND r.type = 'MINT' AND (r.audit_metadata->>'is_dynamic_mint_request')::BOOLEAN = true
ORDER BY r.created_at DESC;
`;

export const getDynamicTokenMintRequestByIdQuery = `
SELECT 
    id, 
    sender_id AS merchant_id, 
    receiver_id AS customer_id, 
    COALESCE(audit_metadata->>'token_denomination', audit_metadata->>'denomination')::DECIMAL AS token_denomination, 
    (audit_metadata->>'number_of_tokens')::INTEGER AS number_of_tokens, 
    amount AS total_value, 
    (audit_metadata->>'token_id') AS token_id, 
    CASE WHEN status = 'PENDING' THEN 'pending' WHEN status = 'SUCCESS' THEN 'approved' WHEN status = 'REJECTED' THEN 'rejected' ELSE LOWER(status) END AS status,
    created_at,
    created_at AS updated_at
FROM transactions 
WHERE id = $1;
`;

export const updateDynamicTokenMintRequestStatusQuery = `
UPDATE transactions
SET status = CASE WHEN $2 = 'approved' THEN 'SUCCESS' WHEN $2 = 'rejected' THEN 'REJECTED' ELSE $2 END
WHERE id = $1
RETURNING 
    id, 
    sender_id AS merchant_id, 
    receiver_id AS customer_id, 
    COALESCE(audit_metadata->>'token_denomination', audit_metadata->>'denomination')::DECIMAL AS token_denomination, 
    (audit_metadata->>'number_of_tokens')::INTEGER AS number_of_tokens, 
    amount AS total_value, 
    (audit_metadata->>'token_id') AS token_id, 
    status,
    created_at,
    created_at AS updated_at;
`;

export const insertNotificationQuery = `
INSERT INTO system_utilities (utility_type, reference_id, title, content, metadata)
VALUES ('notification', $1, $2, $3, jsonb_build_object('type', $4::TEXT, 'is_read', false))
RETURNING 
    id, 
    reference_id AS merchant_id, 
    title, 
    content AS message, 
    metadata->>'type' AS notification_type, 
    COALESCE((metadata->>'is_read')::boolean, false) AS is_read, 
    created_at;
`;

export const getCustomerNotificationsQuery = `
SELECT 
    id,
    title,
    content AS message,
    metadata->>'type' AS "notificationType",
    COALESCE((metadata->>'is_read')::boolean, false) AS "isRead",
    created_at AS "createdAt"
FROM system_utilities
WHERE reference_id = $1 AND utility_type = 'notification'
ORDER BY created_at DESC;
`;

export const getCustomerAllTransactionsQuery = `
WITH all_tx AS (
    -- 1. Tokens from Merchants (Minting - received by customer)
    SELECT 
        'Received' AS "type",
        COALESCE(u.business_name, u.supermarket_name, u.merchant_name, u.full_name, 'Merchant') AS "name",
        t.amount AS "amount",
        t.created_at AS "timestamp",
        u.id AS "sender_id",
        COALESCE(u.business_name, u.supermarket_name, u.merchant_name, u.full_name, 'Merchant') AS "sender_name",
        $1 AS "receiver_id",
        'You' AS "receiver_name"
    FROM transactions t
    JOIN users u ON u.id = t.sender_id
    WHERE t.receiver_id = $1 
      AND t.type = 'MINT' 
      AND t.status = 'SUCCESS'
      AND (t.audit_metadata->>'is_inventory_request') IS NULL

    UNION ALL

    -- 2. Tokens spent at Fuel Stations or Transport (Redeemed/Debit)
    SELECT 
        'Redeemed' AS "type",
        CASE 
            WHEN j.id IS NOT NULL THEN 'Transport'
            WHEN u_rec.role = 'transport' THEN 'Transport'
            WHEN u_rec.role = 'merchant' THEN COALESCE(u_rec.business_name, u_rec.supermarket_name, u_rec.merchant_name, u_rec.full_name, 'Merchant')
            ELSE 'Fuel Station'
        END AS "name",
        t.amount AS "amount",
        t.created_at AS "timestamp",
        $1 AS "sender_id",
        'You' AS "sender_name",
        u_rec.id AS "receiver_id",
        CASE 
            WHEN j.id IS NOT NULL THEN 'Transport'
            WHEN u_rec.role = 'transport' THEN 'Transport'
            WHEN u_rec.role = 'merchant' THEN COALESCE(u_rec.business_name, u_rec.supermarket_name, u_rec.merchant_name, u_rec.full_name, 'Merchant')
            ELSE 'Fuel Station'
        END AS "receiver_name"
    FROM transactions t
    LEFT JOIN journeys j ON j.transaction_id = t.id
    LEFT JOIN users u_rec ON t.receiver_id = u_rec.id
    WHERE t.sender_id = $1 AND t.type IN ('REDEEM', 'DEBIT') AND t.status = 'SUCCESS'

    UNION ALL

    -- 3. P2P Received from other customers
    SELECT 
        'Received (P2P)' AS "type",
        COALESCE(u.full_name, 'Another Customer') AS "name",
        t.amount AS "amount",
        t.created_at AS "timestamp",
        u.id AS "sender_id",
        COALESCE(u.full_name, 'Another Customer') AS "sender_name",
        $1 AS "receiver_id",
        'You' AS "receiver_name"
    FROM transactions t
    JOIN users u ON u.id = t.sender_id
    WHERE t.receiver_id = $1 AND t.type = 'P2P_TRANSFER' AND t.status = 'SUCCESS'

    UNION ALL

    -- 4. P2P Transferred to other customers
    SELECT 
        'Transferred' AS "type",
        COALESCE(u.full_name, 'Another Customer') AS "name",
        t.amount AS "amount",
        t.created_at AS "timestamp",
        $1 AS "sender_id",
        'You' AS "sender_name",
        u.id AS "receiver_id",
        COALESCE(u.full_name, 'Another Customer') AS "receiver_name"
    FROM transactions t
    JOIN users u ON u.id = t.receiver_id
    WHERE t.sender_id = $1 AND t.type = 'P2P_TRANSFER' AND t.status = 'SUCCESS'
)
SELECT 
    "type",
    "name",
    "amount",
    "timestamp",
    "sender_id",
    "sender_name",
    "receiver_id",
    "receiver_name"
FROM all_tx
ORDER BY "timestamp" DESC
LIMIT 100;
`;

// ── Merchant Transactions ──────────────────────────────────────────────────
export const getMerchantTransactionsStatsQuery = `
SELECT 
    COUNT(*) AS "totalTransactions",
    COUNT(*) FILTER (WHERE status = 'SUCCESS') AS "completedCount",
    COUNT(*) FILTER (WHERE status = 'PENDING') AS "pendingCount"
FROM transactions 
WHERE sender_id = $1 OR receiver_id = $1;
`;

// Dynamic query builder will be used in model for list
export const getMerchantTransactionsListBaseQuery = `
SELECT 
    t.id AS "transactionId",
    CASE 
        WHEN t.type = 'MINT' AND t.receiver_id = $1 THEN 'New Mint Token'
        WHEN t.type = 'REDEEM' AND t.receiver_id = $1 THEN 'Token Redeemed'
        WHEN t.type = 'TRANSFER' THEN 'Token Transfer'
        ELSE t.type 
    END AS "type",
    t.amount,
    CASE t.status
        WHEN 'SUCCESS' THEN 'completed'
        WHEN 'PENDING' THEN 'pending'
        WHEN 'REJECTED' THEN 'rejected'
        ELSE LOWER(t.status)
    END AS "status",
    t.created_at AS "createdAt",
    COALESCE(u_sender.full_name, u_sender.business_name) AS "senderName",
    COALESCE(u_receiver.full_name, u_receiver.business_name) AS "receiverName"
FROM transactions t
LEFT JOIN users u_sender ON t.sender_id = u_sender.id
LEFT JOIN users u_receiver ON t.receiver_id = u_receiver.id
WHERE t.sender_id = $1 OR t.receiver_id = $1
`;
