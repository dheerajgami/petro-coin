import pkg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pkg;

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  ssl:
    process.env.NODE_ENV === "production" && !process.env.DATABASE_URL.includes("localhost")
      ? { rejectUnauthorized: false }
      : false,
});

/* Test DB Connection */
try {
  const client = await pool.connect();
  console.log("✅ PostgreSQL Connected");
  
  // Auto-migrate the users table for dynamic token separation and kyc if missing
  try {
    await client.query(`
      ALTER TABLE users 
      ADD COLUMN IF NOT EXISTS dynamic_balance DECIMAL(15,2) DEFAULT 0.00,
      ADD COLUMN IF NOT EXISTS kyc_document VARCHAR(255),
      ADD COLUMN IF NOT EXISTS web_access_status VARCHAR(20) DEFAULT 'not_requested',
      ADD COLUMN IF NOT EXISTS pre_mint_status VARCHAR(20) DEFAULT 'none',
      ADD COLUMN IF NOT EXISTS pre_mint_amount DECIMAL(15,2) DEFAULT 0.00,
      ADD COLUMN IF NOT EXISTS notification_preferences JSONB DEFAULT '{"email": true, "sms": true, "transaction": true, "settlement": true}'::jsonb;
      
      -- Fuel Admin Phase 0 Migrations
      ALTER TABLE fuel_stations ADD COLUMN IF NOT EXISTS manager_name VARCHAR(255);
      
      ALTER TABLE transactions 
      ADD COLUMN IF NOT EXISTS filling_time_minutes DECIMAL(4,1) DEFAULT NULL,
      ADD COLUMN IF NOT EXISTS customer_rating SMALLINT DEFAULT NULL 
      CHECK (customer_rating BETWEEN 1 AND 5);
      
      -- Update status constraint for fuel stations to allow pending/rejected
      ALTER TABLE fuel_stations DROP CONSTRAINT IF EXISTS fuel_stations_status_check;
      ALTER TABLE fuel_stations ADD CONSTRAINT fuel_stations_status_check CHECK (status IN ('active', 'inactive', 'pending', 'rejected'));
      
      -- Fuel Admin Inventory Management
      ALTER TABLE fuel_stations 
      ADD COLUMN IF NOT EXISTS fuel_balance DECIMAL(15,2) DEFAULT 0.00,
      ADD COLUMN IF NOT EXISTS fuel_capacity DECIMAL(15,2) DEFAULT 25000.00,
      ADD COLUMN IF NOT EXISTS last_restock_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
      
      -- Fuel Admin Settlements
      ALTER TABLE settlements
      ADD COLUMN IF NOT EXISTS settlement_ref VARCHAR(50),
      ADD COLUMN IF NOT EXISTS period_description VARCHAR(255);

      -- Fuel Admin Transactions
      ALTER TABLE transactions
      ADD COLUMN IF NOT EXISTS fuel_liters DECIMAL(8,2) DEFAULT NULL;
    `);
    console.log("✅ Database schema validated and migrated");
  } catch (e) {
    console.error("⚠️  Failed to validate users table schema:", e.message);
  }

  client.release();
} catch (err) {
  console.error("❌ DB Error:", err.message);
}