export const dropAllTablesQuery = `
    DROP TABLE IF EXISTS 
        users, bank_details, compliance_reports, customer_kyc, daily_settlements, 
        dynamic_token_mint_requests, faqs, fuel_settlements, fuel_stations, 
        fuel_tokens, fuel_transactions, global_transaction_audits, 
        individual_pre_minted_tokens, issued_tokens, merchant_kyc, 
        merchant_outlets, merchant_profiles, merchant_token_requests, 
        merchant_wallets, mint_transactions, notifications, otps, 
        pending_registrations, support_tickets, system_settings, token_burns, 
        token_incidents, token_inventory, token_transfers, transaction_logs, 
        transactions, transfer_request_tokens, transfer_requests, transport_routes, 
        transport_journeys, transport_routes, faqs, system_settings CASCADE;
`;
