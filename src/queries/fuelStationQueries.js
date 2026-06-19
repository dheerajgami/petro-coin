export const createFuelStationTableQuery = `
CREATE TABLE IF NOT EXISTS fuel_stations (
    id SERIAL PRIMARY KEY,
    station_id VARCHAR(50) UNIQUE NOT NULL,
    station_name VARCHAR(255) NOT NULL,
    street_address TEXT,
    city VARCHAR(100),
    state VARCHAR(100),
    location TEXT,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    phone_number VARCHAR(20),
    email VARCHAR(255),
    operating_hours VARCHAR(100),
    fuel_capacity DECIMAL(15, 2) DEFAULT 0.00,
    current_fuel DECIMAL(15, 2) DEFAULT 0.00,
    pumps INTEGER DEFAULT 0,
    staff_members INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance')),
    revenue DECIMAL(15, 2) DEFAULT 0.00,
    last_activity TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;

export const getFuelManagementDashboardStatsQuery = `
SELECT 
    COUNT(*) FILTER (WHERE status = 'active') as total_active_stations,
    COALESCE(SUM(fuel_capacity), 0) as total_capacity,
    COALESCE(SUM(current_fuel), 0) as fuel_available,
    COALESCE(SUM(revenue), 0) as total_revenue
FROM fuel_stations;
`;

export const getFuelStationsListQuery = `
SELECT 
    station_id as "stationId",
    station_name as "stationName",
    location,
    current_fuel as "fuelAvailable",
    pumps,
    staff_members as "staff",
    status,
    revenue,
    last_activity as "lastActivity"
FROM fuel_stations
WHERE 1=1
`;

export const getFuelStationDetailsQuery = `
SELECT 
    station_id as "stationId",
    station_name as "stationName",
    current_fuel as "fuelAvailable",
    fuel_capacity as "capacityFuel",
    operating_hours as "operatingHours",
    status as "stationStatus",
    street_address as "address",
    phone_number as "phone",
    email
FROM fuel_stations
WHERE station_id = $1;
`;

export const updateFuelStationDetailsQuery = `
UPDATE fuel_stations 
SET 
    station_name = COALESCE($1, station_name),
    street_address = COALESCE($2, street_address),
    city = COALESCE($3, city),
    state = COALESCE($4, state),
    phone_number = COALESCE($5, phone_number),
    email = COALESCE($6, email),
    operating_hours = COALESCE($7, operating_hours),
    fuel_capacity = COALESCE($8, fuel_capacity),
    current_fuel = COALESCE($9, current_fuel),
    pumps = COALESCE($10, pumps),
    staff_members = COALESCE($11, staff_members),
    status = COALESCE($12, status),
    updated_at = CURRENT_TIMESTAMP,
    last_activity = CURRENT_TIMESTAMP
WHERE station_id = $13
RETURNING *;
`;

export const seedFuelStationsQuery = `
INSERT INTO fuel_stations (station_id, station_name, street_address, city, state, location, latitude, longitude, phone_number, email, operating_hours, fuel_capacity, current_fuel, pumps, staff_members, status, revenue, last_activity)
VALUES 
('STN001', 'Downtown Fuel Hub', '123 Main St', 'Downtown District', 'CA', '123 Main St, Downtown', 22.7196, 75.8577, '+1 (555) 111-0001', 'downtown@fuelhub.com', '24/7', 50000, 42000, 10, 12, 'active', 12500, CURRENT_TIMESTAMP - INTERVAL '2 minutes'),
('STN002', 'Highway Station', 'Interstate 95', 'Highway City', 'FL', 'Interstate 95', 22.7256, 75.8657, '+1 (555) 222-0002', 'highway@station.com', '24/7', 60000, 58000, 6, 5, 'active', 18500, CURRENT_TIMESTAMP - INTERVAL '5 minutes'),
('STN003', 'Suburban Gas', '456 Oak Lane', 'Suburban', 'TX', '456 Oak Lane, Suburban', 22.7116, 75.8427, '+1 (555) 333-0003', 'suburban@gas.com', '6 AM - 10 PM', 30000, 15000, 4, 3, 'inactive', 5000, CURRENT_TIMESTAMP - INTERVAL '1 hour'),
('STN004', 'City Center Fuel', '789 Central Ave', 'City Center', 'NY', '789 Central Ave, City Center', 22.7306, 75.8757, '+1 (555) 444-0004', 'city@center.com', '24/7', 45000, 38000, 8, 8, 'maintenance', 8000, CURRENT_TIMESTAMP - INTERVAL '30 minutes')
ON CONFLICT (station_id) DO NOTHING;
`;

export const insertFuelStationQuery = `
INSERT INTO fuel_stations (station_name, location, current_fuel, fuel_capacity, pumps, staff_members, status, revenue)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
RETURNING *;
`;

export const getAllFuelStationsQuery = `
SELECT * FROM fuel_stations ORDER BY created_at DESC;
`;

export const getFuelStationStatsQuery = `
SELECT 
    COUNT(*) FILTER (WHERE status = 'active') as active_stations,
    COALESCE(SUM(fuel_capacity), 0) as total_capacity,
    COALESCE(SUM(current_fuel), 0) as fuel_available,
    COALESCE(SUM(revenue), 0) as total_revenue
FROM fuel_stations;
`;

export const updateFuelStationQuery = `
UPDATE fuel_stations 
SET station_name = $1, location = $2, current_fuel = $3, fuel_capacity = $4, pumps = $5, staff_members = $6, status = $7, revenue = $8, last_activity = CURRENT_TIMESTAMP
WHERE id = $9
RETURNING *;
`;

export const deleteFuelStationQuery = `
DELETE FROM fuel_stations WHERE id = $1 RETURNING *;
`;

export const getFuelAdminTopStatsQuery = `
SELECT 
    (
        SELECT COALESCE(SUM(t.amount), 0)
        FROM transactions t
        JOIN users u ON u.id = t.receiver_id
        WHERE u.role = 'fuel' AND t.type = 'REDEEM' AND t.status = 'SUCCESS'
    ) as "totalRevenue",
    (SELECT COUNT(*) FROM fuel_stations WHERE status = 'active') as "activeStations",
    (SELECT COUNT(*) FROM fuel_stations) as "totalStations",
    (SELECT COUNT(*) FROM fuel_stations WHERE status = 'maintenance') as "stationsMaintenance",
    (
        SELECT COUNT(*)
        FROM transactions t
        JOIN users u ON u.id = t.receiver_id
        WHERE u.role = 'fuel' AND t.type = 'REDEEM' AND DATE(t.created_at) = CURRENT_DATE
    ) as "tokensBurnedToday",
    (SELECT COUNT(*) FROM users WHERE role = 'fuel') as "systemOperatorsTotal",
    (SELECT COUNT(*) FROM users WHERE role = 'fuel' AND status = 'active') as "systemOperatorsActive"
`;

export const getRevenuePerformanceQuery = `
SELECT 
    fs.station_name as "stationName",
    COALESCE(SUM(t.amount), 0) as revenue
FROM fuel_stations fs
LEFT JOIN users u ON LOWER(TRIM(u.station_id)) = LOWER(TRIM(fs.station_id)) AND u.role = 'fuel'
LEFT JOIN transactions t ON t.receiver_id = u.id AND t.type = 'REDEEM' AND t.status = 'SUCCESS'
GROUP BY fs.station_id, fs.station_name
ORDER BY revenue DESC
LIMIT 5;
`;


export const getTokenRedemptionShareQuery = `
SELECT 
    COALESCE(fs.station_name, u.station_name, u.station_id, 'Unknown Station') as "stationName",
    COUNT(t.id) as tokens
FROM transactions t
JOIN users u ON u.id = t.receiver_id
LEFT JOIN fuel_stations fs ON LOWER(TRIM(fs.station_id)) = LOWER(TRIM(u.station_id))
WHERE t.type = 'REDEEM'
GROUP BY fs.station_name, u.station_name, u.station_id
ORDER BY tokens DESC
LIMIT 5;
`;

export const getFuelStationAnalyticsQuery = `
SELECT
    fs.station_name       AS "stationName",
    COALESCE(fs.location, CONCAT(fs.street_address, ', ', fs.city), fs.street_address, fs.city, '-') AS location,
    COALESCE(today_tokens.token_count, 0)     AS "todaysTokens",
    COALESCE(station_revenue.revenue, 0)       AS "revenue",
    CASE fs.status
        WHEN 'active'      THEN 'Online'
        WHEN 'maintenance' THEN 'Maintenance'
        WHEN 'inactive'    THEN 'Offline'
        ELSE fs.status
    END AS status
FROM fuel_stations fs

-- Today's token redemptions count per station
LEFT JOIN LATERAL (
    SELECT COUNT(t.id) AS token_count
    FROM transactions t
    JOIN users u ON u.id = t.receiver_id
    WHERE LOWER(TRIM(u.station_id)) = LOWER(TRIM(fs.station_id))
      AND u.role = 'fuel'
      AND t.type = 'REDEEM'
      AND DATE(t.created_at) = CURRENT_DATE
) today_tokens ON true

-- Total revenue (all time) per station from REDEEM transactions
LEFT JOIN LATERAL (
    SELECT COALESCE(SUM(t.amount), 0) AS revenue
    FROM transactions t
    JOIN users u ON u.id = t.receiver_id
    WHERE LOWER(TRIM(u.station_id)) = LOWER(TRIM(fs.station_id))
      AND u.role = 'fuel'
      AND t.type = 'REDEEM'
      AND t.status = 'SUCCESS'
) station_revenue ON true

ORDER BY station_revenue.revenue DESC, fs.station_name ASC;
`;

export const getAdminStationsListQuery = `
SELECT
    fs.station_id                                           AS "stationId",
    fs.station_name                                         AS "stationName",
    COALESCE(fs.location, fs.street_address, '-')          AS location,
    fs.manager_name                                         AS "admin",
    COALESCE(fs.email, u.email, '-')                        AS "email",
    COALESCE(fs.phone_number, u.mobile_number, '-')        AS "phone",
    COALESCE(fs.current_fuel, 0)                            AS "inventory",
    fs.status,
    fs.last_activity                                        AS "lastActivity",
    COUNT(t.id)                                             AS "totalTokens",
    COALESCE(SUM(t.amount) FILTER (WHERE t.status='SUCCESS'), 0) AS "totalRevenue"
FROM fuel_stations fs
LEFT JOIN users u 
    ON LOWER(TRIM(u.station_id)) = LOWER(TRIM(fs.station_id)) 
    AND u.role = 'fuel'
LEFT JOIN transactions t 
    ON t.receiver_id = u.id AND t.type = 'REDEEM'
WHERE ($1::text IS NULL OR 
       fs.station_name ILIKE '%' || $1 || '%' OR 
       fs.station_id  ILIKE '%' || $1 || '%')
  AND ($2::text IS NULL OR fs.status = $2)
GROUP BY fs.id, fs.station_id, fs.station_name, fs.manager_name, fs.status, 
         fs.last_activity, fs.location, fs.street_address, fs.phone_number, fs.email, fs.current_fuel, u.mobile_number, u.email
ORDER BY fs.created_at DESC;
`;

export const insertAdminDFSStationQuery = `
  INSERT INTO fuel_stations (station_id, station_name, location, phone_number, manager_name, street_address, status)
  VALUES ($1, $2, $3, $4, $5, $6, 'pending')
  RETURNING 
    station_id AS "stationId", station_name AS "stationName",
    manager_name AS "managerName", location, phone_number AS phone,
    street_address AS address, status, created_at;
`;

export const reviewAdminStationQuery = `
  UPDATE fuel_stations 
  SET status = $1 
  WHERE station_id = $2 
  RETURNING *;
`;

export const getAdminInventoryStatsQuery = `
  SELECT 
    COALESCE(SUM(fs.fuel_balance), 0) AS total_fuel_balance,
    COALESCE(SUM(fs.fuel_capacity), 0) AS total_capacity,
    (
      SELECT COALESCE(SUM(amount), 0) 
      FROM transactions 
      WHERE type = 'REDEEM'
    ) AS total_tokens_redeemed,
    (
      SELECT COALESCE(SUM(amount), 0) 
      FROM transactions 
      WHERE type = 'REDEEM' AND created_at >= CURRENT_DATE
    ) AS daily_consumption
  FROM fuel_stations fs
  WHERE fs.status = 'active';
`;

export const getAdminInventoryStationsQuery = `
  SELECT 
    fs.station_id,
    fs.station_name,
    fs.location,
    fs.fuel_balance,
    fs.fuel_capacity,
    fs.last_restock_date,
    EXTRACT(DAY FROM (NOW() - fs.last_restock_date)) AS days_since_restock,
    (
      SELECT COALESCE(SUM(t.amount), 0)
      FROM transactions t
      JOIN users u ON u.id = t.receiver_id
      WHERE LOWER(TRIM(u.station_id)) = LOWER(TRIM(fs.station_id)) AND t.type = 'REDEEM'
    ) AS tokens_redeemed
  FROM fuel_stations fs
  WHERE fs.status = 'active'
    AND ($1::text IS NULL OR fs.station_name ILIKE '%' || $1 || '%')
  ORDER BY fs.station_name ASC;
`;

export const getStationAnalyticsHeaderQuery = `
SELECT
    fs.station_id, fs.station_name, fs.manager_name, fs.status,
    COALESCE(fs.location, fs.street_address) AS location,
    -- Weekly Revenue
    COALESCE(SUM(t.amount) FILTER (
        WHERE t.status='SUCCESS' 
        AND t.created_at >= NOW() - INTERVAL '7 days'
    ), 0) AS "weeklyRevenue",
    -- Tokens Redeemed (period)
    COUNT(t.id) FILTER (
        WHERE t.created_at >= NOW() - ($2::int || ' days')::interval
    ) AS "tokensRedeemed",
    -- Avg Filling Time (real data from transactions)
    AVG(t.filling_time_minutes) AS "avgFillingTime",
    -- Customer Satisfaction (real ratings)
    ROUND(AVG(t.customer_rating::decimal), 1) AS "customerSatisfaction"
FROM fuel_stations fs
LEFT JOIN users u ON LOWER(TRIM(u.station_id)) = LOWER(TRIM(fs.station_id)) AND u.role='fuel'
LEFT JOIN transactions t ON t.receiver_id = u.id AND t.type = 'REDEEM'
WHERE fs.station_id = $1
GROUP BY fs.id, fs.station_id, fs.station_name, fs.manager_name, fs.status, fs.location, fs.street_address;
`;

export const getStationRevenueTrendsQuery = `
SELECT
    TO_CHAR(t.created_at, 'YYYY-MM-DD') AS date,
    COALESCE(SUM(t.amount) FILTER (WHERE t.status='SUCCESS'), 0) AS revenue,
    COUNT(t.id) AS tokens
FROM transactions t
JOIN users u ON u.id = t.receiver_id
WHERE LOWER(TRIM(u.station_id)) = LOWER(TRIM($1))
  AND u.role = 'fuel' AND t.type = 'REDEEM'
  AND t.created_at >= NOW() - ($2::int || ' days')::interval
GROUP BY TO_CHAR(t.created_at, 'YYYY-MM-DD')
ORDER BY date ASC;
`;

export const getStationFuelTypeQuery = `
SELECT
    COALESCE(t.audit_metadata->>'fuel_type', 'Petrol') AS "fuelType",
    COUNT(*) AS count,
    ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 1) AS percentage
FROM transactions t
JOIN users u ON u.id = t.receiver_id
WHERE LOWER(TRIM(u.station_id)) = LOWER(TRIM($1))
  AND u.role='fuel' AND t.type='REDEEM'
GROUP BY COALESCE(t.audit_metadata->>'fuel_type', 'Petrol');
`;

export const getStationPumpEfficiencyQuery = `
-- pumps count se transactions distribute karo per pump
SELECT
    fs.pumps AS "totalPumps",
    COUNT(t.id) AS "totalTransactionsToday",
    AVG(t.filling_time_minutes) AS "avgFillTime"
FROM fuel_stations fs
LEFT JOIN users u ON LOWER(TRIM(u.station_id)) = LOWER(TRIM(fs.station_id)) AND u.role='fuel'
LEFT JOIN transactions t ON t.receiver_id = u.id AND t.type='REDEEM' 
    AND DATE(t.created_at) = CURRENT_DATE
WHERE fs.station_id = $1
GROUP BY fs.id, fs.pumps;
`;

export const getStationPerformancePeaksQuery = `
SELECT
    'TXN-' || LPAD(t.id::text, 6, '0') AS "eventId",
    COALESCE(t.audit_metadata->>'fuel_type', 'Petrol') AS "fuelType",
    t.amount,
    t.status,
    t.filling_time_minutes AS "fillingTime",
    t.customer_rating AS "rating",
    TO_CHAR(t.created_at, 'HH24:MI') AS time,
    t.created_at
FROM transactions t
JOIN users u ON u.id = t.receiver_id
WHERE LOWER(TRIM(u.station_id)) = LOWER(TRIM($1))
  AND u.role='fuel' AND t.type='REDEEM'
  AND DATE(t.created_at) = CURRENT_DATE
ORDER BY t.created_at DESC
LIMIT 10;
`;

// ─────────────────────────────────────────────────────────────────────────────
// SETTLEMENTS MODULE QUERIES
// ─────────────────────────────────────────────────────────────────────────────

export const getSettlementStatsQuery = `
  SELECT
    COALESCE(SUM(CASE WHEN LOWER(s.status) = 'processed' THEN s.net_payout ELSE 0 END), 0) AS total_settled,
    COALESCE(SUM(CASE WHEN LOWER(s.status) = 'pending' THEN s.net_payout ELSE 0 END), 0) AS pending_settlements,
    (SELECT COUNT(*) FROM transactions WHERE type = 'REDEEM') AS total_transactions
  FROM settlements s;
`;

export const getSettlementListQuery = `
  SELECT
    s.id,
    COALESCE(s.settlement_ref, 'SET-' || LPAD(s.id::text, 4, '0')) AS settlement_id,
    fs.station_name,
    fs.station_id AS dfs_id,
    COALESCE(s.period_description, TO_CHAR(s.settlement_date, 'Mon YYYY')) AS period_description,
    s.net_payout AS amount,
    s.status,
    TO_CHAR(s.settlement_date, 'YYYY-MM-DD') AS date
  FROM settlements s
  LEFT JOIN fuel_stations fs ON fs.station_id = s.entity_id::text
  WHERE s.entity_type = 'fuel_station'
    AND ($1::text IS NULL OR fs.station_name ILIKE '%' || $1 || '%' OR fs.station_id ILIKE '%' || $1 || '%')
  ORDER BY s.settlement_date DESC;
`;

// ─────────────────────────────────────────────────────────────────────────────
// TRANSACTIONS MODULE QUERIES
// ─────────────────────────────────────────────────────────────────────────────

export const getAdminTransactionStatsQuery = `
  SELECT
    COUNT(t.id)                                      AS total_transactions,
    COALESCE(SUM(t.amount), 0)                       AS total_revenue,
    COALESCE(SUM(t.amount) FILTER (WHERE t.type IN ('REDEEM', 'BURN')), 0) AS total_tokens_burned,
    (
      SELECT COALESCE(SUM(fs.fuel_balance), 0)
      FROM fuel_stations fs
      WHERE fs.status = 'active'
    )                                                AS total_fuel_balance
  FROM transactions t
  WHERE t.status = 'SUCCESS'
    AND t.type IN ('REDEEM', 'BURN');
`;

export const getAdminTransactionListQuery = `
  SELECT
    t.id,
    'txn_' || LPAD(t.id::text, 3, '0')              AS txn_id,
    t.type,
    t.amount,
    t.fuel_liters,
    t.status,
    t.created_at,
    t.tx_hash,
    -- Distinguish between Customer Name and Outlet Name
    COALESCE(
      CASE WHEN receiver.role IN ('customer', 'transport') THEN receiver.full_name END,
      CASE WHEN sender.role IN ('customer', 'transport') THEN sender.full_name END,
      receiver.full_name,
      sender.full_name,
      'N/A'
    ) AS customer_name,
    COALESCE(
      fs.station_name,
      receiver.station_name,
      sender.station_name,
      'N/A'
    ) AS outlet,
    COALESCE(
      fs.station_id,
      receiver.station_id,
      receiver.customer_id,
      receiver.merchant_id,
      sender.station_id,
      sender.customer_id,
      sender.merchant_id,
      'N/A'
    ) AS station_id,
    receiver.role AS receiver_role,
    EXTRACT(EPOCH FROM (NOW() - t.created_at)) / 3600 AS hours_ago
  FROM transactions t
  LEFT JOIN users receiver ON receiver.id = t.receiver_id
  LEFT JOIN users sender   ON sender.id   = t.sender_id
  LEFT JOIN fuel_stations fs
    ON receiver.role = 'fuel'
    AND LOWER(TRIM(fs.station_id)) = LOWER(TRIM(receiver.station_id))
  WHERE t.status = 'SUCCESS'
    AND t.type IN ('REDEEM', 'BURN')
    AND (
      $1::text IS NULL
      OR 'txn_' || LPAD(t.id::text, 3, '0') ILIKE '%' || $1 || '%'
      OR t.tx_hash ILIKE '%' || $1 || '%'
    )
    AND (
      $2::text IS NULL
      OR LOWER(TRIM(COALESCE(fs.station_id, receiver.station_id, receiver.customer_id, receiver.merchant_id, ''))) = LOWER(TRIM($2))
      OR LOWER(TRIM(COALESCE(fs.station_name, receiver.station_name, receiver.full_name, ''))) ILIKE '%' || $2 || '%'
    )
  ORDER BY t.created_at DESC
  LIMIT 100;
`;

export const restockFuelQuery = `
UPDATE fuel_stations
SET 
    current_fuel = LEAST(current_fuel + $1, fuel_capacity),
    fuel_balance = LEAST(fuel_balance + $1, fuel_capacity),
    last_restock_date = CURRENT_TIMESTAMP,
    updated_at = CURRENT_TIMESTAMP
WHERE station_id = $2
RETURNING *;
`;

export const insertRestockRequestQuery = `
INSERT INTO fuel_restock_requests (station_id, amount, requested_by)
VALUES ($1, $2, $3)
RETURNING *;
`;

export const getPendingRestockRequestsQuery = `
SELECT r.*, fs.station_name, fs.fuel_balance, fs.fuel_capacity, u.full_name as requested_by_name
FROM fuel_restock_requests r
JOIN fuel_stations fs ON fs.station_id = r.station_id
LEFT JOIN users u ON u.id = r.requested_by
WHERE r.status = 'pending'
ORDER BY r.created_at ASC;
`;

export const getRestockRequestByIdQuery = `
SELECT * FROM fuel_restock_requests WHERE id = $1;
`;

export const updateRestockRequestStatusQuery = `
UPDATE fuel_restock_requests
SET status = $1, updated_at = CURRENT_TIMESTAMP
WHERE id = $2
RETURNING *;
`;

