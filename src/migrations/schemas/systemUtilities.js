export const createSystemUtilitiesTableQuery = `
CREATE TABLE IF NOT EXISTS system_utilities (
    id SERIAL PRIMARY KEY,
    utility_type VARCHAR(50) NOT NULL CHECK (utility_type IN ('notification', 'faq', 'setting', 'support_ticket')),
    reference_id INTEGER,
    title VARCHAR(255),
    content TEXT,
    status VARCHAR(50) DEFAULT 'active',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;
