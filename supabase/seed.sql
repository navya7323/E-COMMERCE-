-- ============================================================================
-- CAKETATTVA — Phase 1 Seed Data (seed.sql)
-- 4 Primary Categories + Chocolates & Sweets Add-Ons + Moods + Configurable
-- Business Settings (NO invented GSTIN/FSSAI/tax percentages)
-- ============================================================================

-- 1. Configurable Business Settings Singleton (all legal/tax IDs left NULL/false until Super Admin configures)
INSERT INTO public.business_settings (
  id, brand_name, tagline, is_gst_registered, gstin, fssai_number, legal_entity_name,
  invoice_prefix, invoice_fy_label, next_invoice_seq, hsn_cakes, hsn_chocolates,
  default_gst_rate_pct, chocolates_gst_rate_pct, prices_include_tax,
  cod_enabled, cod_max_order_amount, cod_blocked_for_custom,
  free_delivery_threshold, default_delivery_fee, midnight_slot_surcharge,
  daily_kitchen_capacity, loyalty_points_per_100, loyalty_point_value_inr, referral_bonus_inr
) VALUES (
  1, 'CAKETATTVA', 'THE CAKE EXPERIENCE', FALSE, NULL, NULL, NULL,
  'CT', '2026-27', 1, '1905', '1806',
  0.00, 0.00, TRUE,
  TRUE, 2000.00, TRUE,
  1499.00, 99.00, 199.00,
  40, 10, 1.00, 150.00
)
ON CONFLICT (id) DO NOTHING;

-- 2. Primary Categories & Subcategories
INSERT INTO public.categories (id, slug, name_en, name_i18n, description_i18n, parent_id, category_type, sort_order) VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'cakes',
    'Cakes',
    '{"en": "Cakes", "kn": "ಕೇಕ್‌ಗಳು", "hi": "केक"}',
    '{"en": "Signature artisanal layer cakes crafted fresh daily.", "kn": "ಪ್ರತಿದಿನ ತಾಜಾವಾಗಿ ತಯಾರಿಸುವ ವಿಶೇಷ ಕೇಕ್‌ಗಳು.", "hi": "हर दिन ताज़ा तैयार किए गए विशेष लेयर केक।"}',
    NULL, 'primary', 1
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'occasion-cakes',
    'Occasion Cakes',
    '{"en": "Occasion Cakes", "kn": "ಸಂದರ್ಭ ಕೇಕ್‌ಗಳು", "hi": "विशेष अवसर केक"}',
    '{"en": "Statement single & multi-tier cakes for birthdays, weddings, and anniversaries.", "kn": "ಹುಟ್ಟುಹಬ್ಬ, ಮದುವೆ ಮತ್ತು ವಾರ್ಷಿಕೋತ್ಸವಗಳಿಗಾಗಿ ವಿಶೇಷ ಕೇಕ್‌ಗಳು.", "hi": "जन्मदिन, शादी और वर्षगांठ के लिए भव्य केक।"}',
    NULL, 'primary', 2
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'desserts',
    'Desserts',
    '{"en": "Desserts", "kn": "ಸಿಹಿತಿಂಡಿಗಳು", "hi": "डेज़र्ट्स"}',
    '{"en": "Gourmet brownies, cupcakes, and hand-piped pastries.", "kn": "ರುಚಿಕರ ಬ್ರೌನಿಗಳು, ಕಪ್‌ಕೇಕ್‌ಗಳು ಮತ್ತು ಪೇಸ್ಟ್ರಿಗಳು.", "hi": "गॉरमेट ब्राउनी, कपकेक और पेस्ट्री।"}',
    NULL, 'primary', 3
  ),
  (
    '11111111-1111-4111-8111-111111111104',
    'custom-cakes',
    'Custom Cakes',
    '{"en": "Custom Cakes", "kn": "ಕಸ್ಟಮ್ ಕೇಕ್‌ಗಳು", "hi": "कस्टम केक"}',
    '{"en": "Bespoke photo cakes and handcrafted theme creations reviewed by our pastry studio.", "kn": "ಫೋಟೋ ಕೇಕ್‌ಗಳು ಮತ್ತು ಕಸ್ಟಮ್ ಥೀಮ್ ಕೇಕ್‌ಗಳು.", "hi": "फोटो केक और कस्टम थीम केक।"}',
    NULL, 'primary', 4
  ),
  (
    '11111111-1111-4111-8111-111111111105',
    'chocolates-and-sweets',
    'Chocolates & Sweets',
    '{"en": "Chocolates & Sweets", "kn": "ಚಾಕೊಲೇಟ್ ಮತ್ತು ಸಿಹಿ", "hi": "चॉकलेट और मिठाइयाँ"}',
    '{"en": "Artisanal truffles, chocolate gift boxes, and festive hampers.", "kn": "ಕೈಯಿಂದ ತಯಾರಿಸಿದ ಟ್ರಫಲ್ಸ್ ಮತ್ತು ಹಬ್ಬದ ಉಡುಗೊರೆ ಪೆಟ್ಟಿಗೆಗಳು.", "hi": "आर्टिसनल ट्रफल्स और फेस्टिव गिफ्ट हैम्पर्स।"}',
    NULL, 'addon', 5
  )
ON CONFLICT (slug) DO NOTHING;

-- Subcategories
INSERT INTO public.categories (slug, name_en, name_i18n, parent_id, category_type, sort_order) VALUES
  ('cakes-chocolate', 'Chocolate', '{"en":"Chocolate","kn":"ಚಾಕೊಲೇಟ್","hi":"चॉकलेट"}', '11111111-1111-4111-8111-111111111101', 'primary', 1),
  ('cakes-vanilla', 'Vanilla', '{"en":"Vanilla","kn":"ವೆನಿಲ್ಲಾ","hi":"वनीला"}', '11111111-1111-4111-8111-111111111101', 'primary', 2),
  ('cakes-red-velvet', 'Red Velvet', '{"en":"Red Velvet","kn":"ರೆಡ್ ವೆಲ್ವೆಟ್","hi":"रेड वेलवेट"}', '11111111-1111-4111-8111-111111111101', 'primary', 3),
  ('occasion-birthday', 'Birthday', '{"en":"Birthday","kn":"ಹುಟ್ಟುಹಬ್ಬ","hi":"जन्मदिन"}', '11111111-1111-4111-8111-111111111102', 'primary', 1),
  ('occasion-wedding', 'Wedding', '{"en":"Wedding","kn":"ಮದುವೆ","hi":"शादी"}', '11111111-1111-4111-8111-111111111102', 'primary', 2),
  ('occasion-anniversary', 'Anniversary', '{"en":"Anniversary","kn":"ವಾರ್ಷಿಕೋತ್ಸವ","hi":"वर्षगांठ"}', '11111111-1111-4111-8111-111111111102', 'primary', 3),
  ('desserts-brownies', 'Brownies', '{"en":"Brownies","kn":"ಬ್ರೌನಿಗಳು","hi":"ब्राउनी"}', '11111111-1111-4111-8111-111111111103', 'primary', 1),
  ('desserts-cupcakes', 'Cupcakes', '{"en":"Cupcakes","kn":"ಕಪ್‌ಕೇಕ್‌ಗಳು","hi":"कपकेक"}', '11111111-1111-4111-8111-111111111103', 'primary', 2),
  ('desserts-pastries', 'Pastries', '{"en":"Pastries","kn":"ಪೇಸ್ಟ್ರಿಗಳು","hi":"पेस्ट्री"}', '11111111-1111-4111-8111-111111111103', 'primary', 3),
  ('custom-photo-cakes', 'Photo Cakes', '{"en":"Photo Cakes","kn":"ಫೋಟೋ ಕೇಕ್‌ಗಳು","hi":"फोटो केक"}', '11111111-1111-4111-8111-111111111104', 'primary', 1),
  ('custom-theme-cakes', 'Theme Cakes', '{"en":"Theme Cakes","kn":"ಥೀಮ್ ಕೇಕ್‌ಗಳು","hi":"थीम केक"}', '11111111-1111-4111-8111-111111111104', 'primary', 2)
ON CONFLICT (slug) DO NOTHING;

-- 3. Moods (Band 3 — Tombstone Arch Cards)
INSERT INTO public.moods (slug, title_i18n, subtitle_i18n, variant, accent_color, filter_tags, sort_order) VALUES
  (
    'i-need-chocolate',
    '{"en":"I NEED CHOCOLATE","kn":"ನನಗೆ ಚಾಕೊಲೇಟ್ ಬೇಕು","hi":"मुझे चॉकलेट चाहिए"}',
    '{"en":"Deep Belgian ganache & dark cocoa indulgence","kn":"ಬೆಲ್ಜಿಯನ್ ಗನಾಶ್ ಮತ್ತು ಡಾರ್ಕ್ ಕೋಕೋ ಸವಿ","hi":"बेल्जियन गनाश और डार्क कोको का आनंद"}',
    'dark', '#321D15', ARRAY['chocolate', 'truffle', 'dark-cocoa'], 1
  ),
  (
    'im-in-love',
    '{"en":"I''M IN LOVE","kn":"ನಾನು ಪ್ರೀತಿಯಲ್ಲಿದ್ದೇನೆ","hi":"प्यार का जश्न"}',
    '{"en":"Velvety berries, rose notes & romantic tiers","kn":"ಸ್ಟ್ರಾಬೆರಿ, ಗುಲಾಬಿ ಮತ್ತು ರೆಡ್ ವೆಲ್ವೆಟ್","hi":"स्ट्रॉबेरी, गुलाब और रेड वेलवेट"}',
    'light', '#B85D66', ARRAY['strawberry', 'red-velvet', 'anniversary'], 2
  ),
  (
    'im-celebrating',
    '{"en":"I''M CELEBRATING","kn":"ನಾನು ಸಂಭ್ರಮಿಸುತ್ತಿದ್ದೇನೆ","hi":"मैं जश्न मना रहा हूँ"}',
    '{"en":"Milestone cakes made for candles & applause","kn":"ಹುಟ್ಟುಹಬ್ಬ ಮತ್ತು ಸಂಭ್ರಮದ ಕೇಕ್‌ಗಳು","hi":"जन्मदिन और खुशियों के लिए भव्य केक"}',
    'light', '#C89B6E', ARRAY['birthday', 'celebration', 'confetti'], 3
  ),
  (
    'i-want-something-beautiful',
    '{"en":"I WANT SOMETHING BEAUTIFUL","kn":"ನನಗೆ ಸುಂದರವಾದದ್ದು ಬೇಕು","hi":"कुछ बेहद खूबसूरत"}',
    '{"en":"Botanical buttercream & couture sculpted finishes","kn":"ಕಲಾತ್ಮಕ ಬಟರ್‌ಕ್ರೀಮ್ ಮತ್ತು ಹೂವಿನ ವಿನ್ಯಾಸ","hi":"फ्लोरल बटरक्रीम और कलात्मक डिज़ाइन"}',
    'light', '#C89B6E', ARRAY['floral', 'vanilla', 'wedding'], 4
  )
ON CONFLICT (slug) DO NOTHING;

-- 4. Curated Catalog Products (Representative SKUs across all 4 categories)
INSERT INTO public.products (
  id, slug, sku, category_id, name_en, name_i18n, short_tagline_i18n, description_i18n,
  ingredients_i18n, allergens, storage_instructions_i18n,
  base_price, is_customizable, requires_photo_upload, requires_design_review, allows_cod,
  is_eggless_available, is_egg_available, eggless_surcharge, lead_time_hours, same_day_eligible,
  daily_stock_limit, stock_remaining, is_featured, is_hero_flavor, hero_flavor_label, hero_watermark_word,
  mood_tags, flavor_tags, occasion_tags, dna_layers
) VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'belgian-chocolate-truffle',
    'CT-CHOC-001',
    '11111111-1111-4111-8111-111111111101',
    'Chocolate Truffle',
    '{"en":"Chocolate Truffle","kn":"ಚಾಕೊಲೇಟ್ ಟ್ರಫಲ್","hi":"चॉकलेट ट्रफल"}',
    '{"en":"Rich. Smooth. Irresistible.","kn":"ಶ್ರೀಮಂತ. ಮೃದು. ಅವಿಸ್ಮರಣೀಯ.","hi":"रिच. स्मूद. बेमिसाल।"}',
    '{"en":"Layers of moist chocolate sponge, velvety Belgian ganache and a hint of roasted cocoa, finished with handcrafted dark chocolate curls.","kn":"ತೇವಾಂಶಭರಿತ ಚಾಕೊಲೇಟ್ ಸ್ಪಾಂಜ್, ಬೆಲ್ಜಿಯನ್ ಗನಾಶ್ ಮತ್ತು ಕೈಯಿಂದ ತಯಾರಿಸಿದ ಚಾಕೊಲೇಟ್ ಸುರುಳಿಗಳ ಪದರಗಳು.","hi":"नम चॉकलेट स्पंज, मखमली बेल्जियन गनाश और हस्तनिर्मित चॉकलेट कर्ल्स की परतें।"}',
    '{"en":"54% Belgian dark couverture chocolate, Dutch-processed cocoa, fresh dairy cream, unbleached flour, organic cane sugar.","kn":"54% ಬೆಲ್ಜಿಯನ್ ಡಾರ್ಕ್ ಚಾಕೊಲೇಟ್, ಕೋಕೋ, ತಾಜಾ ಕ್ರೀಮ್.","hi":"54% बेल्जियन डार्क चॉकलेट, कोको, ताज़ा क्रीम।"}',
    ARRAY['Dairy', 'Gluten', 'Soy'],
    '{"en":"Keep refrigerated between 4°C–6°C. Bring to room temperature 20 minutes before slicing.","kn":"4°C–6°C ನಲ್ಲಿ ಫ್ರಿಜ್‌ನಲ್ಲಿಡಿ. ಕತ್ತರಿಸುವ 20 ನಿಮಿಷ ಮೊದಲು ಹೊರಗಿಡಿ.","hi":"4°C–6°C पर फ्रिज में रखें। काटने से 20 मिनट पहले बाहर निकालें।"}',
    1299.00, TRUE, FALSE, FALSE, TRUE,
    TRUE, TRUE, 0.00, 4, TRUE,
    18, 18, TRUE, TRUE, 'Chocolate', 'CHOCOLATE',
    ARRAY['i-need-chocolate', 'im-celebrating'], ARRAY['chocolate'], ARRAY['birthday', 'anniversary'],
    '[
      {"number":"01","title":{"en":"Belgian Chocolate","kn":"ಬೆಲ್ಜಿಯನ್ ಚಾಕೊಲೇಟ್","hi":"बेल्जियन चॉकलेट"},"subtitle":{"en":"Rich & velvety ganache","kn":"ಶ್ರೀಮಂತ ಮತ್ತು ಮೃದು ಗನಾಶ್","hi":"रिच और मखमली गनाश"},"yPercent":18},
      {"number":"02","title":{"en":"Whipped Cream","kn":"ವಿಪ್ಡ್ ಕ್ರೀಮ್","hi":"व्हिप्ड क्रीम"},"subtitle":{"en":"Light & airy","kn":"ಹಗುರ ಮತ್ತು ಮೃದು","hi":"हल्की और एयरी"},"yPercent":38},
      {"number":"03","title":{"en":"Cocoa Sponge","kn":"ಕೋಕೋ ಸ್ಪಾಂಜ್","hi":"कोको स्पंज"},"subtitle":{"en":"Moist & soft","kn":"ತೇವ ಮತ್ತು ಮೃದು","hi":"नम और मुलायम"},"yPercent":58},
      {"number":"04","title":{"en":"Chocolate Crunch","kn":"ಚಾಕೊಲೇಟ್ ಕ್ರಂಚ್","hi":"चॉकलेट क्रंच"},"subtitle":{"en":"For that perfect bite","kn":"ಪರಿಪೂರ್ಣ ಸವಿಗಾಗಿ","hi":"परफेक्ट बाइट के लिए"},"yPercent":78}
    ]'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'madagascar-vanilla-bean',
    'CT-VAN-002',
    '11111111-1111-4111-8111-111111111101',
    'Madagascar Vanilla Bean',
    '{"en":"Madagascar Vanilla Bean","kn":"ಮಡಗಾಸ್ಕರ್ ವೆನಿಲ್ಲಾ ಬೀನ್","hi":"मेडागास्कर वनीला बीन"}',
    '{"en":"Silky. Floral. Timeless.","kn":"ಮೃದು. ಸುಗಂಧಿತ. ಸಾರ್ವಕಾಲಿಕ.","hi":"सिल्की. खुशबूदार. क्लासिक।"}',
    '{"en":"Featherlight vanilla pod sponge layered with whipped mascarpone Chantilly and white chocolate pearls.","kn":"ವೆನಿಲ್ಲಾ ಸ್ಪಾಂಜ್ ಜೊತೆ ಮಸ್ಕರ್ಪೋನ್ ಚಾಂಟಿಲ್ಲಿ ಮತ್ತು ವೈಟ್ ಚಾಕೊಲೇಟ್ ಮುತ್ತುಗಳು.","hi":"वनीला स्पंज और व्हिप्ड मस्करपोन चैंटिली की कोमल परतें।"}',
    '{"en":"Madagascar vanilla pods, cultured butter, mascarpone cream, white couverture.","kn":"ಮಡಗಾಸ್ಕರ್ ವೆನಿಲ್ಲಾ, ಬೆಣ್ಣೆ, ಮಸ್ಕರ್ಪೋನ್ ಕ್ರೀಮ್.","hi":"मेडागास्कर वनीला पॉड्स, मक्खन, मस्करपोन क्रीम।"}',
    ARRAY['Dairy', 'Gluten'],
    '{"en":"Keep refrigerated. Best enjoyed within 48 hours.","kn":"ಫ್ರಿಜ್‌ನಲ್ಲಿಡಿ. 48 ಗಂಟೆಗಳ ಒಳಗೆ ಸವಿಯಿರಿ.","hi":"फ्रिज में रखें। 48 घंटों के भीतर आनंद लें।"}',
    1149.00, TRUE, FALSE, FALSE, TRUE,
    TRUE, TRUE, 0.00, 4, TRUE,
    12, 12, FALSE, TRUE, 'Vanilla', 'VANILLA',
    ARRAY['i-want-something-beautiful', 'im-celebrating'], ARRAY['vanilla'], ARRAY['birthday', 'wedding'],
    '[]'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'mahabaleshwar-strawberry-velvet',
    'CT-STR-003',
    '11111111-1111-4111-8111-111111111101',
    'Strawberry Crème Gateau',
    '{"en":"Strawberry Crème Gateau","kn":"ಸ್ಟ್ರಾಬೆರಿ ಕ್ರೀಮ್ ಗೇಟೋ","hi":"स्ट्रॉबेरी क्रीम गैटो"}',
    '{"en":"Bright. Berry-kissed. Delicate.","kn":"ತಾಜಾ ಹಣ್ಣು. ಮೃದು ಕ್ರೀಮ್.","hi":"ताज़ा बेरी और कोमल क्रीम।"}',
    '{"en":"Sun-ripened strawberry compote folded into airy cream between tender almond-infused sponge layers.","kn":"ತಾಜಾ ಸ್ಟ್ರಾಬೆರಿ ಕಾಂಪೋಟ್ ಮತ್ತು ಬಾದಾಮಿ ಸ್ಪಾಂಜ್ ಪದರಗಳು.","hi":"ताज़ी स्ट्रॉबेरी कॉम्पोट और मुलायम स्पंज की परतें।"}',
    '{"en":"Fresh strawberries, mascarpone, almond flour, raw honey, dairy cream.","kn":"ತಾಜಾ ಸ್ಟ್ರಾಬೆರಿ, ಬಾದಾಮಿ ಹಿಟ್ಟು, ಕ್ರೀಮ್.","hi":"ताज़ा स्ट्रॉबेरी, बादाम का आटा, क्रीम।"}',
    ARRAY['Dairy', 'Gluten', 'Tree Nuts'],
    '{"en":"Refrigerate immediately. Serve chilled.","kn":"ತಕ್ಷಣ ಫ್ರಿಜ್‌ನಲ್ಲಿಡಿ.","hi":"तुरंत फ्रिज में रखें।"}',
    1349.00, TRUE, FALSE, FALSE, TRUE,
    TRUE, TRUE, 50.00, 5, TRUE,
    10, 10, FALSE, TRUE, 'Strawberry', 'STRAWBERRY',
    ARRAY['im-in-love', 'i-want-something-beautiful'], ARRAY['strawberry'], ARRAY['anniversary', 'birthday'],
    '[]'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    'crimson-red-velvet-royale',
    'CT-RED-004',
    '11111111-1111-4111-8111-111111111101',
    'Red Velvet Royale',
    '{"en":"Red Velvet Royale","kn":"ರೆಡ್ ವೆಲ್ವೆಟ್ ರಾಯಲ್","hi":"रेड वेलवेट रॉयल"}',
    '{"en":"Velvety. Tangy. Romantic.","kn":"ಮೃದು. ಪ್ರಣಯಮಯ.","hi":"मखमली. रिच. रोमांटिक।"}',
    '{"en":"Classic buttermilk cocoa crumb paired with Madagascar vanilla cream cheese frosting and ruby velvet dust.","kn":"ಬಟರ್‌ಮಿಲ್ಕ್ ಕೋಕೋ ಸ್ಪಾಂಜ್ ಮತ್ತು ಕ್ರೀಮ್ ಚೀಸ್ ಫ್ರಾಸ್ಟಿಂಗ್.","hi":"क्लासिक बटरमिल्क कोको स्पंज और क्रीम चीज़ फ्रॉस्टिंग।"}',
    '{"en":"Cultured cream cheese, buttermilk, organic cocoa, beetroot natural tint.","kn":"ಕ್ರೀಮ್ ಚೀಸ್, ಮಜ್ಜಿಗೆ, ಕೋಕೋ.","hi":"क्रीम चीज़, छाछ, कोको।"}',
    ARRAY['Dairy', 'Gluten'],
    '{"en":"Keep chilled. Softens gracefully 15 minutes before cutting.","kn":"ತಂಪಾಗಿಡಿ.","hi":"ठंडा रखें।"}',
    1399.00, TRUE, FALSE, FALSE, TRUE,
    TRUE, TRUE, 0.00, 4, TRUE,
    14, 14, FALSE, TRUE, 'Red Velvet', 'RED VELVET',
    ARRAY['im-in-love', 'im-celebrating'], ARRAY['red-velvet'], ARRAY['anniversary', 'wedding'],
    '[]'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222205',
    'atelier-two-tier-celebration',
    'CT-OCC-005',
    '11111111-1111-4111-8111-111111111102',
    'Atelier Two-Tier Celebration',
    '{"en":"Atelier Two-Tier Celebration","kn":"ಅಟೆಲಿಯರ್ ಟೂ-ಟೈರ್ ಸಂಭ್ರಮ","hi":"एटेलियर टू-टियर सेलिब्रेशन"}',
    '{"en":"Architectural florals & celebratory poise.","kn":"ಮದುವೆ ಮತ್ತು ವಿಶೇಷ ಸಂಭ್ರಮಕ್ಕಾಗಿ.","hi":"शादी और बड़े जश्न के लिए भव्य केक।"}',
    '{"en":"Two-tier bespoke celebration cake dressed in Swiss meringue buttercream, gold leaf accents, and seasonal edible blooms.","kn":"ಸ್ವಿಸ್ ಮೆರಿಂಗ್ ಬಟರ್‌ಕ್ರೀಮ್ ಮತ್ತು ಚಿನ್ನದ ಅಲಂಕಾರದ ಎರಡು ಹಂತದ ಕೇಕ್.","hi":"स्विस मेरिंग्यू बटरक्रीम और गोल्ड लीफ के साथ दो-टियर केक।"}',
    '{"en":"Cultured European butter, couverture chocolate, Madagascar vanilla, edible gold leaf.","kn":"ಯುರೋಪಿಯನ್ ಬೆಣ್ಣೆ, ಚಾಕೊಲೇಟ್, ವೆನಿಲ್ಲಾ.","hi":"बटर, चॉकलेट, वनीला, एडिबल गोल्ड लीफ।"}',
    ARRAY['Dairy', 'Gluten', 'Tree Nuts'],
    '{"en":"Deliver directly to celebration venue; keep in AC room.","kn":"ತಂಪಾದ ಸ್ಥಳದಲ್ಲಿಡಿ.","hi":"ठंडे स्थान पर रखें।"}',
    3899.00, TRUE, FALSE, TRUE, FALSE,
    TRUE, TRUE, 150.00, 24, FALSE,
    4, 4, FALSE, FALSE, NULL, 'CELEBRATE',
    ARRAY['i-want-something-beautiful', 'im-celebrating'], ARRAY['vanilla', 'chocolate'], ARRAY['wedding', 'anniversary'],
    '[]'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222206',
    'salted-caramel-fudge-brownie-box',
    'CT-DES-006',
    '11111111-1111-4111-8111-111111111103',
    'Salted Caramel Fudge Brownies',
    '{"en":"Salted Caramel Fudge Brownies","kn":"ಸಾಲ್ಟೆಡ್ ಕ್ಯಾರಮೆಲ್ ಬ್ರೌನಿ ಬಾಕ್ಸ್","hi":"सॉल्टेड कैरामेल फज ब्राउनी"}',
    '{"en":"Crinkly top. Molten fudge heart.","kn":"ಹೊರಗೆ ಗರಿಗರಿ, ಒಳಗೆ ಕರಗುವ ಚಾಕೊಲೇಟ್.","hi":"बाहर से क्रिस्प, अंदर से मखमली फज।"}',
    '{"en":"Box of 6 dark chocolate brownies swirled with sea-salt caramel and roasted hazelnuts.","kn":"ಸಮುದ್ರದ ಉಪ್ಪಿನ ಕ್ಯಾರಮೆಲ್ ಮತ್ತು ಹೇಜಲ್‌ನಟ್ ಬ್ರೌನಿಗಳ ಪೆಟ್ಟಿಗೆ.","hi":"सी-सॉल्ट कैरामेल और हेज़लनट के साथ 6 डार्क चॉकलेट ब्राउनी।"}',
    '{"en":"70% dark chocolate, sea-salt caramel, cultured butter, hazelnuts.","kn":"70% ಡಾರ್ಕ್ ಚಾಕೊಲೇಟ್, ಕ್ಯಾರಮೆಲ್, ಬಾದಾಮಿ.","hi":"70% डार्क चॉकलेट, कैरामेल, हेज़लनट।"}',
    ARRAY['Dairy', 'Gluten', 'Tree Nuts'],
    '{"en":"Store airtight up to 5 days; warm 10 seconds before serving.","kn":"ಗಾಳಿಯಾಡದ ಡಬ್ಬಿಯಲ್ಲಿ 5 ದಿನ ಇಡಬಹುದು.","hi":"एयरटाइट डिब्बे में 5 दिनों तक स्टोर करें।"}',
    649.00, FALSE, FALSE, FALSE, TRUE,
    TRUE, FALSE, 0.00, 2, TRUE,
    25, 25, FALSE, FALSE, NULL, 'DESSERTS',
    ARRAY['i-need-chocolate'], ARRAY['chocolate'], ARRAY['birthday'],
    '[]'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222207',
    'bespoke-edible-photo-cake',
    'CT-CUS-007',
    '11111111-1111-4111-8111-111111111104',
    'Bespoke Edible Photo Cake',
    '{"en":"Bespoke Edible Photo Cake","kn":"ಕಸ್ಟಮ್ ಎಡಿಬಲ್ ಫೋಟೋ ಕೇಕ್","hi":"कस्टम एडिबल फोटो केक"}',
    '{"en":"Your cherished memory printed in food-grade ink.","kn":"ನಿಮ್ಮ ನೆಚ್ಚಿನ ಫೋಟೋದೊಂದಿಗೆ ಕಸ್ಟಮ್ ಕೇಕ್.","hi":"आपकी खास तस्वीर के साथ कस्टम केक।"}',
    '{"en":"Upload a high-resolution photograph and select your sponge & frosting. Our pastry lead reviews every artwork before baking.","kn":"ನಿಮ್ಮ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಮತ್ತು ಫ್ಲೇವರ್ ಆಯ್ಕೆಮಾಡಿ.","hi":"अपनी फोटो अपलोड करें और मनपसंद फ्लेवर चुनें।"}',
    '{"en":"FDA-approved wafer icing sheet, edible vegetable inks, choice of Belgian chocolate or vanilla sponge.","kn":"ತಿನ್ನಬಹುದಾದ ಐಸಿಂಗ್ ಶೀಟ್ ಮತ್ತು ನೈಸರ್ಗಿಕ ಬಣ್ಣಗಳು.","hi":"एडिबल आइसिंग शीट और फूड-ग्रेड रंग।"}',
    ARRAY['Dairy', 'Gluten'],
    '{"en":"Keep away from moisture & direct sunlight; refrigerate at 5°C.","kn":"ತೇವಾಂಶದಿಂದ ದೂರವಿಡಿ.","hi":"नमी से दूर रखें और ठंडा रखें।"}',
    1599.00, TRUE, TRUE, TRUE, FALSE,
    TRUE, TRUE, 0.00, 24, FALSE,
    8, 8, FALSE, FALSE, NULL, 'BESPOKE',
    ARRAY['im-celebrating', 'im-in-love'], ARRAY['chocolate', 'vanilla'], ARRAY['birthday', 'anniversary'],
    '[]'::jsonb
  )
ON CONFLICT (slug) DO NOTHING;

-- 5. Product Variants (500g – 3kg & Box formats)
INSERT INTO public.product_variants (product_id, label, weight_grams, servings_text, price, sort_order) VALUES
  ('22222222-2222-4222-8222-222222222201', '500g', 500, '4–6 slices', 1299.00, 1),
  ('22222222-2222-4222-8222-222222222201', '1kg', 1000, '8–12 slices', 2399.00, 2),
  ('22222222-2222-4222-8222-222222222201', '1.5kg', 1500, '14–18 slices', 3499.00, 3),
  ('22222222-2222-4222-8222-222222222201', '2kg', 2000, '20–25 slices', 4599.00, 4),
  ('22222222-2222-4222-8222-222222222202', '500g', 500, '4–6 slices', 1149.00, 1),
  ('22222222-2222-4222-8222-222222222202', '1kg', 1000, '8–12 slices', 2149.00, 2),
  ('22222222-2222-4222-8222-222222222203', '500g', 500, '4–6 slices', 1349.00, 1),
  ('22222222-2222-4222-8222-222222222203', '1kg', 1000, '8–12 slices', 2499.00, 2),
  ('22222222-2222-4222-8222-222222222204', '500g', 500, '4–6 slices', 1399.00, 1),
  ('22222222-2222-4222-8222-222222222204', '1kg', 1000, '8–12 slices', 2599.00, 2),
  ('22222222-2222-4222-8222-222222222205', '2kg (2-Tier)', 2000, '20–25 slices', 3899.00, 1),
  ('22222222-2222-4222-8222-222222222205', '3kg (2-Tier)', 3000, '32–40 slices', 5699.00, 2),
  ('22222222-2222-4222-8222-222222222206', 'Box of 6', 450, '6 brownies', 649.00, 1),
  ('22222222-2222-4222-8222-222222222206', 'Box of 12', 900, '12 brownies', 1199.00, 2),
  ('22222222-2222-4222-8222-222222222207', '1kg', 1000, '8–12 slices', 1599.00, 1),
  ('22222222-2222-4222-8222-222222222207', '1.5kg', 1500, '14–18 slices', 2299.00, 2),
  ('22222222-2222-4222-8222-222222222207', '2kg', 2000, '20–25 slices', 2999.00, 3);

-- 6. Chocolates & Sweets + Celebration Add-Ons
INSERT INTO public.product_addons (slug, name_i18n, description_i18n, addon_type, price, sort_order) VALUES
  (
    'artisan-belgian-truffle-box-9',
    '{"en":"Artisanal Belgian Truffle Box (9 pcs)","kn":"ಬೆಲ್ಜಿಯನ್ ಟ್ರಫಲ್ಸ್ ಪೆಟ್ಟಿಗೆ (9)","hi":"बेल्जियन ट्रफल बॉक्स (9 पीस)"}',
    '{"en":"Hand-rolled dark, hazelnut praline & sea-salt caramel truffles.","kn":"ಕೈಯಿಂದ ತಯಾರಿಸಿದ ಡಾರ್ಕ್ ಮತ್ತು ಹೇಜಲ್‌ನಟ್ ಟ್ರಫಲ್ಸ್.","hi":"डार्क, हेज़लनट प्रालीन और सी-सॉल्ट ट्रफल्स।"}',
    'chocolate_sweet', 599.00, 1
  ),
  (
    'festive-patisserie-hamper',
    '{"en":"Festive Cocoa & Mithai Fusion Hamper","kn":"ಹಬ್ಬದ ಕೋಕೋ ಮತ್ತು ಸಿಹಿ ಹ್ಯಾಂಪರ್","hi":"फेस्टिव कोको और मिठाई हैम्पर"}',
    '{"en":"Curated brass-ribbon gift box of saffron bark, rose truffles & brownie bites.","kn":"ಕೇಸರಿ ಚಾಕೊಲೇಟ್ ಮತ್ತು ಟ್ರಫಲ್ಸ್ ಉಡುಗೊರೆ ಪೆಟ್ಟಿಗೆ.","hi":"केसर बार्क, रोज़ ट्रफल्स और ब्राउनी बाइट्स का गिफ्ट बॉक्स।"}',
    'chocolate_sweet', 1199.00, 2
  ),
  (
    'golden-sparkler-candle',
    '{"en":"Golden Sparkler Candle","kn":"ಗೋಲ್ಡನ್ ಸ್ಪಾರ್ಕ್ಲರ್ ಮೇಣದಬತ್ತಿ","hi":"गोल्डन स्पार्कलर कैंडल"}',
    '{"en":"Smokeless celebration sparkler.","kn":"ಸಂಭ್ರಮದ ಸ್ಪಾರ್ಕ್ಲರ್.","hi":"स्मोकलेस सेलिब्रेशन स्पार्कलर।"}',
    'candle', 79.00, 3
  ),
  (
    'acrylic-happy-birthday-topper',
    '{"en":"Gold Acrylic Celebration Topper","kn":"ಗೋಲ್ಡ್ ಅಕ್ರಿಲಿಕ್ ಟಾಪರ್","hi":"गोल्ड ऐक्रेलिक टॉपर"}',
    '{"en":"Reusable mirror-gold cake topper.","kn":"ಮರುಬಳಕೆ ಮಾಡಬಹುದಾದ ಗೋಲ್ಡ್ ಟಾಪರ್.","hi":"मिरर-गोल्ड केक टॉपर।"}',
    'topper', 149.00, 4
  ),
  (
    'wax-sealed-greeting-card',
    '{"en":"Linen Wax-Sealed Greeting Card","kn":"ಮೇಣದ ಸೀಲ್ ಶುಭಾಶಯ ಪತ್ರ","hi":"वैक्स-सील्ड ग्रीटिंग कार्ड"}',
    '{"en":"Hand-written message on textured cotton card.","kn":"ನಿಮ್ಮ ಸಂದೇಶದೊಂದಿಗೆ ಕೈಬರಹದ ಕಾರ್ಡ್.","hi":"आपके संदेश के साथ हस्तलिखित कार्ड।"}',
    'card', 49.00, 5
  )
ON CONFLICT (slug) DO NOTHING;

-- 7. Delivery Time Slots (Admin-editable)
INSERT INTO public.delivery_slots (label, start_time, end_time, is_midnight_slot, surcharge, max_orders, cutoff_hours_before) VALUES
  ('10:00 AM – 1:00 PM', '10:00', '13:00', FALSE, 0.00, 15, 2),
  ('1:00 PM – 4:00 PM', '13:00', '16:00', FALSE, 0.00, 15, 2),
  ('4:00 PM – 7:00 PM', '16:00', '19:00', FALSE, 0.00, 20, 2),
  ('7:00 PM – 10:00 PM', '19:00', '22:00', FALSE, 0.00, 18, 2),
  ('Midnight 11:00 PM – 12:00 AM', '23:00', '23:59', TRUE, 199.00, 8, 4);

-- 8. Default Promo Coupon (Admin-editable)
INSERT INTO public.coupons (code, description, discount_type, discount_value, max_discount, min_order_amount, first_order_only)
VALUES ('FIRSTSLICE', 'Welcome 10% off on your first CAKETATTVA celebration order (up to ₹250)', 'percent', 10.00, 250.00, 799.00, TRUE)
ON CONFLICT (code) DO NOTHING;
