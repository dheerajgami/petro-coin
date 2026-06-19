// ─── Merchant Notification Queries (Mapped to system_utilities) ────────────────

export const createNotificationsTableQuery = `
-- Deprecated: notifications table is no longer used
SELECT 1;
`;

export const getMerchantNotificationsQuery = `
SELECT 
    id,
    title, 
    content AS message, 
    metadata->>'type' AS "notificationType", 
    COALESCE((metadata->>'is_read')::boolean, false) AS "is_read",
    COALESCE((metadata->>'is_read')::boolean, false) AS "isRead",
    created_at AS "created_at",
    created_at AS "createdAt",
    TO_CHAR(created_at, 'HH12:MI AM') AS "time",
    CASE 
        WHEN created_at > NOW() - INTERVAL '24 hours' THEN 'Today'
        WHEN created_at > NOW() - INTERVAL '48 hours' THEN 'Yesterday'
        ELSE TO_CHAR(created_at, 'DD/MM/YYYY')
    END AS "date"
FROM system_utilities
WHERE reference_id = $1 AND utility_type = 'notification'
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;
`;

// Get live transaction-based notifications for merchant (from actual activity)
export const getLiveTransactionNotificationsQuery = `
WITH live_notifications AS (
    -- Token Minting Notifications
    SELECT 
        'TXN_' || t.id::text AS "sourceId",
        'Token Mint Successful' AS "title",
        '$' || COALESCE(t.audit_metadata->>'denomination', t.amount::text) || ' x ' || COALESCE(t.audit_metadata->>'quantity', '1') || ' token(s) minted for Customer CUS' || LPAD(c.id::text, 3, '0') AS "message",
        'token_minted' AS "notificationType",
        t.created_at AS "createdAt",
        TRUE AS "isRead"
    FROM transactions t
    JOIN users c ON c.id = t.receiver_id
    WHERE t.sender_id = $1
      AND t.type = 'MINT'
      AND t.status = 'SUCCESS'
      AND (t.audit_metadata->>'is_inventory_request') IS NULL
      AND (t.audit_metadata->>'is_dynamic_mint_request') IS NULL

    UNION ALL

    -- Dynamic Token Mint Requests (Approved)
    SELECT 
        'DYN_' || t.id::text AS "sourceId",
        'Token Mint Approved' AS "title",
        'Your $' || COALESCE(t.audit_metadata->>'denomination', t.amount::text) || ' denomination request for ' || COALESCE(t.audit_metadata->>'quantity', '1') || ' token(s) has been approved by DFS.' AS "message",
        'mint_approved' AS "notificationType",
        t.created_at AS "createdAt",
        TRUE AS "isRead"
    FROM transactions t
    WHERE t.receiver_id = $1 
      AND t.type = 'MINT' 
      AND t.status = 'SUCCESS'
      AND (t.audit_metadata->>'is_dynamic_mint_request')::boolean = true

    UNION ALL

    -- Dynamic Token Mint Requests (Rejected)
    SELECT 
        'DYN_REJ_' || t.id::text AS "sourceId",
        'Token Mint Request Rejected' AS "title",
        'Your dynamic token minting request for ' || COALESCE(t.audit_metadata->>'quantity', '1') || ' token(s) has been rejected.' AS "message",
        'mint_rejected' AS "notificationType",
        t.created_at AS "createdAt",
        TRUE AS "isRead"
    FROM transactions t
    WHERE t.receiver_id = $1 
      AND t.type = 'MINT' 
      AND t.status = 'REJECTED'
      AND (t.audit_metadata->>'is_dynamic_mint_request')::boolean = true

    UNION ALL

    -- Settlement Completed/Pending
    SELECT 
        'SET_' || s.id::text AS "sourceId",
        CASE s.status
            WHEN 'completed' THEN 'Settlement Completed'
            WHEN 'pending' THEN 'Settlement Pending'
            ELSE 'Settlement Update'
        END AS "title",
        CASE s.status
            WHEN 'completed' THEN 'Today''s settlement of $' || s.net_payout || ' has been successfully processed to your registered bank account.'
            WHEN 'pending' THEN 'Your settlement of $' || s.net_payout || ' is under review and will be processed shortly.'
            ELSE 'Settlement status updated to ' || s.status
        END AS "message",
        'settlement_' || s.status AS "notificationType",
        s.created_at AS "createdAt",
        TRUE AS "isRead"
    FROM settlements s
    WHERE s.entity_id = $1 AND s.entity_type = 'merchant'
)
SELECT 
    "sourceId",
    "title",
    "message",
    "notificationType",
    "isRead",
    "isRead" AS "is_read",
    "createdAt",
    "createdAt" AS "created_at",
    TO_CHAR("createdAt", 'HH12:MI AM') AS "time",
    CASE 
        WHEN "createdAt" > NOW() - INTERVAL '24 hours' THEN 'Today'
        WHEN "createdAt" > NOW() - INTERVAL '48 hours' THEN 'Yesterday'
        ELSE TO_CHAR("createdAt", 'DD/MM/YYYY')
    END AS "date"
FROM live_notifications
ORDER BY "createdAt" DESC
LIMIT $2 OFFSET $3;
`;

// Combined notifications (live activity feed only)
export const getMerchantAllNotificationsQuery = `
WITH live_notifs AS (
    -- Token Minting
    SELECT 
        'TXN_' || t.id::text AS "sourceId",
        'Token Mint Successful' AS title,
        '$' || COALESCE(t.audit_metadata->>'denomination', t.amount::text) || ' x ' || COALESCE(t.audit_metadata->>'quantity', '1') || ' token(s) minted for Customer CUS' || LPAD(c.id::text, 3, '0') AS message,
        'token_minted' AS "notificationType",
        TRUE AS "isRead",
        t.created_at AS "createdAt"
    FROM transactions t
    JOIN users c ON c.id = t.receiver_id
    WHERE t.sender_id = $1
      AND t.type = 'MINT'
      AND t.status = 'SUCCESS'
      AND (t.audit_metadata->>'is_inventory_request') IS NULL
      AND (t.audit_metadata->>'is_dynamic_mint_request') IS NULL

    UNION ALL

    -- Dynamic Mint Approved
    SELECT 
        'DYN_' || t.id::text AS "sourceId",
        'Token Mint Approved' AS title,
        'Your $' || COALESCE(t.audit_metadata->>'denomination', t.amount::text) || ' denomination request for ' || COALESCE(t.audit_metadata->>'quantity', '1') || ' token(s) has been approved by DFS.' AS message,
        'mint_approved' AS "notificationType",
        TRUE AS "isRead",
        t.created_at AS "createdAt"
    FROM transactions t
    WHERE t.receiver_id = $1 
      AND t.type = 'MINT' 
      AND t.status = 'SUCCESS'
      AND (t.audit_metadata->>'is_dynamic_mint_request')::boolean = true

    UNION ALL

    -- Dynamic Mint Rejected
    SELECT 
        'DYN_REJ_' || t.id::text AS "sourceId",
        'Token Mint Request Rejected' AS title,
        'Your dynamic token minting request for ' || COALESCE(t.audit_metadata->>'quantity', '1') || ' token(s) has been rejected.' AS message,
        'mint_rejected' AS "notificationType",
        TRUE AS "isRead",
        t.created_at AS "createdAt"
    FROM transactions t
    WHERE t.receiver_id = $1 
      AND t.type = 'MINT' 
      AND t.status = 'REJECTED'
      AND (t.audit_metadata->>'is_dynamic_mint_request')::boolean = true

    UNION ALL

    -- Settlement
    SELECT 
        'SET_' || s.id::text AS "sourceId",
        CASE s.status
            WHEN 'completed' THEN 'Settlement Completed'
            WHEN 'pending' THEN 'Settlement Pending'
            ELSE 'Settlement Update'
        END AS title,
        CASE s.status
            WHEN 'completed' THEN 'Today''s settlement of $' || s.net_payout || ' has been successfully processed to your registered bank account.'
            WHEN 'pending' THEN 'Your settlement of $' || s.net_payout || ' is under review and will be processed shortly.'
            ELSE 'Settlement status updated.'
        END AS message,
        'settlement_' || s.status AS "notificationType",
        TRUE AS "isRead",
        s.created_at AS "createdAt"
    FROM settlements s
    WHERE s.entity_id = $1 AND s.entity_type = 'merchant'

    UNION ALL

    -- Static system notifications (like KYC updates)
    SELECT 
        id::text AS "sourceId",
        title,
        content AS message,
        metadata->>'type' AS "notificationType",
        COALESCE((metadata->>'is_read')::boolean, false) AS "isRead",
        created_at AS "createdAt"
    FROM system_utilities
    WHERE reference_id = $1 AND utility_type = 'notification'
)
SELECT 
    "sourceId",
    title,
    message,
    "notificationType",
    "isRead",
    "isRead" AS "is_read",
    "createdAt",
    "createdAt" AS "created_at",
    TO_CHAR("createdAt", 'HH12:MI AM') AS time,
    CASE 
        WHEN "createdAt" > NOW() - INTERVAL '24 hours' THEN 'Today'
        WHEN "createdAt" > NOW() - INTERVAL '48 hours' THEN 'Yesterday'
        ELSE TO_CHAR("createdAt", 'DD/MM/YYYY')
    END AS date
FROM live_notifs
ORDER BY "createdAt" DESC
LIMIT $2 OFFSET $3;
`;

export const getUnreadNotificationCountQuery = `
SELECT COUNT(*)::INT AS "unreadCount"
FROM system_utilities
WHERE reference_id = $1 AND utility_type = 'notification' AND COALESCE((metadata->>'is_read')::boolean, false) = FALSE;
`;

export const markNotificationAsReadQuery = `
UPDATE system_utilities
SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{is_read}', 'true'::jsonb), updated_at = CURRENT_TIMESTAMP
WHERE id = $1 AND reference_id = $2 AND utility_type = 'notification'
RETURNING id, COALESCE((metadata->>'is_read')::boolean, false) AS "isRead";
`;

export const markAllNotificationsAsReadQuery = `
UPDATE system_utilities
SET metadata = jsonb_set(COALESCE(metadata, '{}'::jsonb), '{is_read}', 'true'::jsonb), updated_at = CURRENT_TIMESTAMP
WHERE reference_id = $1 AND utility_type = 'notification' AND COALESCE((metadata->>'is_read')::boolean, false) = FALSE;
`;

// ─── Merchant Profile (Extended) Queries ──────────────────────────────────────

export const createMerchantProfilesTableQuery = `
-- Deprecated: merchant_profiles is no longer used
SELECT 1;
`;

export const getMerchantProfileExtendedQuery = `
SELECT 
    'MER' || LPAD(u.id::text, 3, '0') AS "merchantId",
    u.full_name AS "merchantName",
    u.extra_profile->>'abcId' AS "abcId",
    COALESCE(u.profile_photo, u.extra_profile->>'profileImage') AS "profileImage",
    u.extra_profile->>'qrCode' AS "qrCode"
FROM users u
WHERE u.id = $1 AND u.role = 'merchant';
`;

// ─── Transaction Log Queries ──────────────────────────────────────────────────

export const createTransactionLogsTableQuery = `
-- Deprecated: transaction_logs is no longer used
SELECT 1;
`;

export const getMerchantTransactionsQuery = `
SELECT 
    CASE 
        WHEN type = 'MINT' THEN 'minted'
        WHEN type = 'DEBIT' THEN 'received'
        ELSE 'redeemed'
    END AS "transactionType",
    COALESCE((audit_metadata->>'quantity')::INTEGER, 1) AS "tokenCount",
    amount AS "transactionValue",
    CASE 
        WHEN status = 'SUCCESS' THEN 'confirmed'
        WHEN status = 'PENDING' THEN 'pending'
        ELSE 'rejected'
    END AS "transactionStatus",
    TO_CHAR(created_at, 'HH12:MI AM') AS "transactionTime",
    TO_CHAR(created_at, 'YYYY-MM-DD') AS "date"
FROM transactions
WHERE (sender_id = $1 OR receiver_id = $1)
  AND type IN ('MINT', 'REDEEM', 'DEBIT')
  AND (audit_metadata->>'is_inventory_request') IS NULL
  AND created_at >= CURRENT_DATE - ($2 || ' days')::INTERVAL
ORDER BY created_at DESC;
`;

// ─── Daily Settlement Queries ─────────────────────────────────────────────────

export const createDailySettlementsTableQuery = `
-- Deprecated: daily_settlements is no longer used
SELECT 1;
`;

export const getMerchantDailySettlementQuery = `
WITH todays_revenue AS (
    SELECT 
        COALESCE(SUM(amount), 0)::NUMERIC AS total_revenue,
        COALESCE(SUM(COALESCE((audit_metadata->>'quantity')::INTEGER, 1)), 0)::INTEGER AS tokens_redeemed
    FROM transactions
    WHERE receiver_id = $1
      AND type = 'DEBIT'
      AND status = 'SUCCESS'
      AND DATE(created_at) = CURRENT_DATE
)
SELECT 
    (total_revenue * 0.90) AS "netPayout",
    (total_revenue * 0.10) AS "processingFees",
    'Today' AS "nextSettlement",
    (SELECT COALESCE(token_balance, 0)::NUMERIC FROM users WHERE id = $1) AS "tokenValue",
    tokens_redeemed AS "redeemedTokens",
    total_revenue AS "revenueGenerated",
    (total_revenue * 0.90) AS "netAmount",
    COALESCE((
        SELECT SUM(COALESCE((audit_metadata->>'quantity')::INTEGER, 1)) 
        FROM transactions 
        WHERE sender_id = $1 
          AND type = 'MINT' 
          AND status = 'SUCCESS'
          AND DATE(created_at) = CURRENT_DATE
          AND (audit_metadata->>'is_inventory_request') IS NULL
    ), 0)::INTEGER AS "mintedTokens"
FROM todays_revenue;
`;

export const getSettlementHistoryQuery = `
WITH daily_stats AS (
    SELECT 
        DATE(created_at) AS calc_date,
        COALESCE(SUM(amount), 0)::NUMERIC AS total_revenue,
        COALESCE(SUM(COALESCE((audit_metadata->>'quantity')::INTEGER, 1)), 0)::INTEGER AS tokens_redeemed
    FROM transactions
    WHERE receiver_id = $1
      AND type = 'DEBIT'
      AND status = 'SUCCESS'
    GROUP BY DATE(created_at)
)
SELECT 
    TO_CHAR(calc_date, 'DD/MM/YYYY') AS "settlementDate",
    'completed' AS "settlementStatus",
    COALESCE((
        SELECT SUM(COALESCE((audit_metadata->>'quantity')::INTEGER, 1)) 
        FROM transactions t
        WHERE t.sender_id = $1 
          AND t.type = 'MINT' 
          AND t.status = 'SUCCESS'
          AND (t.audit_metadata->>'is_inventory_request') IS NULL
          AND DATE(t.created_at) = calc_date
    ), 0)::INTEGER AS "mintedTokens",
    tokens_redeemed AS "redeemedTokens",
    total_revenue AS "revenue",
    (total_revenue * 0.90) AS "netPayout"
FROM daily_stats
ORDER BY calc_date DESC;
`;

// ─── Bank Details Queries ─────────────────────────────────────────────────────

export const createBankDetailsTableQuery = `
-- Deprecated: bank_details is no longer used
SELECT 1;
`;

export const getBankDetailsQuery = `
SELECT 
    bank_details->>'bankName' AS "bankName",
    bank_details->>'accountHolder' AS "accountHolder",
    bank_details->>'accountNumber' AS "accountNumber",
    '****xxxx' || RIGHT(bank_details->>'accountNumber', 4) AS "maskedAccountNumber",
    bank_details->>'ifscCode' AS "ifscCode"
FROM users
WHERE id = $1 AND role = 'merchant';
`;

export const upsertBankDetailsQuery = `
UPDATE users
SET bank_details = jsonb_build_object(
    'bankName', $2::text,
    'accountHolder', $3::text,
    'accountNumber', $4::text,
    'ifscCode', $5::text
), updated_at = CURRENT_TIMESTAMP
WHERE id = $1 AND role = 'merchant'
RETURNING 
    id,
    bank_details->>'bankName' AS "bankName",
    bank_details->>'accountHolder' AS "accountHolder",
    bank_details->>'accountNumber' AS "accountNumber",
    bank_details->>'ifscCode' AS "ifscCode";
`;

// ─── Merchant KYC Queries ─────────────────────────────────────────────────────

export const createMerchantKycTableQuery = `
-- Deprecated: merchant_kyc is no longer used
SELECT 1;
`;

export const upsertMerchantKycQuery = `
UPDATE users
SET 
    kyc_document = $7::text,
    verification_status = CASE WHEN verification_status = 'approved' THEN 'approved' ELSE 'pending' END,
    kyc_details = jsonb_build_object(
        'business_name', $2::text,
        'registration_number', $3::text,
        'owner_full_name', $4::text,
        'mobile_number', $5::text,
        'national_id_number', $6::text,
        'national_id_document', $7::text,
        'selfie_photo', $8::text,
        'bank_name', $9::text,
        'bank_holder_name', $10::text,
        'account_number', $11::text,
        'ifsc_code', $12::text,
        'bank_passbook', $13::text,
        'kyc_status', CASE WHEN verification_status = 'approved' THEN 'approved' ELSE 'pending' END,
        'submitted_at', CURRENT_TIMESTAMP::text
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $1 AND role = 'merchant'
RETURNING 
    id,
    id AS merchant_id,
    business_name,
    kyc_details->>'registration_number' AS registration_number,
    kyc_details->>'owner_full_name' AS owner_full_name,
    kyc_details->>'mobile_number' AS mobile_number,
    kyc_details->>'national_id_number' AS national_id_number,
    kyc_document AS national_id_document,
    kyc_details->>'selfie_photo' AS selfie_photo,
    kyc_details->>'bank_name' AS bank_name,
    kyc_details->>'bank_holder_name' AS bank_holder_name,
    kyc_details->>'account_number' AS account_number,
    kyc_details->>'ifsc_code' AS ifsc_code,
    kyc_details->>'bank_passbook' AS bank_passbook,
    verification_status AS kyc_status,
    kyc_details->>'admin_remarks' AS admin_remarks,
    kyc_details->>'submitted_at' AS submitted_at;
`;

export const getMerchantKycStatusQuery = `
SELECT
    business_name AS "businessName",
    kyc_details->>'registration_number' AS "registrationNumber",
    kyc_details->>'owner_full_name' AS "ownerFullName",
    kyc_details->>'mobile_number' AS "mobileNumber",
    kyc_details->>'national_id_number' AS "nationalIdNumber",
    COALESCE(kyc_document, kyc_details->>'national_id_document') AS "nationalIdDocument",
    COALESCE(kyc_details->>'selfie_photo', kyc_details->>'selfie') AS "selfiePhoto",
    kyc_details->>'bank_name' AS "bankName",
    kyc_details->>'bank_holder_name' AS "bankHolderName",
    kyc_details->>'account_number' AS "accountNumber",
    kyc_details->>'ifsc_code' AS "ifscCode",
    kyc_details->>'bank_passbook' AS "bankPassbook",
    verification_status AS "kycStatus",
    kyc_details->>'admin_remarks' AS "adminRemarks",
    TO_CHAR(COALESCE((kyc_details->>'submitted_at')::timestamp with time zone, created_at), 'DD/MM/YYYY HH12:MI AM') AS "submittedAt",
    TO_CHAR(COALESCE((kyc_details->>'reviewed_at')::timestamp with time zone, updated_at), 'DD/MM/YYYY HH12:MI AM') AS "reviewedAt"
FROM users
WHERE id = $1 AND role = 'merchant';
`;

export const getAdminKycListQuery = `
SELECT
    'KYC' || LPAD(u.id::text, 3, '0') AS "requestId",
    u.id AS "kycId",
    'KYC' AS "type",
    COALESCE(u.business_name, u.full_name) AS "entityName",
    'Merchant' AS "entityType",
    'MER' || LPAD(u.id::text, 3, '0') AS "merchantId",
    u.full_name AS "merchantName",
    u.email AS "email",
    INITCAP(u.verification_status) AS "status",
    TO_CHAR(COALESCE((u.kyc_details->>'submitted_at')::timestamp with time zone, u.created_at), 'YYYY-MM-DD') AS "submitted",
    CASE
        WHEN COALESCE(u.kyc_document, u.kyc_details->>'national_id_document') IS NOT NULL OR COALESCE(u.kyc_details->>'selfie_photo', u.kyc_details->>'selfie') IS NOT NULL THEN 'Received'
        ELSE 'Missing'
    END AS "document",
    COALESCE(
        u.kyc_details->>'admin_remarks',
        CASE u.verification_status
            WHEN 'pending'  THEN 'Document Submitted - Awaited Verification'
            WHEN 'approved' THEN 'All Documents Verified'
            WHEN 'rejected' THEN 'Document Failed Verification - resubmission required'
            ELSE 'Under Review'
        END
    ) AS "notes",
    u.business_name AS "businessName",
    u.kyc_details->>'registration_number' AS "registrationNumber",
    u.kyc_details->>'owner_full_name' AS "ownerFullName",
    u.kyc_details->>'mobile_number' AS "mobileNumber",
    u.kyc_details->>'national_id_number' AS "nationalIdNumber",
    COALESCE(u.kyc_document, u.kyc_details->>'national_id_document') AS "nationalIdDocument",
    COALESCE(u.kyc_details->>'selfie_photo', u.kyc_details->>'selfie') AS "selfiePhoto",
    u.kyc_details->>'bank_name' AS "bankName",
    u.kyc_details->>'bank_holder_name' AS "bankHolderName",
    u.kyc_details->>'account_number' AS "accountNumber",
    u.kyc_details->>'ifsc_code' AS "ifscCode",
    u.kyc_details->>'bank_passbook' AS "bankPassbook",
    u.kyc_details->>'admin_remarks' AS "adminRemarks",
    TO_CHAR(COALESCE((u.kyc_details->>'submitted_at')::timestamp with time zone, u.created_at), 'DD/MM/YYYY HH12:MI AM') AS "submittedAt",
    TO_CHAR(COALESCE((u.kyc_details->>'reviewed_at')::timestamp with time zone, u.updated_at), 'DD/MM/YYYY HH12:MI AM') AS "reviewedAt"
FROM users u
WHERE u.role = 'merchant'
  AND ($1::text IS NULL OR LOWER(u.verification_status) = LOWER($1))
ORDER BY COALESCE((u.kyc_details->>'submitted_at')::timestamp with time zone, u.created_at) DESC;
`;

export const getAdminKycStatsQuery = `
SELECT
    COUNT(*)                                                    AS "totalRequests",
    COUNT(*) FILTER (WHERE verification_status = 'pending')      AS "pending",
    COUNT(*) FILTER (WHERE verification_status = 'approved')     AS "approved",
    COUNT(*) FILTER (WHERE verification_status = 'rejected')     AS "rejected",
    COUNT(*) FILTER (
        WHERE COALESCE(kyc_document, kyc_details->>'national_id_document') IS NULL
          AND COALESCE(kyc_details->>'selfie_photo', kyc_details->>'selfie') IS NULL
          AND kyc_details->>'bank_passbook' IS NULL
    )                                                           AS "missingDocs"
FROM users
WHERE role = 'merchant';
`;

export const reviewMerchantKycQuery = `
UPDATE users
SET
    verification_status = $2::varchar,
    business_name = CASE WHEN $2::varchar = 'approved' THEN COALESCE(kyc_details->>'business_name', business_name) ELSE business_name END,
    full_name = CASE WHEN $2::varchar = 'approved' THEN COALESCE(kyc_details->>'owner_full_name', full_name) ELSE full_name END,
    mobile_number = CASE WHEN $2::varchar = 'approved' THEN COALESCE(kyc_details->>'mobile_number', mobile_number) ELSE mobile_number END,
    bank_details = CASE WHEN $2::varchar = 'approved' AND (kyc_details->>'bank_name') IS NOT NULL THEN 
        jsonb_build_object(
            'bank_name', kyc_details->>'bank_name',
            'account_holder', kyc_details->>'bank_holder_name',
            'account_number', kyc_details->>'account_number',
            'ifsc_code', kyc_details->>'ifsc_code'
        ) 
        ELSE bank_details END,
    kyc_details = jsonb_set(
        jsonb_set(
            jsonb_set(
                COALESCE(kyc_details, '{}'::jsonb),
                '{admin_remarks}',
                to_jsonb($3::text)
            ),
            '{reviewed_at}',
            to_jsonb(CURRENT_TIMESTAMP::text)
        ),
        '{kyc_status}',
        to_jsonb($2::text)
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE role = 'merchant' AND (merchant_id = $1 OR ('MER' || LPAD(id::text, 3, '0')) = $1)
RETURNING 
    id,
    id AS merchant_id,
    verification_status AS kyc_status,
    kyc_details->>'admin_remarks' AS admin_remarks,
    kyc_details->>'reviewed_at' AS reviewed_at;
`;

// ─── Web Access Request Queries (Merchant) ──────────────────────────────────

export const updateMerchantWebAccessStatusQuery = `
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
    updated_at AS "requestedAt";
`;

export const getMerchantWebAccessStatusQuery = `
SELECT 
  id,
  full_name,
  business_name,
  email,
  mobile_number,
  role,
  CASE 
    WHEN role = 'merchant' THEN COALESCE(web_access_status, 'not_requested')
    WHEN role = 'merchant_outlet' THEN 
      CASE 
        WHEN status = 'active' THEN 'approved'
        WHEN status = 'pending' THEN 'pending'
        ELSE 'rejected'
      END
  END AS "webAccessStatus",
  created_at AS "createdAt",
  updated_at AS "updatedAt"
FROM users
WHERE id = $1 AND role IN ('merchant', 'merchant_outlet');
`;

// ─── Merchant Outlet Queries ───────────────────────────────────────────────

export const createMerchantOutletsTableQuery = `
-- Deprecated: merchant_outlets is no longer used
SELECT 1;
`;

export const getMerchantOutletsQuery = `
SELECT 
    o.id,
    o.full_name AS name,
    o.location,
    o.status,
    o.token_balance AS "allocatedTokens",
    COALESCE(
        (SELECT SUM(amount) FROM transactions 
         WHERE sender_id = o.id 
           AND type = 'MINT' 
           AND status = 'SUCCESS'
        ), 0
    )::NUMERIC AS "usedTokens",
    COALESCE(
        (SELECT SUM(amount) FROM transactions 
         WHERE sender_id = o.id 
           AND type = 'MINT' 
           AND status = 'SUCCESS'
           AND DATE(created_at) = CURRENT_DATE
        ), 0
    )::NUMERIC AS "dailyRevenue",
    COALESCE(
        (SELECT SUM(COALESCE((audit_metadata->>'quantity')::INTEGER, 1)) FROM transactions 
         WHERE sender_id = o.id 
           AND type = 'MINT' 
           AND status = 'SUCCESS'
        ), 0
    )::NUMERIC AS "tokensMinted",
    o.email,
    o.password,
    o.extra_profile->>'manager' AS manager,
    o.extra_profile->>'contactNumber' AS "contactNumber",
    COALESCE((o.extra_profile->>'settlement')::DECIMAL, 0.00) AS settlement,
    o.created_at AS "createdAt",
    o.updated_at AS "updatedAt"
FROM users o
WHERE o.parent_id = $1 AND o.role = 'merchant_outlet'
ORDER BY o.id ASC;
`;


export const insertMerchantOutletQuery = `
INSERT INTO users (
    parent_id, full_name, location, token_balance, email, password, role, extra_profile, status, verification_status
)
VALUES ($1, $2, $3, $4, $5, $6, 'merchant_outlet', jsonb_build_object(
    'manager', $7::text,
    'contactNumber', $8::text,
    'settlement', $9::text
), 'pending', 'pending')
RETURNING 
    id,
    full_name AS name,
    location,
    status,
    token_balance AS "allocatedTokens",
    0.00 AS "usedTokens",
    0.00 AS "dailyRevenue",
    0 AS "tokensMinted",
    email,
    password,
    extra_profile->>'manager' AS manager,
    extra_profile->>'contactNumber' AS "contactNumber",
    COALESCE((extra_profile->>'settlement')::DECIMAL, 0.00) AS settlement;
`;

export const updateMerchantOutletQuery = `
UPDATE users
SET 
    full_name = COALESCE($1, full_name),
    location = COALESCE($2, location),
    status = COALESCE($3, status),
    token_balance = COALESCE($4, token_balance),
    email = COALESCE($5, email),
    password = COALESCE($6, password),
    extra_profile = jsonb_build_object(
        'manager', COALESCE($7, extra_profile->>'manager'),
        'contactNumber', COALESCE($8, extra_profile->>'contactNumber'),
        'settlement', COALESCE($9, extra_profile->>'settlement')
    ),
    updated_at = CURRENT_TIMESTAMP
WHERE id = $10 AND parent_id = $11 AND role = 'merchant_outlet'
RETURNING 
    id,
    full_name AS name,
    location,
    status,
    token_balance AS "allocatedTokens",
    0.00 AS "usedTokens",
    0.00 AS "dailyRevenue",
    0 AS "tokensMinted",
    email,
    password,
    extra_profile->>'manager' AS manager,
    extra_profile->>'contactNumber' AS "contactNumber",
    COALESCE((extra_profile->>'settlement')::DECIMAL, 0.00) AS settlement;
`;

export const deleteMerchantOutletQuery = `
DELETE FROM users
WHERE id = $1 AND parent_id = $2 AND role = 'merchant_outlet'
RETURNING id;
`;
