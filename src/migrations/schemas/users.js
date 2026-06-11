export const createUsersTableQuery = `
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    parent_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    mobile_number VARCHAR(20) UNIQUE,
    password TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'merchant', 'merchant_outlet', 'fuel', 'transport', 'admin')),
    
    -- Balances
    token_balance DECIMAL(15, 2) DEFAULT 0.00,
    dynamic_balance DECIMAL(15, 2) DEFAULT 0.00,
    
    -- Legacy compatibility columns (Merchant, Fuel, Transport, Customer profile details)
    supermarket_name VARCHAR(255),
    merchant_name VARCHAR(255),
    address TEXT,
    station_id VARCHAR(50),
    station_name VARCHAR(255),
    attendant_id VARCHAR(50),
    shift VARCHAR(20),
    merchant_id VARCHAR(50),
    business_name VARCHAR(255),
    customer_id VARCHAR(50),
    token_uid VARCHAR(100),
    date_of_birth DATE,
    gender VARCHAR(10),
    
    -- Profile & Extra settings
    profile_photo TEXT,
    location VARCHAR(255),
    extra_profile JSONB DEFAULT '{}', -- Holds custom fields (supermarket_name, attendant_id, shift, business_name, manager, contact_number, web_access_status etc.)
    
    -- Web Access & Pre-Mint Request status
    web_access_status VARCHAR(20) DEFAULT 'not_requested',
    pre_mint_status VARCHAR(20) DEFAULT 'none',
    pre_mint_amount DECIMAL(15, 2) DEFAULT 0.00,
    
    -- KYC details
    verification_status VARCHAR(20) DEFAULT 'pending',
    kyc_details JSONB DEFAULT '{}',    -- Holds doc_type, doc_number, doc_front, doc_back, selfie, admin_remarks, submitted_at, reviewed_at
    
    -- Bank Details
    bank_details JSONB DEFAULT '{}',   -- Holds bank_name, account_holder, account_number, ifsc_code
    
    -- OTP & Status flags
    otp_code VARCHAR(6),
    otp_expires_at TIMESTAMP WITH TIME ZONE,
    email_verified BOOLEAN DEFAULT FALSE,
    
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;
