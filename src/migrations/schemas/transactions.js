export const createTransactionsTableQuery = `
CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    receiver_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    type VARCHAR(30) NOT NULL CHECK (type IN ('MINT', 'REDEEM', 'P2P_TRANSFER', 'BURN', 'CREDIT', 'DEBIT')),
    amount DECIMAL(15, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SUCCESS', 'FAILED', 'REJECTED')),
    tx_hash VARCHAR(255),
    audit_metadata JSONB DEFAULT '{}', -- Holds location, device_type, ip_address, network_fee, block_number, etc.
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;
