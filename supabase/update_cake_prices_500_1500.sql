-- ============================================================================
-- CAKETATTVA — Update All Catalog Products & Variants to ₹500 – ₹1,500 Range
-- Run once in Supabase SQL Editor to update existing live catalog prices.
-- ============================================================================

UPDATE public.products AS p
SET
  base_mrp = v.new_mrp,
  base_price = v.new_price
FROM (VALUES
  ('belgian-chocolate-truffle', 750.00, 650.00),
  ('madagascar-vanilla-bean', 699.00, 599.00),
  ('crimson-red-velvet-royale', 799.00, 699.00),
  ('mahabaleshwar-strawberry-velvet', 749.00, 649.00),
  ('belgian-hazelnut-praline-crunch', 849.00, 749.00),
  ('atelier-two-tier-celebration', 1499.00, 1350.00),
  ('golden-confetti-birthday-crown', 1149.00, 999.00),
  ('rose-pistachio-anniversary-gateau', 1249.00, 1099.00),
  ('salted-caramel-fudge-brownie-box', 649.00, 549.00),
  ('assorted-atelier-cupcake-box', 699.00, 599.00),
  ('opera-coffee-ganache-pastry-duo', 550.00, 500.00),
  ('bespoke-edible-photo-cake', 1349.00, 1199.00),
  ('sculpted-botanical-theme-cake', 1599.00, 1450.00),
  ('artisanal-belgian-truffle-hamper', 999.00, 899.00)
) AS v(slug, new_mrp, new_price)
WHERE p.slug = v.slug;

-- Clamp any other custom-created products cleanly inside ₹500–₹1,500
UPDATE public.products
SET
  base_price = LEAST(1500.00, GREATEST(500.00, base_price)),
  base_mrp = GREATEST(LEAST(1650.00, base_mrp), LEAST(1500.00, GREATEST(500.00, base_price)));

UPDATE public.product_variants AS pv
SET
  mrp = v.new_mrp,
  selling_price = v.new_price
FROM (VALUES
  ('CT-TRUF-500-EG', 750.00, 650.00),
  ('CT-TRUF-1KG-EG', 1299.00, 1150.00),
  ('CT-TRUF-2KG-EG', 1699.00, 1500.00),
  ('CT-VAN-500-EG', 699.00, 599.00),
  ('CT-VAN-1KG-EG', 1249.00, 1099.00),
  ('CT-RED-500-EG', 799.00, 699.00),
  ('CT-RED-1KG-EG', 1399.00, 1249.00),
  ('CT-STR-500-EG', 749.00, 649.00),
  ('CT-HAZ-500-EG', 849.00, 749.00),
  ('CT-TIER-2KG-EG', 1499.00, 1350.00),
  ('CT-TIER-3KG-EG', 1650.00, 1500.00),
  ('CT-BDAY-1KG-EG', 1149.00, 999.00),
  ('CT-PIST-1KG-EG', 1249.00, 1099.00),
  ('CT-BRWN-6-EG', 649.00, 549.00),
  ('CT-BRWN-12-EG', 1149.00, 999.00),
  ('CT-CUP-6-EG', 699.00, 599.00),
  ('CT-OPERA-2-EG', 550.00, 500.00),
  ('CT-PHOTO-1KG-EG', 1349.00, 1199.00),
  ('CT-PHOTO-15KG-EG', 1650.00, 1499.00),
  ('CT-THEME-15KG-EG', 1599.00, 1450.00),
  ('CT-HAMP-9-EG', 999.00, 899.00)
) AS v(sku, new_mrp, new_price)
WHERE pv.sku = v.sku;

-- Clamp any additional admin-added variants inside ₹500–₹1,500
UPDATE public.product_variants
SET
  selling_price = LEAST(1500.00, GREATEST(500.00, selling_price)),
  mrp = GREATEST(LEAST(1650.00, mrp), LEAST(1500.00, GREATEST(500.00, selling_price)));
