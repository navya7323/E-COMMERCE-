-- ============================================================================
-- CAKETATTVA — Populate Catalog Product & Variant Images
-- Safe & idempotent: run once in Supabase SQL Editor to store product_images
-- and product_variants.image_url rows in PostgreSQL.
-- ============================================================================

ALTER TABLE public.product_variants ADD COLUMN IF NOT EXISTS image_url TEXT;

INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT p.id, v.img_url, p.name, v.disp_ord, v.is_prim
FROM (VALUES
  ('belgian-chocolate-truffle', '/images/products/belgian-chocolate-truffle.jpg', 0, TRUE),
  ('belgian-chocolate-truffle', '/images/products/belgian-chocolate-truffle-1kg.jpg', 1, FALSE),
  ('belgian-chocolate-truffle', '/images/products/belgian-chocolate-truffle-2kg.jpg', 2, FALSE),
  ('madagascar-vanilla-bean', '/images/products/madagascar-vanilla-bean.jpg', 0, TRUE),
  ('crimson-red-velvet-royale', '/images/products/crimson-red-velvet-royale.jpg', 0, TRUE),
  ('mahabaleshwar-strawberry-velvet', '/images/products/mahabaleshwar-strawberry-velvet.jpg', 0, TRUE),
  ('belgian-hazelnut-praline-crunch', '/images/products/belgian-hazelnut-praline-crunch.jpg', 0, TRUE),
  ('atelier-two-tier-celebration', '/images/products/atelier-two-tier-celebration.jpg', 0, TRUE),
  ('golden-confetti-birthday-crown', '/images/products/golden-confetti-birthday-crown.svg', 0, TRUE),
  ('rose-pistachio-anniversary-gateau', '/images/products/rose-pistachio-anniversary-gateau.jpg', 0, TRUE),
  ('salted-caramel-fudge-brownie-box', '/images/products/salted-caramel-fudge-brownie-box.jpg', 0, TRUE),
  ('assorted-atelier-cupcake-box', '/images/products/assorted-atelier-cupcake-box.jpg', 0, TRUE),
  ('opera-coffee-ganache-pastry-duo', '/images/products/opera-coffee-ganache-pastry-duo.jpg', 0, TRUE),
  ('bespoke-edible-photo-cake', '/images/products/bespoke-edible-photo-cake.jpg', 0, TRUE),
  ('sculpted-botanical-theme-cake', '/images/products/sculpted-botanical-theme-cake.svg', 0, TRUE),
  ('artisanal-belgian-truffle-hamper', '/images/products/artisanal-belgian-truffle-hamper.svg', 0, TRUE)
) AS v(slug, img_url, disp_ord, is_prim)
JOIN public.products p ON p.slug = v.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id AND pi.image_url = v.img_url
);

UPDATE public.product_variants pv
SET image_url = CASE pv.sku
  WHEN 'CT-TRUF-500-EG' THEN '/images/products/belgian-chocolate-truffle.jpg'
  WHEN 'CT-TRUF-1KG-EG' THEN '/images/products/belgian-chocolate-truffle-1kg.jpg'
  WHEN 'CT-TRUF-2KG-EG' THEN '/images/products/belgian-chocolate-truffle-2kg.jpg'
  WHEN 'CT-TIER-3KG-EG' THEN '/images/products/sculpted-botanical-theme-cake.svg'
  ELSE COALESCE(
    pv.image_url,
    (SELECT pi.image_url FROM public.product_images pi WHERE pi.product_id = pv.product_id AND pi.is_primary = TRUE LIMIT 1)
  )
END;
