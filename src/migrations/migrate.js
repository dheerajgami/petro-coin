/* cspell:ignore LPAD */
import { pool } from "../config/db.js";
import { dropAllTablesQuery } from "./schemas/dropAll.js";
import { createUsersTableQuery } from "./schemas/users.js";
import { createFuelStationsTableQuery } from "./schemas/fuelStations.js";
import { createTokensTableQuery } from "./schemas/tokens.js";
import { createTransactionsTableQuery } from "./schemas/transactions.js";
import { createJourneysTableQuery } from "./schemas/journeys.js";
import { createSettlementsTableQuery } from "./schemas/settlements.js";
import { createSystemUtilitiesTableQuery } from "./schemas/systemUtilities.js";
import { createSupportTicketsTableQuery } from "./schemas/supportTickets.js";
import { createAdminNotificationsTableQuery } from "./schemas/adminNotifications.js";

export const runMigrations = async () => {
    try {
        // ⚠️  SAFETY GUARD: Only drop tables if FORCE_RESET=true is explicitly set
        // This prevents accidental data wipe on every server restart
        if (process.env.FORCE_RESET === "true") {
            console.log("⚠️  FORCE_RESET=true detected — dropping all tables...");
            await pool.query(dropAllTablesQuery);
            console.log("🧹 All tables dropped.");
        } else {
            console.log("ℹ️  Skipping table drop (set FORCE_RESET=true to wipe and recreate).");
        }

        // Create tables only if they don't exist (safe to run anytime)
        await pool.query(createUsersTableQuery);
        await pool.query(createFuelStationsTableQuery);
        await pool.query(createTokensTableQuery);
        await pool.query(createTransactionsTableQuery);
        await pool.query(createJourneysTableQuery);
        await pool.query(createSettlementsTableQuery);
        await pool.query(createSystemUtilitiesTableQuery);
        await pool.query(createSupportTicketsTableQuery);
        await pool.query(createAdminNotificationsTableQuery);

        // ── Safe column additions (for existing DBs without FORCE_RESET) ──────────
        await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS station_name VARCHAR(255);`);

        console.log("✅ Migration complete.");
    } catch (err) {
        console.error("❌ Migration failed:", err.message);
        process.exit(1);
    }
};
