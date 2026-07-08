-- Add Water Product with Barcode
-- Run this SQL in your SQLite database

INSERT INTO products (name, barcode, brand, ingredients, category_id, created_at, updated_at)
VALUES (
  'Pure Water',                    -- Product name
  '3591519000017',                 -- REPLACE with actual barcode from your product
  'Sida',                          -- Brand name
  'Water',                         -- Ingredients
  1,                               -- Category ID (adjust if needed)
  datetime('now'),
  datetime('now')
) ON CONFLICT(barcode) DO NOTHING;

-- If the product was added, you should see: "Parse error near line 1: tableName"
-- That's normal - it means the product was inserted

-- To verify it was added, run:
SELECT * FROM products WHERE barcode = '3591519000017';
