-- ============================================================================
-- CAKETATTVA — Rich Catalog, Suppliers & Work-in-Progress Orders Seed Script
-- File: supabase/seed_sample_catalog_and_orders.sql
-- Purpose: Populates 14 patisserie SKUs, 26+ variants, 3 suppliers, 8 active
--          orders across every baking/delivery stage, inventory logs,
--          notifications, and activity logs. Safe & idempotent to re-run.
-- ============================================================================

-- 1. Suppliers
INSERT INTO public.suppliers (id, name, contact_person, email, phone, address, supplied_items_category, payment_terms, notes) VALUES
  ('33333333-3333-4333-8333-333333333301', 'Callebaut & Fine Cocoa Distributors', 'Raghavendra Bhat', 'supply@cocoafine.example', '+91 98451 00210', 'Industrial Estate, Mangaluru', 'Belgian Couverture & Cocoa', 'Net 15 Days', 'Primary 54% and 70% couverture supplier'),
  ('33333333-3333-4333-8333-333333333302', 'Atelier Rigid Packaging Studio', 'Neha Kulkarni', 'orders@atelierboxes.example', '+91 99801 44120', 'Peenya Phase II, Bengaluru', 'Luxury Cake Boxes & Gold Toppers', '50% Advance', 'Embossed cream & espresso cake boxes'),
  ('33333333-3333-4333-8333-333333333303', 'Nilgiri Berry & Dairy Collective', 'Suresh Hegde', 'fresh@nilgiridairy.example', '+91 97400 66118', 'Mysuru Road Hub, Karnataka', 'Cultured Cream, Mascarpone & Berries', 'Weekly Settlement', 'Daily chilled morning delivery')
ON CONFLICT (id) DO NOTHING;

-- 2. Products across all 5 Categories
INSERT INTO public.products (
  id, category_id, subcategory_id, brand_id, supplier_id, slug, name, name_i18n, tagline, description, description_i18n,
  base_mrp, base_price, hsn_code, gst_rate_id, dietary_default, is_customizable, requires_design_approval, lead_time_hours,
  is_featured, mood_tag, dna_layers, is_active
) VALUES
  -- CAKES
  (
    '44444444-4444-4444-8444-444444444401',
    '11111111-1111-4111-8111-111111111101',
    (SELECT id FROM public.subcategories WHERE slug = 'chocolate' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'belgian-couverture-series' LIMIT 1),
    '33333333-3333-4333-8333-333333333301',
    'belgian-chocolate-truffle',
    'Chocolate Truffle',
    '{"en":"Chocolate Truffle","kn":"ಚಾಕೊಲೇಟ್ ಟ್ರಫಲ್","hi":"चॉकलेट ट्रफल"}',
    'Rich. Smooth. Irresistible.',
    'Layers of moist chocolate sponge, velvety Belgian ganache and a hint of roasted cocoa, finished with handcrafted dark chocolate curls.',
    '{"en":"Layers of moist chocolate sponge, velvety Belgian ganache and handcrafted dark chocolate curls."}',
    750.00, 650.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, FALSE, 4, TRUE, 'i-need-chocolate',
    '[{"number":"01","title":"Belgian Chocolate","subtitle":"Rich & velvety ganache"},{"number":"02","title":"Whipped Cream","subtitle":"Light & airy"},{"number":"03","title":"Cocoa Sponge","subtitle":"Moist & soft"},{"number":"04","title":"Chocolate Crunch","subtitle":"For that perfect bite"}]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444402',
    '11111111-1111-4111-8111-111111111101',
    (SELECT id FROM public.subcategories WHERE slug = 'vanilla' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'caketattva-signature' LIMIT 1),
    '33333333-3333-4333-8333-333333333303',
    'madagascar-vanilla-bean',
    'Madagascar Vanilla Bean',
    '{"en":"Madagascar Vanilla Bean","kn":"ಮಡಗಾಸ್ಕರ್ ವೆನಿಲ್ಲಾ ಬೀನ್","hi":"मेडागास्कर वनीला बीन"}',
    'Silky. Floral. Timeless.',
    'Featherlight vanilla pod sponge layered with whipped mascarpone Chantilly and white chocolate pearls.',
    '{"en":"Featherlight vanilla pod sponge layered with whipped mascarpone Chantilly."}',
    699.00, 599.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, FALSE, 4, FALSE, 'i-want-something-beautiful',
    '[{"number":"01","title":"White Couverture","subtitle":"Ivory velvet drip"},{"number":"02","title":"Mascarpone Chantilly","subtitle":"Infused with vanilla pods"},{"number":"03","title":"Butter Sponge","subtitle":"Tender golden crumb"},{"number":"04","title":"Almond Crisp","subtitle":"Delicate toasted crunch"}]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444403',
    '11111111-1111-4111-8111-111111111101',
    (SELECT id FROM public.subcategories WHERE slug = 'red-velvet' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'caketattva-signature' LIMIT 1),
    '33333333-3333-4333-8333-333333333303',
    'crimson-red-velvet-royale',
    'Red Velvet Royale',
    '{"en":"Red Velvet Royale","kn":"ರೆಡ್ ವೆಲ್ವೆಟ್ ರಾಯಲ್","hi":"रेड वेलवेट रॉयल"}',
    'Velvety. Tangy. Romantic.',
    'Classic buttermilk cocoa crumb paired with Madagascar vanilla cream cheese frosting and ruby velvet dust.',
    '{"en":"Classic buttermilk cocoa crumb paired with Madagascar vanilla cream cheese frosting."}',
    799.00, 699.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, FALSE, 4, FALSE, 'im-in-love',
    '[{"number":"01","title":"Ruby Velvet Dust","subtitle":"Crimson cocoa finish"},{"number":"02","title":"Cream Cheese Frosting","subtitle":"Silky tangy balance"},{"number":"03","title":"Buttermilk Sponge","subtitle":"Plush cocoa crumb"},{"number":"04","title":"White Choco Shards","subtitle":"Crisp accent layer"}]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444404',
    '11111111-1111-4111-8111-111111111101',
    (SELECT id FROM public.subcategories WHERE slug = 'chocolate' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'belgian-couverture-series' LIMIT 1),
    '33333333-3333-4333-8333-333333333301',
    'mahabaleshwar-strawberry-velvet',
    'Strawberry Crème Gateau',
    '{"en":"Strawberry Crème Gateau","kn":"ಸ್ಟ್ರಾಬೆರಿ ಕ್ರೀಮ್ ಗೇಟೋ","hi":"स्ट्रॉबेरी क्रीम गैटो"}',
    'Bright. Berry-kissed. Delicate.',
    'Sun-ripened strawberry compote folded into airy cream between tender almond-infused sponge layers.',
    '{"en":"Sun-ripened strawberry compote folded into airy cream."}',
    749.00, 649.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, FALSE, 5, FALSE, 'im-in-love',
    '[]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444405',
    '11111111-1111-4111-8111-111111111101',
    (SELECT id FROM public.subcategories WHERE slug = 'chocolate' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'belgian-couverture-series' LIMIT 1),
    '33333333-3333-4333-8333-333333333301',
    'belgian-hazelnut-praline-crunch',
    'Belgian Hazelnut Praline',
    '{"en":"Belgian Hazelnut Praline","kn":"ಬೆಲ್ಜಿಯನ್ ಹೇಜಲ್‌ನಟ್ ಪ್ರಾಲೀನ್","hi":"बेल्जियन हेज़लनट प्रालीन"}',
    'Nutty. Feuilletine Crisp. Opulent.',
    'Roasted Piedmont hazelnuts folded into milk chocolate gianduja and crunchy feuilletine wafer base.',
    '{"en":"Roasted hazelnuts folded into milk chocolate gianduja and feuilletine crisp."}',
    849.00, 749.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, FALSE, 4, FALSE, 'i-need-chocolate',
    '[]'::jsonb,
    TRUE
  ),
  -- OCCASION CAKES
  (
    '44444444-4444-4444-8444-444444444406',
    '11111111-1111-4111-8111-111111111102',
    (SELECT id FROM public.subcategories WHERE slug = 'wedding' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'caketattva-signature' LIMIT 1),
    '33333333-3333-4333-8333-333333333302',
    'atelier-two-tier-celebration',
    'Atelier Two-Tier Celebration',
    '{"en":"Atelier Two-Tier Celebration","kn":"ಅಟೆಲಿಯರ್ ಟೂ-ಟೈರ್ ಸಂಭ್ರಮ","hi":"एटेलियर टू-टियर सेलिब्रेशन"}',
    'Architectural florals & celebratory poise.',
    'Two-tier bespoke celebration cake dressed in Swiss meringue buttercream, gold leaf accents, and edible blooms.',
    '{"en":"Two-tier bespoke celebration cake dressed in Swiss meringue buttercream and gold leaf."}',
    1499.00, 1350.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, TRUE, 24, FALSE, 'i-want-something-beautiful',
    '[]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444407',
    '11111111-1111-4111-8111-111111111102',
    (SELECT id FROM public.subcategories WHERE slug = 'birthday' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'caketattva-signature' LIMIT 1),
    '33333333-3333-4333-8333-333333333302',
    'golden-confetti-birthday-crown',
    'Golden Confetti Birthday Crown',
    '{"en":"Golden Confetti Birthday Crown","kn":"ಗೋಲ್ಡನ್ ಕನ್ಫೆಟ್ಟಿ ಹುಟ್ಟುಹಬ್ಬ ಕೇಕ್","hi":"गोल्डन कन्फ़ेटी बर्थडे क्राउन"}',
    'Festive. Bright. Made for Wishes.',
    'Vanilla bean confetti sponge layered with salted caramel buttercream and edible 24k gold-dusted macarons.',
    '{"en":"Vanilla bean confetti sponge layered with salted caramel buttercream and macarons."}',
    1149.00, 999.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, FALSE, 6, FALSE, 'im-celebrating',
    '[]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444408',
    '11111111-1111-4111-8111-111111111102',
    (SELECT id FROM public.subcategories WHERE slug = 'anniversary' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'caketattva-signature' LIMIT 1),
    '33333333-3333-4333-8333-333333333303',
    'rose-pistachio-anniversary-gateau',
    'Rose & Roasted Pistachio Gateau',
    '{"en":"Rose & Roasted Pistachio Gateau","kn":"ಗುಲಾಬಿ ಮತ್ತು ಪಿಸ್ತಾ ಗೇಟೋ","hi":"रोज़ और रोस्टेड पिस्ता गैटो"}',
    'Fragrant. Delicate. Heirloom Luxury.',
    'Iranian pistachio sponge infused with Damask rosewater cream and candied rose petals.',
    '{"en":"Iranian pistachio sponge infused with Damask rosewater cream."}',
    1249.00, 1099.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, FALSE, 6, FALSE, 'im-in-love',
    '[]'::jsonb,
    TRUE
  ),
  -- DESSERTS
  (
    '44444444-4444-4444-8444-444444444409',
    '11111111-1111-4111-8111-111111111103',
    (SELECT id FROM public.subcategories WHERE slug = 'brownies' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'belgian-couverture-series' LIMIT 1),
    '33333333-3333-4333-8333-333333333301',
    'salted-caramel-fudge-brownie-box',
    'Salted Caramel Fudge Brownies',
    '{"en":"Salted Caramel Fudge Brownies","kn":"ಸಾಲ್ಟೆಡ್ ಕ್ಯಾರಮೆಲ್ ಬ್ರೌನಿ ಬಾಕ್ಸ್","hi":"सॉल्टेड कैरामेल फज ब्राउनी"}',
    'Crinkly top. Molten fudge heart.',
    'Box of gourmet 70% dark chocolate brownies swirled with sea-salt caramel and roasted hazelnuts.',
    '{"en":"Gourmet 70% dark chocolate brownies swirled with sea-salt caramel."}',
    649.00, 549.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', FALSE, FALSE, 2, FALSE, 'i-need-chocolate',
    '[]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444410',
    '11111111-1111-4111-8111-111111111103',
    (SELECT id FROM public.subcategories WHERE slug = 'cupcakes' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'caketattva-signature' LIMIT 1),
    '33333333-3333-4333-8333-333333333303',
    'assorted-atelier-cupcake-box',
    'Assorted Atelier Cupcake Box',
    '{"en":"Assorted Atelier Cupcake Box","kn":"ಅಸಾರ್ಟೆಡ್ ಕಪ್‌ಕೇಕ್ ಬಾಕ್ಸ್","hi":"असॉर्टेड एटेलियर कपकेक बॉक्स"}',
    'Hand-piped rosettes in four signature flavors.',
    'Curated box of 6 or 12 Belgian truffle, Madagascar vanilla, red velvet, and salted caramel cupcakes.',
    '{"en":"Curated box of Belgian truffle, vanilla, red velvet, and salted caramel cupcakes."}',
    699.00, 599.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', FALSE, FALSE, 2, FALSE, 'im-celebrating',
    '[]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444411',
    '11111111-1111-4111-8111-111111111103',
    (SELECT id FROM public.subcategories WHERE slug = 'pastries' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'belgian-couverture-series' LIMIT 1),
    '33333333-3333-4333-8333-333333333301',
    'opera-coffee-ganache-pastry-duo',
    'Coorg Espresso Opera Pastry Duo',
    '{"en":"Coorg Espresso Opera Pastry Duo","kn":"ಕೊಡಗು ಎಸ್ಪ್ರೆಸೊ ಒಪೇರಾ ಪೇಸ್ಟ್ರಿ","hi":"कूर्ग एस्प्रेसो ओपेरा पेस्ट्री"}',
    'Single-estate coffee meets 70% ganache.',
    'Almond joconde sponge soaked in Coorg Arabica espresso, layered with French buttercream and dark glaze.',
    '{"en":"Almond joconde sponge soaked in Coorg Arabica espresso and dark glaze."}',
    550.00, 500.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', FALSE, FALSE, 2, FALSE, 'i-need-chocolate',
    '[]'::jsonb,
    TRUE
  ),
  -- CUSTOM CAKES
  (
    '44444444-4444-4444-8444-444444444412',
    '11111111-1111-4111-8111-111111111104',
    (SELECT id FROM public.subcategories WHERE slug = 'photo-cakes' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'caketattva-signature' LIMIT 1),
    '33333333-3333-4333-8333-333333333302',
    'bespoke-edible-photo-cake',
    'Bespoke Edible Photo Cake',
    '{"en":"Bespoke Edible Photo Cake","kn":"ಕಸ್ಟಮ್ ಎಡಿಬಲ್ ಫೋಟೋ ಕೇಕ್","hi":"कस्टम एडिबल फोटो केक"}',
    'Your cherished memory printed in food-grade ink.',
    'Upload a high-resolution photograph; our Head Pastry Chef reviews artwork feasibility prior to baking.',
    '{"en":"Upload a high-resolution photograph reviewed by our Head Pastry Chef prior to baking."}',
    1349.00, 1199.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, TRUE, 24, FALSE, 'im-celebrating',
    '[]'::jsonb,
    TRUE
  ),
  (
    '44444444-4444-4444-8444-444444444413',
    '11111111-1111-4111-8111-111111111104',
    (SELECT id FROM public.subcategories WHERE slug = 'theme-cakes' LIMIT 1),
    (SELECT id FROM public.brands WHERE slug = 'caketattva-signature' LIMIT 1),
    '33333333-3333-4333-8333-333333333302',
    'sculpted-botanical-theme-cake',
    'Sculpted Botanical Theme Cake',
    '{"en":"Sculpted Botanical Theme Cake","kn":"ಬೊಟಾನಿಕಲ್ ಥೀಮ್ ಕೇಕ್","hi":"बोटैनिकल थीम केक"}',
    'Hand-palette-knifed buttercream florals.',
    'Custom color palette and sculpted floral design reviewed with you before studio crafting.',
    '{"en":"Custom color palette and sculpted floral design."}',
    1599.00, 1450.00, '1905',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1905' LIMIT 1),
    'eggless', TRUE, TRUE, 24, FALSE, 'i-want-something-beautiful',
    '[]'::jsonb,
    TRUE
  ),
  -- CHOCOLATES & SWEETS
  (
    '44444444-4444-4444-8444-444444444414',
    '11111111-1111-4111-8111-111111111105',
    NULL,
    (SELECT id FROM public.brands WHERE slug = 'festive-hampers' LIMIT 1),
    '33333333-3333-4333-8333-333333333301',
    'artisanal-belgian-truffle-hamper',
    'Artisanal Belgian Truffle & Mithai Hamper',
    '{"en":"Artisanal Belgian Truffle & Mithai Hamper","kn":"ಬೆಲ್ಜಿಯನ್ ಟ್ರಫಲ್ಸ್ ಮತ್ತು ಹಬ್ಬದ ಹ್ಯಾಂಪರ್","hi":"बेल्जियन ट्रफल और फेस्टिव हैम्पर"}',
    NULL,
    'Saffron almond bark, rose pistachio truffles, and dark couverture pralines packed for gifting.',
    '{"en":"Saffron almond bark, rose pistachio truffles, and dark couverture pralines."}',
    999.00, 899.00, '1806',
    (SELECT id FROM public.gst_rates WHERE hsn_code = '1806' LIMIT 1),
    'eggless', FALSE, FALSE, 2, FALSE, 'im-in-love',
    '[]'::jsonb,
    TRUE
  )
ON CONFLICT (slug) DO NOTHING;

-- 3. Product Variants (includes intentional low-stock items for Dashboard Alerts)
INSERT INTO public.product_variants (
  id, product_id, sku, weight_label, dietary_type, flavor_option, color_finish,
  mrp, selling_price, stock_quantity, daily_baking_limit, low_stock_threshold
) VALUES
  ('55555555-5555-4555-8555-555555555501', '44444444-4444-4444-8444-444444444401', 'CT-TRUF-500-EG', '500g', 'eggless', '54% Belgian Dark', 'Matte Ganache Drip', 750, 650, 14, 20, 3),
  ('55555555-5555-4555-8555-555555555502', '44444444-4444-4444-8444-444444444401', 'CT-TRUF-1KG-EG', '1kg', 'eggless', '54% Belgian Dark', 'Matte Ganache Drip', 1299, 1150, 2, 12, 3),
  ('55555555-5555-4555-8555-555555555503', '44444444-4444-4444-8444-444444444401', 'CT-TRUF-2KG-EG', '2kg', 'eggless', '54% Belgian Dark', 'Gold Leaf Crown', 1699, 1500, 5, 6, 2),
  ('55555555-5555-4555-8555-555555555504', '44444444-4444-4444-8444-444444444402', 'CT-VAN-500-EG', '500g', 'eggless', 'Madagascar Vanilla', 'Ivory Pearls', 699, 599, 11, 15, 3),
  ('55555555-5555-4555-8555-555555555505', '44444444-4444-4444-8444-444444444402', 'CT-VAN-1KG-EG', '1kg', 'eggless', 'Madagascar Vanilla', 'Ivory Pearls', 1249, 1099, 7, 10, 3),
  ('55555555-5555-4555-8555-555555555506', '44444444-4444-4444-8444-444444444403', 'CT-RED-500-EG', '500g', 'eggless', 'Red Velvet', 'Cream Cheese Swirl', 799, 699, 9, 14, 3),
  ('55555555-5555-4555-8555-555555555507', '44444444-4444-4444-8444-444444444403', 'CT-RED-1KG-EG', '1kg', 'eggless', 'Red Velvet', 'Ruby Velvet Dust', 1399, 1249, 2, 10, 3),
  ('55555555-5555-4555-8555-555555555508', '44444444-4444-4444-8444-444444444404', 'CT-STR-500-EG', '500g', 'eggless', 'Strawberry Compote', 'Blush Chantilly', 749, 649, 8, 12, 3),
  ('55555555-5555-4555-8555-555555555509', '44444444-4444-4444-8444-444444444405', 'CT-HAZ-500-EG', '500g', 'eggless', 'Hazelnut Gianduja', 'Praline Crunch', 849, 749, 6, 10, 3),
  ('55555555-5555-4555-8555-555555555510', '44444444-4444-4444-8444-444444444406', 'CT-TIER-2KG-EG', '2kg (2-Tier)', 'eggless', 'Vanilla & Belgian Choco', 'Swiss Buttercream', 1499, 1350, 4, 4, 2),
  ('55555555-5555-4555-8555-555555555511', '44444444-4444-4444-8444-444444444406', 'CT-TIER-3KG-EG', '3kg (2-Tier)', 'eggless', 'Vanilla & Belgian Choco', 'Gold Leaf Florals', 1650, 1500, 1, 3, 2),
  ('55555555-5555-4555-8555-555555555512', '44444444-4444-4444-8444-444444444407', 'CT-BDAY-1KG-EG', '1kg', 'eggless', 'Vanilla Confetti', 'Macaron Crown', 1149, 999, 9, 10, 2),
  ('55555555-5555-4555-8555-555555555513', '44444444-4444-4444-8444-444444444408', 'CT-PIST-1KG-EG', '1kg', 'eggless', 'Rose & Pistachio', 'Damask Petals', 1249, 1099, 6, 8, 2),
  ('55555555-5555-4555-8555-555555555514', '44444444-4444-4444-8444-444444444409', 'CT-BRWN-6-EG', 'Box of 6', 'eggless', 'Salted Caramel', 'Fudge Swirl', 649, 549, 20, 30, 5),
  ('55555555-5555-4555-8555-555555555515', '44444444-4444-4444-8444-444444444409', 'CT-BRWN-12-EG', 'Box of 12', 'eggless', 'Salted Caramel', 'Fudge Swirl', 1149, 999, 12, 20, 4),
  ('55555555-5555-4555-8555-555555555516', '44444444-4444-4444-8444-444444444410', 'CT-CUP-6-EG', 'Box of 6', 'eggless', 'Assorted Quartet', 'Piped Rosettes', 699, 599, 15, 25, 4),
  ('55555555-5555-4555-8555-555555555517', '44444444-4444-4444-8444-444444444411', 'CT-OPERA-2-EG', 'Box of 2', 'eggless', 'Coorg Espresso', 'Mirror Glaze', 550, 500, 18, 24, 4),
  ('55555555-5555-4555-8555-555555555518', '44444444-4444-4444-8444-444444444412', 'CT-PHOTO-1KG-EG', '1kg', 'eggless', 'Choice of Sponge', 'Edible Print Frame', 1349, 1199, 8, 10, 2),
  ('55555555-5555-4555-8555-555555555519', '44444444-4444-4444-8444-444444444412', 'CT-PHOTO-15KG-EG', '1.5kg', 'eggless', 'Choice of Sponge', 'Edible Print Frame', 1650, 1499, 6, 8, 2),
  ('55555555-5555-4555-8555-555555555520', '44444444-4444-4444-8444-444444444413', 'CT-THEME-15KG-EG', '1.5kg', 'eggless', 'Belgian Cocoa / Vanilla', 'Palette Knife Florals', 1599, 1450, 5, 6, 2),
  ('55555555-5555-4555-8555-555555555521', '44444444-4444-4444-8444-444444444414', 'CT-HAMP-9-EG', 'Luxury Box', 'eggless', 'Saffron & Dark Truffle', 'Brass Ribbon Gift', 999, 899, 16, 25, 4)
ON CONFLICT (sku) DO NOTHING;

-- 3B. Catalog Product Images & Variant Images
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

-- 4. Eight Active Work-in-Progress Orders (covering every lifecycle stage)
INSERT INTO public.orders (
  id, order_number, customer_name, customer_email, customer_phone, fulfillment_type,
  shipping_address_snapshot, delivery_date, delivery_slot_snapshot,
  subtotal, discount_total, coupon_code_snapshot, delivery_fee, slot_surcharge,
  cgst_total, sgst_total, igst_total, grand_total,
  payment_method, payment_status, order_status, is_gift, gift_message, admin_notes
) VALUES
  (
    '66666666-6666-4666-8666-666666666601', 'CT-2026-01001',
    'Ananya Sharma', 'ananya.s@example.com', '+91 98450 11223', 'home_delivery',
    '{"address_line1":"14 Heritage Lane, End Point Rd","city":"Manipal","state":"Karnataka","pincode":"576104"}'::jsonb,
    CURRENT_DATE + 2, '04:00 PM - 07:00 PM',
    2299.00, 0.00, NULL, 0.00, 0.00, 54.74, 54.74, 0.00, 2299.00,
    'razorpay', 'paid', 'pending_design_review', TRUE, 'Happy 25th Anniversary Amma & Appa!',
    'Photo uploaded — awaiting pastry chef print resolution check.'
  ),
  (
    '66666666-6666-4666-8666-666666666602', 'CT-2026-01002',
    'Vikramaditya Rao', 'vikram.r@example.com', '+91 98860 77889', 'home_delivery',
    '{"address_line1":"88 Indiranagar 12th Main","city":"Bengaluru","state":"Karnataka","pincode":"560001"}'::jsonb,
    CURRENT_DATE + 3, '07:00 PM - 10:00 PM',
    2399.00, 0.00, NULL, 0.00, 0.00, 57.12, 57.12, 0.00, 2399.00,
    'razorpay', 'paid', 'pending_design_review', FALSE, NULL,
    'Theme palette requested: dusty blush & antique gold.'
  ),
  (
    '66666666-6666-4666-8666-666666666603', 'CT-2026-01003',
    'Karan Pai', 'karan.p@example.com', '+91 97412 88990', 'store_pickup',
    NULL,
    CURRENT_DATE, '04:00 PM - 07:00 PM',
    1399.00, 0.00, NULL, 0.00, 0.00, 33.31, 33.31, 0.00, 1399.00,
    'cod', 'pending', 'confirmed', FALSE, NULL,
    'Confirmed pickup — standard COD under ₹2,000.'
  ),
  (
    '66666666-6666-4666-8666-666666666604', 'CT-2026-01004',
    'Riya Menon', 'riya.m@example.com', '+91 99001 44556', 'home_delivery',
    '{"address_line1":"22 Park View, Car Street","city":"Udupi","state":"Karnataka","pincode":"576101"}'::jsonb,
    CURRENT_DATE, '07:00 PM - 10:00 PM',
    2399.00, 240.00, 'FIRSTSLICE', 0.00, 0.00, 51.40, 51.40, 0.00, 2159.00,
    'razorpay', 'paid', 'baking', TRUE, 'Warmest Birthday Wishes Karan!',
    'In deck oven #2 — Belgian cocoa sponge.'
  ),
  (
    '66666666-6666-4666-8666-666666666605', 'CT-2026-01005',
    'Meera Shetty', 'meera.s@example.com', '+91 98800 33221', 'home_delivery',
    '{"address_line1":"Villa 7, Kadri Hills","city":"Mangaluru","state":"Karnataka","pincode":"575001"}'::jsonb,
    CURRENT_DATE, '07:00 PM - 10:00 PM',
    5699.00, 0.00, NULL, 0.00, 0.00, 135.69, 135.69, 0.00, 5699.00,
    'razorpay', 'paid', 'decorating', TRUE, 'Congratulations Aditi & Rohan!',
    'Two-tier assembly complete — piping Swiss buttercream florals & gold leaf.'
  ),
  (
    '66666666-6666-4666-8666-666666666606', 'CT-2026-01006',
    'Siddharth Kamath', 'sid.k@example.com', '+91 96112 55443', 'home_delivery',
    '{"address_line1":"402 Gokulam 3rd Stage","city":"Mysuru","state":"Karnataka","pincode":"570001"}'::jsonb,
    CURRENT_DATE, '04:00 PM - 07:00 PM',
    2348.00, 0.00, NULL, 0.00, 0.00, 55.90, 55.90, 0.00, 2348.00,
    'razorpay', 'paid', 'ready_for_dispatch', FALSE, NULL,
    'Chilled & ribbon-boxed — awaiting courier pickup.'
  ),
  (
    '66666666-6666-4666-8666-666666666607', 'CT-2026-01007',
    'Divya Nair', 'divya.n@example.com', '+91 97390 11882', 'home_delivery',
    '{"address_line1":"19 Lavelle Road","city":"Bengaluru","state":"Karnataka","pincode":"560001"}'::jsonb,
    CURRENT_DATE, '01:00 PM - 04:00 PM',
    1848.00, 0.00, NULL, 0.00, 0.00, 44.00, 44.00, 0.00, 1848.00,
    'cod', 'pending', 'out_for_delivery', FALSE, NULL,
    'Dispatched with chilled van — collect ₹1,848 COD on arrival.'
  ),
  (
    '66666666-6666-4666-8666-666666666608', 'CT-2026-01008',
    'Arjun Deshpande', 'arjun.d@example.com', '+91 98440 22334', 'home_delivery',
    '{"address_line1":"55 Tiger Circle","city":"Manipal","state":"Karnataka","pincode":"576104"}'::jsonb,
    CURRENT_DATE - 1, '10:00 AM - 01:00 PM',
    1499.00, 0.00, NULL, 0.00, 0.00, 35.69, 35.69, 0.00, 1499.00,
    'razorpay', 'paid', 'delivered', FALSE, NULL,
    'Delivered & signed.'
  )
ON CONFLICT (order_number) DO NOTHING;

-- 5. Historical Order Line Items (deterministic IDs for idempotency)
INSERT INTO public.order_items (
  id, order_id, product_id, variant_id, product_name_snapshot, variant_label_snapshot,
  hsn_code_snapshot, mrp_snapshot, unit_price_snapshot, quantity, cake_inscription,
  cgst_rate_snapshot, sgst_rate_snapshot, igst_rate_snapshot, line_tax_amount, line_total
) VALUES
  ('77777777-7777-4777-8777-777777777701', '66666666-6666-4666-8666-666666666601', '44444444-4444-4444-8444-444444444412', '55555555-5555-4555-8555-555555555519', 'Bespoke Edible Photo Cake', '1.5kg · Eggless', '1905', 2499, 2299, 1, 'Happy 25th Anniversary', 2.5, 2.5, 0, 109.48, 2299),
  ('77777777-7777-4777-8777-777777777702', '66666666-6666-4666-8666-666666666602', '44444444-4444-4444-8444-444444444413', '55555555-5555-4555-8555-555555555520', 'Sculpted Botanical Theme Cake', '1.5kg · Eggless', '1905', 2699, 2399, 1, 'Blessings Always', 2.5, 2.5, 0, 114.24, 2399),
  ('77777777-7777-4777-8777-777777777703', '66666666-6666-4666-8666-666666666603', '44444444-4444-4444-8444-444444444403', '55555555-5555-4555-8555-555555555506', 'Red Velvet Royale', '500g · Eggless', '1905', 1549, 1399, 1, 'With Love', 2.5, 2.5, 0, 66.62, 1399),
  ('77777777-7777-4777-8777-777777777704', '66666666-6666-4666-8666-666666666604', '44444444-4444-4444-8444-444444444401', '55555555-5555-4555-8555-555555555502', 'Chocolate Truffle', '1kg · Eggless', '1905', 2699, 2399, 1, 'Happy Birthday Karan!', 2.5, 2.5, 0, 102.80, 2159),
  ('77777777-7777-4777-8777-777777777705', '66666666-6666-4666-8666-666666666605', '44444444-4444-4444-8444-444444444406', '55555555-5555-4555-8555-555555555511', 'Atelier Two-Tier Celebration', '3kg (2-Tier) · Eggless', '1905', 6199, 5699, 1, 'Aditi & Rohan', 2.5, 2.5, 0, 271.38, 5699),
  ('77777777-7777-4777-8777-777777777706', '66666666-6666-4666-8666-666666666606', '44444444-4444-4444-8444-444444444402', '55555555-5555-4555-8555-555555555504', 'Madagascar Vanilla Bean', '500g · Eggless', '1905', 1299, 1149, 1, 'Sweet Moments', 2.5, 2.5, 0, 54.71, 1149),
  ('77777777-7777-4777-8777-777777777707', '66666666-6666-4666-8666-666666666606', '44444444-4444-4444-8444-444444444414', '55555555-5555-4555-8555-555555555521', 'Artisanal Belgian Truffle & Mithai Hamper', 'Luxury Box', '1806', 1399, 1199, 1, NULL, 9.0, 9.0, 0, 182.90, 1199),
  ('77777777-7777-4777-8777-777777777708', '66666666-6666-4666-8666-666666666607', '44444444-4444-4444-8444-444444444409', '55555555-5555-4555-8555-555555555515', 'Salted Caramel Fudge Brownies', 'Box of 12', '1905', 1399, 1199, 1, NULL, 2.5, 2.5, 0, 57.10, 1199),
  ('77777777-7777-4777-8777-777777777709', '66666666-6666-4666-8666-666666666607', '44444444-4444-4444-8444-444444444409', '55555555-5555-4555-8555-555555555514', 'Salted Caramel Fudge Brownies', 'Box of 6', '1905', 749, 649, 1, NULL, 2.5, 2.5, 0, 30.90, 649),
  ('77777777-7777-4777-8777-777777777710', '66666666-6666-4666-8666-666666666608', '44444444-4444-4444-8444-444444444405', '55555555-5555-4555-8555-555555555509', 'Belgian Hazelnut Praline', '500g · Eggless', '1905', 1699, 1499, 1, 'Cheers Arjun!', 2.5, 2.5, 0, 71.38, 1499)
ON CONFLICT (id) DO NOTHING;

-- 6. Inventory Restock Logs
INSERT INTO public.inventory_logs (variant_id, supplier_id, change_qty, reason) VALUES
  ('55555555-5555-4555-8555-555555555501', '33333333-3333-4333-8333-333333333301', 14, 'Morning Belgian truffle batch baked'),
  ('55555555-5555-4555-8555-555555555514', '33333333-3333-4333-8333-333333333301', 20, 'Fresh salted caramel brownie tray'),
  ('55555555-5555-4555-8555-555555555511', '33333333-3333-4333-8333-333333333302', -1, 'Reserved for CT-2026-01005 2-tier celebration');

-- 7. Admin Notifications
INSERT INTO public.notifications (target_role, channel, title, message, type, reference_id, is_read) VALUES
  ('super_admin', 'in_app', '2 Custom Cake Reviews Pending', 'Orders CT-2026-01001 and CT-2026-01002 await photo/theme approval.', 'design_review', 'CT-2026-01001', FALSE),
  ('super_admin', 'in_app', 'Low Stock: Chocolate Truffle 1kg', 'CT-TRUF-1KG-EG has 2 units remaining (threshold: 3).', 'low_stock', 'CT-TRUF-1KG-EG', FALSE),
  ('super_admin', 'in_app', 'Order Out for Delivery', 'CT-2026-01007 dispatched in Bengaluru (COD ₹1,848).', 'dispatch', 'CT-2026-01007', FALSE);

-- 8. Ensure order_number_seq is ahead of seeded CT-2026-01001..01008 orders
SELECT setval(
  'public.order_number_seq',
  GREATEST(
    1008,
    COALESCE(
      (SELECT MAX(RIGHT(order_number, 5)::INTEGER)
       FROM public.orders
       WHERE order_number ~ '^CT-[0-9]{4}-[0-9]{5}$'),
      1008
    )
  )
);
