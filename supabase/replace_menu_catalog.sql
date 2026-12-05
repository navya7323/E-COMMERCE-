-- ============================================================================
-- CAKETATTVA — Replace Present Catalog with Exact 38-Item Bakery Menu & Prices
-- Categories: Chocolate Cakes, Fresh Cream Cakes, Cheese Cakes, Mousse Cakes, Photo Cakes
-- Variant Pricing Tiers: Pastries, Small, Large, Fancy Cake, Photo Cake
-- Note: Safe on existing orders (order_items FK is ON DELETE SET NULL, preserving snapshots).
-- ============================================================================

-- 1. Remove existing catalog products & non-menu categories
DELETE FROM public.products;
DELETE FROM public.categories
WHERE slug NOT IN ('chocolate-cakes', 'fresh-cream-cakes', 'cheese-cakes', 'mousse-cakes', 'photo-cakes');

-- 2. Upsert the 5 exact menu categories
INSERT INTO public.categories (id, slug, name, name_i18n, description, mood_tag, display_order, is_active) VALUES
  ('11111111-1111-4111-8111-111111111101', 'chocolate-cakes', 'Chocolate Cakes', '{"en":"Chocolate Cakes"}', 'Rich chocolate ganache, nutty praline, and signature truffle creations.', 'i-need-chocolate', 1, TRUE),
  ('11111111-1111-4111-8111-111111111102', 'fresh-cream-cakes', 'Fresh Cream Cakes', '{"en":"Fresh Cream Cakes"}', 'Light whipped fresh cream layer cakes, classics, and fruit favorites.', 'im-celebrating', 2, TRUE),
  ('11111111-1111-4111-8111-111111111103', 'cheese-cakes', 'Cheese Cakes', '{"en":"Cheese Cakes"}', 'Velvety baked and chilled studio cheesecakes in Small & Large sizes.', 'i-want-something-beautiful', 3, TRUE),
  ('11111111-1111-4111-8111-111111111104', 'mousse-cakes', 'Mousse Cakes', '{"en":"Mousse Cakes"}', 'Airy chocolate, hazelnut, coffee, and trio mousse gateaux.', 'i-need-chocolate', 4, TRUE),
  ('11111111-1111-4111-8111-111111111105', 'photo-cakes', 'Photo Cakes', '{"en":"Photo Cakes"}', 'Edible photo celebration cakes crafted on your favorite chocolate flavors.', 'im-celebrating', 5, TRUE)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  name_i18n = EXCLUDED.name_i18n,
  description = EXCLUDED.description,
  mood_tag = EXCLUDED.mood_tag,
  display_order = EXCLUDED.display_order,
  is_active = TRUE;

-- 3. Insert all 38 Menu Products & Variants (Pastries, Small, Large, Fancy Cake, Photo Cake)
ALTER TABLE public.product_variants ADD COLUMN IF NOT EXISTS image_url TEXT;

DO $$
DECLARE
  v_gst_id UUID;
  v_brand_id UUID;
  v_cat_choc UUID := '11111111-1111-4111-8111-111111111101';
  v_cat_fresh UUID := '11111111-1111-4111-8111-111111111102';
  v_cat_cheese UUID := '11111111-1111-4111-8111-111111111103';
  v_cat_mousse UUID := '11111111-1111-4111-8111-111111111104';
  v_cat_photo UUID := '11111111-1111-4111-8111-111111111105';
  rec RECORD;
  v_prod_id UUID;
  v_base_price NUMERIC;
  v_sku_prefix TEXT;
BEGIN
  SELECT id INTO v_gst_id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1;
  SELECT id INTO v_brand_id FROM public.brands WHERE is_active = TRUE ORDER BY display_order LIMIT 1;

  FOR rec IN
    SELECT * FROM (VALUES
      -- CHOCOLATE CAKES
      ('almond-delight', 'Almond Delight', v_cat_choc, 65, 340, 660, 760, NULL, FALSE, 'i-need-chocolate', '/images/products/belgian-hazelnut-praline-crunch.jpg'),
      ('cappuccino-chocolate', 'Cappuccino Chocolate', v_cat_choc, 74, 400, 780, 880, NULL, FALSE, 'i-need-chocolate', '/images/products/opera-coffee-ganache-pastry-duo.jpg'),
      ('choco-mocca', 'Choco Mocca', v_cat_choc, 55, 340, 660, 760, NULL, FALSE, 'i-need-chocolate', '/images/products/belgian-chocolate-truffle-1kg.jpg'),
      ('cocotail', 'Cocotail', v_cat_choc, 74, 390, 760, 860, NULL, FALSE, 'im-celebrating', '/images/products/belgian-chocolate-truffle-2kg.jpg'),
      ('crunchy-bubblegum', 'Crunchy Bubblegum', v_cat_choc, 58, 350, 680, 780, NULL, FALSE, 'im-celebrating', '/images/products/golden-confetti-birthday-crown.svg'),
      ('hazelnutela', 'Hazelnutela', v_cat_choc, 74, 400, 780, 880, NULL, FALSE, 'i-need-chocolate', '/images/products/belgian-hazelnut-praline-crunch.jpg'),
      ('magique', 'Magique', v_cat_choc, 65, 340, 660, 760, NULL, FALSE, 'i-want-something-beautiful', '/images/products/belgian-chocolate-truffle.jpg'),
      ('nutty-delight', 'Nutty Delight', v_cat_choc, 74, 400, 780, 880, NULL, FALSE, 'i-need-chocolate', '/images/products/belgian-hazelnut-praline-crunch.jpg'),
      ('rich-truffle', 'Rich Truffle', v_cat_choc, 58, 340, 660, 760, NULL, FALSE, 'i-need-chocolate', '/images/products/belgian-chocolate-truffle-2kg.jpg'),
      ('rock-this-love', 'Rock This Love', v_cat_choc, NULL, 360, 710, 810, NULL, FALSE, 'im-in-love', '/images/products/crimson-red-velvet-royale.jpg'),
      ('truffle', 'Truffle', v_cat_choc, 58, 340, 660, 760, NULL, TRUE, 'i-need-chocolate', '/images/products/belgian-chocolate-truffle.jpg'),

      -- FRESH CREAM CAKES
      ('black-forest', 'Black Forest', v_cat_fresh, 52, 340, 660, 760, NULL, FALSE, 'im-celebrating', '/images/products/belgian-chocolate-truffle-1kg.jpg'),
      ('choco-chips', 'Choco Chips', v_cat_fresh, 55, 340, 660, 760, NULL, FALSE, 'i-need-chocolate', '/images/products/belgian-chocolate-truffle.jpg'),
      ('fruit-of-forest', 'Fruit of Forest', v_cat_fresh, 58, 340, 660, 760, NULL, FALSE, 'i-want-something-beautiful', '/images/products/mahabaleshwar-strawberry-velvet.jpg'),
      ('german-black-forest', 'German Black Forest', v_cat_fresh, 55, 340, 660, 760, NULL, FALSE, 'im-celebrating', '/images/products/belgian-chocolate-truffle-2kg.jpg'),
      ('litchi-caramel', 'Litchi Caramel', v_cat_fresh, 74, 390, 770, 870, NULL, FALSE, 'i-want-something-beautiful', '/images/products/golden-confetti-birthday-crown.svg'),
      ('pineapple', 'Pineapple', v_cat_fresh, 45, 280, 540, 640, NULL, FALSE, 'im-celebrating', '/images/products/madagascar-vanilla-bean.jpg'),
      ('rainbow', 'Rainbow', v_cat_fresh, 55, 340, 660, 760, NULL, FALSE, 'im-celebrating', '/images/products/sculpted-botanical-theme-cake.svg'),
      ('red-velvet', 'Red Velvet', v_cat_fresh, 74, 400, 780, 880, NULL, FALSE, 'im-in-love', '/images/products/crimson-red-velvet-royale.jpg'),
      ('white-forest', 'White Forest', v_cat_fresh, 55, 340, 660, 760, NULL, FALSE, 'i-want-something-beautiful', '/images/products/madagascar-vanilla-bean.jpg'),

      -- CHEESE CAKES
      ('blueberry-cheese-cake', 'Blueberry Cheese Cake', v_cat_cheese, NULL, 600, 1200, NULL, NULL, FALSE, 'i-want-something-beautiful', '/images/products/mahabaleshwar-strawberry-velvet.jpg'),
      ('marble-cheese-cake', 'Marble Cheese Cake', v_cat_cheese, NULL, 600, 1200, NULL, NULL, FALSE, 'i-need-chocolate', '/images/products/opera-coffee-ganache-pastry-duo.jpg'),
      ('new-york-cheese-cake', 'New York Cheese Cake', v_cat_cheese, NULL, 600, 1200, NULL, NULL, FALSE, 'i-want-something-beautiful', '/images/products/madagascar-vanilla-bean.jpg'),

      -- MOUSSE CAKES
      ('chocolate-coffee-mousse-cake', 'Chocolate Coffee Mousse Cake', v_cat_mousse, NULL, 500, 1000, NULL, NULL, FALSE, 'i-need-chocolate', '/images/products/opera-coffee-ganache-pastry-duo.jpg'),
      ('chocolate-mousse-cake', 'Chocolate Mousse Cake', v_cat_mousse, NULL, 500, 1000, NULL, NULL, FALSE, 'i-need-chocolate', '/images/products/belgian-chocolate-truffle.jpg'),
      ('hazelnut-mousse-cake', 'Hazelnut Mousse Cake', v_cat_mousse, NULL, 500, 1000, NULL, NULL, FALSE, 'i-need-chocolate', '/images/products/belgian-hazelnut-praline-crunch.jpg'),
      ('trio-mousse-cake', 'Trio Mousse Cake', v_cat_mousse, NULL, 500, 1000, NULL, NULL, FALSE, 'i-want-something-beautiful', '/images/products/belgian-chocolate-truffle-2kg.jpg'),

      -- PHOTO CAKES
      ('almond-delight-photo-cake', 'Almond Delight (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 810, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('cappuccino-chocolate-photo-cake', 'Cappuccino Chocolate (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 930, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('choco-mocca-photo-cake', 'Choco Mocca (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 810, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('cocotail-photo-cake', 'Cocotail (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 910, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('crunchy-bubblegum-photo-cake', 'Crunchy Bubblegum (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 830, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('hazelnutela-photo-cake', 'Hazelnutela (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 930, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('magique-photo-cake', 'Magique (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 810, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('nutty-delight-photo-cake', 'Nutty Delight (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 930, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('rich-truffle-photo-cake', 'Rich Truffle (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 810, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('rock-this-love-photo-cake', 'Rock This Love (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 860, FALSE, 'im-in-love', '/images/products/bespoke-edible-photo-cake.jpg'),
      ('truffle-photo-cake', 'Truffle (Photo Cake)', v_cat_photo, NULL, NULL, NULL, NULL, 810, FALSE, 'im-celebrating', '/images/products/bespoke-edible-photo-cake.jpg')
    ) AS t(slug, name, cat_id, p_pastry, p_small, p_large, p_fancy, p_photo, is_feat, mood_tag, img_url)
  LOOP
    v_base_price := COALESCE(rec.p_small, rec.p_photo, 500);
    v_sku_prefix := 'CT-' || UPPER(LEFT(REGEXP_REPLACE(rec.slug, '[^a-zA-Z0-9]', '', 'g'), 10));

    INSERT INTO public.products (
      category_id, brand_id, slug, name, name_i18n, tagline, description, description_i18n,
      base_mrp, base_price, hsn_code, gst_rate_id, dietary_default, is_customizable,
      requires_design_approval, lead_time_hours, is_featured, mood_tag, dna_layers, is_active
    ) VALUES (
      rec.cat_id,
      v_brand_id,
      rec.slug,
      rec.name,
      jsonb_build_object('en', rec.name),
      CASE WHEN rec.cat_id = v_cat_photo THEN 'Custom edible photo printed fresh on demand.' ELSE 'Handcrafted fresh daily in our studio.' END,
      rec.name || ' crafted fresh daily.',
      jsonb_build_object('en', rec.name || ' crafted fresh daily.'),
      v_base_price,
      v_base_price,
      '1905',
      v_gst_id,
      'eggless',
      TRUE,
      (rec.cat_id = v_cat_photo),
      CASE WHEN rec.cat_id = v_cat_photo THEN 24 ELSE 4 END,
      rec.is_feat,
      rec.mood_tag,
      CASE WHEN rec.is_feat THEN '[{"number":"01","title":"Belgian Chocolate","subtitle":"Rich & velvety ganache"},{"number":"02","title":"Whipped Cream","subtitle":"Light & airy"},{"number":"03","title":"Cocoa Sponge","subtitle":"Moist & soft"},{"number":"04","title":"Chocolate Crunch","subtitle":"For that perfect bite"}]'::jsonb ELSE '[]'::jsonb END,
      TRUE
    )
    RETURNING id INTO v_prod_id;

    INSERT INTO public.product_images (product_id, image_url, alt_text, display_order, is_primary)
    VALUES (v_prod_id, rec.img_url, rec.name, 0, TRUE);

    IF rec.p_small IS NOT NULL THEN
      INSERT INTO public.product_variants (product_id, sku, weight_label, dietary_type, flavor_option, color_finish, mrp, selling_price, stock_quantity, daily_baking_limit, low_stock_threshold, image_url)
      VALUES (v_prod_id, v_sku_prefix || '-SML', 'Small', 'eggless', rec.name, 'Classic Small', rec.p_small, rec.p_small, 14, 25, 3, rec.img_url);
    END IF;

    IF rec.p_large IS NOT NULL THEN
      INSERT INTO public.product_variants (product_id, sku, weight_label, dietary_type, flavor_option, color_finish, mrp, selling_price, stock_quantity, daily_baking_limit, low_stock_threshold, image_url)
      VALUES (v_prod_id, v_sku_prefix || '-LRG', 'Large', 'eggless', rec.name, 'Large Celebration', rec.p_large, rec.p_large, 10, 15, 3, rec.img_url);
    END IF;

    IF rec.p_fancy IS NOT NULL THEN
      INSERT INTO public.product_variants (product_id, sku, weight_label, dietary_type, flavor_option, color_finish, mrp, selling_price, stock_quantity, daily_baking_limit, low_stock_threshold, image_url)
      VALUES (v_prod_id, v_sku_prefix || '-FNC', 'Fancy Cake', 'eggless', rec.name, 'Fancy Finish', rec.p_fancy, rec.p_fancy, 6, 10, 2, rec.img_url);
    END IF;

    IF rec.p_pastry IS NOT NULL THEN
      INSERT INTO public.product_variants (product_id, sku, weight_label, dietary_type, flavor_option, color_finish, mrp, selling_price, stock_quantity, daily_baking_limit, low_stock_threshold, image_url)
      VALUES (v_prod_id, v_sku_prefix || '-PST', 'Pastries', 'eggless', rec.name, 'Single Pastry', rec.p_pastry, rec.p_pastry, 24, 40, 5, rec.img_url);
    END IF;

    IF rec.p_photo IS NOT NULL THEN
      INSERT INTO public.product_variants (product_id, sku, weight_label, dietary_type, flavor_option, color_finish, mrp, selling_price, stock_quantity, daily_baking_limit, low_stock_threshold, image_url)
      VALUES (v_prod_id, v_sku_prefix || '-PHT', 'Photo Cake', 'eggless', rec.name, 'Edible Print', rec.p_photo, rec.p_photo, 8, 12, 2, rec.img_url);
    END IF;
  END LOOP;
END $$;
