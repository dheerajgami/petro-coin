export const createSettlementsTableQuery = `
CREATE TABLE IF NOT EXISTS settlements (
    id SERIAL PRIMARY KEY,
    entity_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    entity_type VARCHAR(20) NOT NULL CHECK (entity_type IN ('merchant', 'fuel_station')),
    total_revenue DECIMAL(15, 2) NOT NULL,
    successful_transactions INTEGER DEFAULT 0,
    net_payout DECIMAL(15, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    settlement_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;
