-- Aggregator Warehouse Inventory Stock Table
-- Run this if the inventory_stock table doesn't exist

CREATE TABLE IF NOT EXISTS inventory_stock (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    current_stock INTEGER NOT NULL DEFAULT 0,
    rop_level1 INTEGER NOT NULL DEFAULT 10,  -- Reorder point level 1 (low stock warning)
    rop_level2 INTEGER NOT NULL DEFAULT 5,   -- Reorder point level 2 (critical stock alert)
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(product_id)
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_inventory_stock_product ON inventory_stock(product_id);

-- Add trigger to auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_inventory_stock_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS inventory_stock_updated_at ON inventory_stock;
CREATE TRIGGER inventory_stock_updated_at
    BEFORE UPDATE ON inventory_stock
    FOR EACH ROW
    EXECUTE FUNCTION update_inventory_stock_timestamp();

-- Optional: Initialize inventory from existing products with 0 stock
-- INSERT INTO inventory_stock (product_id, current_stock)
-- SELECT id, 0 FROM products
-- ON CONFLICT (product_id) DO NOTHING;
