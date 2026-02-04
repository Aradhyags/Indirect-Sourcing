-- Entity-Based Access Control Schema Migration
-- Run this migration to update the users table for entity-based access

-- Step 1: Add new columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS entity_type VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS org_id UUID REFERENCES organizations(id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES suppliers(id);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login TIMESTAMP;

-- Step 2: Set default entity_type for existing users
-- Existing users are assumed to be CUSTOMER type linked to their org
UPDATE users 
SET entity_type = 'CUSTOMER'
WHERE entity_type IS NULL;

-- Step 3: Add constraint to ensure proper entity mapping
-- (Run after data migration)
-- ALTER TABLE users ADD CONSTRAINT entity_mapping_check CHECK (
--   (entity_type = 'AGGREGATOR' AND org_id IS NULL AND supplier_id IS NULL) OR
--   (entity_type = 'CUSTOMER' AND org_id IS NOT NULL AND supplier_id IS NULL) OR
--   (entity_type = 'VENDOR' AND org_id IS NULL AND supplier_id IS NOT NULL)
-- );

-- Step 4: Create an initial aggregator admin user (for testing)
-- Password should be hashed in production
INSERT INTO users (email, name, entity_type, password_hash)
VALUES ('admin@aradhya.gs', 'Platform Admin', 'AGGREGATOR', 'temp_password_hash')
ON CONFLICT (email) DO UPDATE SET entity_type = 'AGGREGATOR';

-- Step 5: Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_entity_type ON users(entity_type);
CREATE INDEX IF NOT EXISTS idx_users_org_id ON users(org_id);
CREATE INDEX IF NOT EXISTS idx_users_supplier_id ON users(supplier_id);
