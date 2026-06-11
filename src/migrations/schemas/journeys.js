export const createJourneysTableQuery = `
CREATE TABLE IF NOT EXISTS journeys (
    id SERIAL PRIMARY KEY,
    transaction_id INTEGER REFERENCES transactions(id) ON DELETE CASCADE,
    conductor_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    passenger_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    boarding_point VARCHAR(255) NOT NULL,
    destination VARCHAR(255) NOT NULL,
    fare DECIMAL(15, 2) NOT NULL,
    verification_method VARCHAR(50) DEFAULT 'QR Code',
    status VARCHAR(20) DEFAULT 'Completed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
`;
