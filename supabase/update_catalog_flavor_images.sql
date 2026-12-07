-- ============================================================================
-- CAKETATTVA — Update All 38 Catalog Products & Variants with Realistic Flavor Photos
-- Safe & idempotent: run once in Supabase SQL Editor to sync product_images
-- and product_variants.image_url to dedicated realistic .jpg assets.
-- ============================================================================

ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS image_url TEXT;

WITH flavor_media(slug, img_url) AS (
  VALUES
    -- 1. Chocolate Cakes
    ('almond-delight', '/images/products/almond-delight.jpg'),
    ('cappuccino-chocolate', '/images/products/cappuccino-chocolate.jpg'),
    ('choco-mocca', '/images/products/choco-mocca.jpg'),
    ('cocotail', '/images/products/cocotail.jpg'),
    ('crunchy-bubblegum', '/images/products/crunchy-bubblegum.jpg'),
    ('hazelnutela', '/images/products/belgian-hazelnut-praline-crunch.jpg'),
    ('magique', '/images/products/magique.jpg'),
    ('nutty-delight', '/images/products/nutty-delight.jpg'),
    ('rich-truffle', '/images/products/rich-truffle-studio.jpg'),
    ('rock-this-love', '/images/products/rock-this-love.jpg'),
    ('truffle', '/images/products/belgian-chocolate-truffle.jpg'),

    -- 2. Fresh Cream Cakes
    ('black-forest', '/images/products/black-forest.jpg'),
    ('choco-chips', '/images/products/choco-chips-studio.jpg'),
    ('fruit-of-forest', '/images/products/fruit-of-forest.jpg'),
    ('german-black-forest', '/images/products/german-black-forest.jpg'),
    ('litchi-caramel', '/images/products/litchi-caramel-studio.jpg'),
    ('pineapple', '/images/products/pineapple-studio.jpg'),
    ('rainbow', '/images/products/rainbow-studio.jpg'),
    ('red-velvet', '/images/products/crimson-red-velvet-royale.jpg'),
    ('white-forest', '/images/products/white-forest-studio.jpg'),

    -- 3. Cheese Cakes
    ('blueberry-cheese-cake', '/images/products/blueberry-cheese-cake.jpg'),
    ('marble-cheese-cake', '/images/products/marble-cheese-cake.jpg'),
    ('new-york-cheese-cake', '/images/products/new-york-cheese-cake.jpg'),

    -- 4. Mousse Cakes
    ('chocolate-coffee-mousse-cake', '/images/products/chocolate-coffee-mousse-cake.jpg'),
    ('chocolate-mousse-cake', '/images/products/chocolate-mousse-cake.jpg'),
    ('hazelnut-mousse-cake', '/images/products/hazelnut-mousse-cake-studio.jpg'),
    ('trio-mousse-cake', '/images/products/trio-mousse-cake.jpg'),

    -- 5. Photo Cakes
    ('almond-delight-photo-cake', '/images/products/photo-cake-almond-nutty.jpg'),
    ('cappuccino-chocolate-photo-cake', '/images/products/photo-cake-coffee-mocha.jpg'),
    ('choco-mocca-photo-cake', '/images/products/photo-cake-choco-mocca.jpg'),
    ('cocotail-photo-cake', '/images/products/belgian-chocolate-truffle-2kg.jpg'),
    ('crunchy-bubblegum-photo-cake', '/images/products/atelier-two-tier-celebration.jpg'),
    ('hazelnutela-photo-cake', '/images/products/photo-cake-playful-celebration.jpg'),
    ('magique-photo-cake', '/images/products/photo-cake-magique.jpg'),
    ('nutty-delight-photo-cake', '/images/products/photo-cake-nutty.jpg'),
    ('rich-truffle-photo-cake', '/images/products/belgian-chocolate-truffle-1kg.jpg'),
    ('rock-this-love-photo-cake', '/images/products/photo-cake-romantic-love.jpg'),
    ('truffle-photo-cake', '/images/products/bespoke-edible-photo-cake.jpg')
)
UPDATE public.product_images AS pi
SET image_url = fm.img_url
FROM public.products AS p
JOIN flavor_media AS fm ON fm.slug = p.slug
WHERE pi.product_id = p.id
  AND pi.is_primary = TRUE
  AND (pi.image_url IS NULL OR pi.image_url LIKE '/images/products/%' OR fm.img_url LIKE '%-studio.jpg');

WITH flavor_media(slug, img_url) AS (
  VALUES
    ('almond-delight', '/images/products/almond-delight.jpg'),
    ('cappuccino-chocolate', '/images/products/cappuccino-chocolate.jpg'),
    ('choco-mocca', '/images/products/choco-mocca.jpg'),
    ('cocotail', '/images/products/cocotail.jpg'),
    ('crunchy-bubblegum', '/images/products/crunchy-bubblegum.jpg'),
    ('hazelnutela', '/images/products/belgian-hazelnut-praline-crunch.jpg'),
    ('magique', '/images/products/magique.jpg'),
    ('nutty-delight', '/images/products/nutty-delight.jpg'),
    ('rich-truffle', '/images/products/rich-truffle-studio.jpg'),
    ('rock-this-love', '/images/products/rock-this-love.jpg'),
    ('truffle', '/images/products/belgian-chocolate-truffle.jpg'),
    ('black-forest', '/images/products/black-forest.jpg'),
    ('choco-chips', '/images/products/choco-chips-studio.jpg'),
    ('fruit-of-forest', '/images/products/fruit-of-forest.jpg'),
    ('german-black-forest', '/images/products/german-black-forest.jpg'),
    ('litchi-caramel', '/images/products/litchi-caramel-studio.jpg'),
    ('pineapple', '/images/products/pineapple-studio.jpg'),
    ('rainbow', '/images/products/rainbow-studio.jpg'),
    ('red-velvet', '/images/products/crimson-red-velvet-royale.jpg'),
    ('white-forest', '/images/products/white-forest-studio.jpg'),
    ('blueberry-cheese-cake', '/images/products/blueberry-cheese-cake.jpg'),
    ('marble-cheese-cake', '/images/products/marble-cheese-cake.jpg'),
    ('new-york-cheese-cake', '/images/products/new-york-cheese-cake.jpg'),
    ('chocolate-coffee-mousse-cake', '/images/products/chocolate-coffee-mousse-cake.jpg'),
    ('chocolate-mousse-cake', '/images/products/chocolate-mousse-cake.jpg'),
    ('hazelnut-mousse-cake', '/images/products/hazelnut-mousse-cake-studio.jpg'),
    ('trio-mousse-cake', '/images/products/trio-mousse-cake.jpg'),
    ('almond-delight-photo-cake', '/images/products/photo-cake-almond-nutty.jpg'),
    ('cappuccino-chocolate-photo-cake', '/images/products/photo-cake-coffee-mocha.jpg'),
    ('choco-mocca-photo-cake', '/images/products/photo-cake-choco-mocca.jpg'),
    ('cocotail-photo-cake', '/images/products/belgian-chocolate-truffle-2kg.jpg'),
    ('crunchy-bubblegum-photo-cake', '/images/products/atelier-two-tier-celebration.jpg'),
    ('hazelnutela-photo-cake', '/images/products/photo-cake-playful-celebration.jpg'),
    ('magique-photo-cake', '/images/products/photo-cake-magique.jpg'),
    ('nutty-delight-photo-cake', '/images/products/photo-cake-nutty.jpg'),
    ('rich-truffle-photo-cake', '/images/products/belgian-chocolate-truffle-1kg.jpg'),
    ('rock-this-love-photo-cake', '/images/products/photo-cake-romantic-love.jpg'),
    ('truffle-photo-cake', '/images/products/bespoke-edible-photo-cake.jpg')
)
UPDATE public.product_variants AS pv
SET image_url = fm.img_url
FROM public.products AS p
JOIN flavor_media AS fm ON fm.slug = p.slug
WHERE pv.product_id = p.id
  AND (pv.image_url IS NULL OR pv.image_url LIKE '/images/products/%' OR fm.img_url LIKE '%-studio.jpg');

WITH flavor_media(slug, img_url) AS (
  VALUES
    ('almond-delight', '/images/products/almond-delight.jpg'),
    ('cappuccino-chocolate', '/images/products/cappuccino-chocolate.jpg'),
    ('choco-mocca', '/images/products/choco-mocca.jpg'),
    ('cocotail', '/images/products/cocotail.jpg'),
    ('crunchy-bubblegum', '/images/products/crunchy-bubblegum.jpg'),
    ('hazelnutela', '/images/products/belgian-hazelnut-praline-crunch.jpg'),
    ('magique', '/images/products/magique.jpg'),
    ('nutty-delight', '/images/products/nutty-delight.jpg'),
    ('rich-truffle', '/images/products/rich-truffle-studio.jpg'),
    ('rock-this-love', '/images/products/rock-this-love.jpg'),
    ('truffle', '/images/products/belgian-chocolate-truffle.jpg'),
    ('black-forest', '/images/products/black-forest.jpg'),
    ('choco-chips', '/images/products/choco-chips-studio.jpg'),
    ('fruit-of-forest', '/images/products/fruit-of-forest.jpg'),
    ('german-black-forest', '/images/products/german-black-forest.jpg'),
    ('litchi-caramel', '/images/products/litchi-caramel-studio.jpg'),
    ('pineapple', '/images/products/pineapple-studio.jpg'),
    ('rainbow', '/images/products/rainbow-studio.jpg'),
    ('red-velvet', '/images/products/crimson-red-velvet-royale.jpg'),
    ('white-forest', '/images/products/white-forest-studio.jpg'),
    ('blueberry-cheese-cake', '/images/products/blueberry-cheese-cake.jpg'),
    ('marble-cheese-cake', '/images/products/marble-cheese-cake.jpg'),
    ('new-york-cheese-cake', '/images/products/new-york-cheese-cake.jpg'),
    ('chocolate-coffee-mousse-cake', '/images/products/chocolate-coffee-mousse-cake.jpg'),
    ('chocolate-mousse-cake', '/images/products/chocolate-mousse-cake.jpg'),
    ('hazelnut-mousse-cake', '/images/products/hazelnut-mousse-cake-studio.jpg'),
    ('trio-mousse-cake', '/images/products/trio-mousse-cake.jpg'),
    ('almond-delight-photo-cake', '/images/products/photo-cake-almond-nutty.jpg'),
    ('cappuccino-chocolate-photo-cake', '/images/products/photo-cake-coffee-mocha.jpg'),
    ('choco-mocca-photo-cake', '/images/products/photo-cake-choco-mocca.jpg'),
    ('cocotail-photo-cake', '/images/products/belgian-chocolate-truffle-2kg.jpg'),
    ('crunchy-bubblegum-photo-cake', '/images/products/atelier-two-tier-celebration.jpg'),
    ('hazelnutela-photo-cake', '/images/products/photo-cake-playful-celebration.jpg'),
    ('magique-photo-cake', '/images/products/photo-cake-magique.jpg'),
    ('nutty-delight-photo-cake', '/images/products/photo-cake-nutty.jpg'),
    ('rich-truffle-photo-cake', '/images/products/belgian-chocolate-truffle-1kg.jpg'),
    ('rock-this-love-photo-cake', '/images/products/photo-cake-romantic-love.jpg'),
    ('truffle-photo-cake', '/images/products/bespoke-edible-photo-cake.jpg')
)
INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
SELECT p.id, fm.img_url, p.name, 0, TRUE
FROM public.products AS p
JOIN flavor_media AS fm ON fm.slug = p.slug
WHERE NOT EXISTS (
  SELECT 1 FROM public.product_images pi WHERE pi.product_id = p.id
);
