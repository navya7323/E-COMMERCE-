import {
  resolveProductGallery,
  resolveProductPrimaryImage,
  resolveVariantImage,
} from '@/lib/productMedia';
import type { Category, Product, ProductVariant } from '@/types/database';
import type { AdminCategory, AdminProductFull } from '@/types/adminV2';

export interface MenuCategoryDef {
  id: string;
  slug: string;
  name: string;
  description: string;
  moodTag: string;
  displayOrder: number;
}

export interface MenuProductDef {
  id: string;
  slug: string;
  name: string;
  categorySlug: 'chocolate-cakes' | 'fresh-cream-cakes' | 'cheese-cakes' | 'mousse-cakes' | 'photo-cakes';
  pastries?: number;
  small?: number;
  large?: number;
  fancyCake?: number;
  photoRs?: number;
  isFeatured?: boolean;
  moodTag: string;
  tagline: string;
  description: string;
}

export const MENU_CATEGORIES: MenuCategoryDef[] = [
  {
    id: 'cat-choc',
    slug: 'chocolate-cakes',
    name: 'Chocolate Cakes',
    description: 'Rich chocolate ganache, nutty praline, and signature truffle creations.',
    moodTag: 'i-need-chocolate',
    displayOrder: 1,
  },
  {
    id: 'cat-fresh',
    slug: 'fresh-cream-cakes',
    name: 'Fresh Cream Cakes',
    description: 'Light whipped fresh cream layer cakes, classics, and fruit favorites.',
    moodTag: 'im-celebrating',
    displayOrder: 2,
  },
  {
    id: 'cat-cheese',
    slug: 'cheese-cakes',
    name: 'Cheese Cakes',
    description: 'Velvety baked and chilled studio cheesecakes in Small & Large sizes.',
    moodTag: 'i-want-something-beautiful',
    displayOrder: 3,
  },
  {
    id: 'cat-mousse',
    slug: 'mousse-cakes',
    name: 'Mousse Cakes',
    description: 'Airy chocolate, hazelnut, coffee, and trio mousse gateaux.',
    moodTag: 'i-need-chocolate',
    displayOrder: 4,
  },
  {
    id: 'cat-photo',
    slug: 'photo-cakes',
    name: 'Photo Cakes',
    description: 'Edible photo celebration cakes crafted on your favorite chocolate flavors.',
    moodTag: 'im-celebrating',
    displayOrder: 5,
  },
];

export const MENU_PRODUCTS: MenuProductDef[] = [
  // 1. CHOCOLATE CAKES
  {
    id: '11111111-1111-4111-9111-111111111001',
    slug: 'almond-delight',
    name: 'Almond Delight',
    categorySlug: 'chocolate-cakes',
    pastries: 65,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'i-need-chocolate',
    tagline: 'Roasted almonds folded into velvety chocolate.',
    description: 'Moist cocoa sponge layered with silky chocolate cream and toasted almond crunch.',
  },
  {
    id: '11111111-1111-4111-9111-111111111002',
    slug: 'cappuccino-chocolate',
    name: 'Cappuccino Chocolate',
    categorySlug: 'chocolate-cakes',
    pastries: 74,
    small: 400,
    large: 780,
    fancyCake: 880,
    moodTag: 'i-need-chocolate',
    tagline: 'Roasted coffee froth meets dark chocolate.',
    description: 'Espresso-kissed chocolate sponge layered with creamy cappuccino truffle frosting.',
  },
  {
    id: '11111111-1111-4111-9111-111111111003',
    slug: 'choco-mocca',
    name: 'Choco Mocca',
    categorySlug: 'chocolate-cakes',
    pastries: 55,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'i-need-chocolate',
    tagline: 'Rich mocha cream over soft cocoa layers.',
    description: 'Classic chocolate sponge infused with smooth coffee mocha cream.',
  },
  {
    id: '11111111-1111-4111-9111-111111111004',
    slug: 'cocotail',
    name: 'Cocotail',
    categorySlug: 'chocolate-cakes',
    pastries: 74,
    small: 390,
    large: 760,
    fancyCake: 860,
    moodTag: 'im-celebrating',
    tagline: 'Signature dark and milk chocolate medley.',
    description: 'Multi-textured chocolate cake blended with rich truffle, mousse, and cocoa shavings.',
  },
  {
    id: '11111111-1111-4111-9111-111111111005',
    slug: 'crunchy-bubblegum',
    name: 'Crunchy Bubblegum',
    categorySlug: 'chocolate-cakes',
    pastries: 58,
    small: 350,
    large: 680,
    fancyCake: 780,
    moodTag: 'im-celebrating',
    tagline: 'Playful crunch wrapped in smooth chocolate.',
    description: 'Chocolate sponge layered with crunchy wafer pearls and bubblegum-note cream.',
  },
  {
    id: '11111111-1111-4111-9111-111111111006',
    slug: 'hazelnutela',
    name: 'Hazelnutela',
    categorySlug: 'chocolate-cakes',
    pastries: 74,
    small: 400,
    large: 780,
    fancyCake: 880,
    moodTag: 'i-need-chocolate',
    tagline: 'Hazelnut praline & creamy chocolate spread.',
    description: 'Silky hazelnut chocolate ganache layered over soft chocolate sponge with roasted nut crunch.',
  },
  {
    id: '11111111-1111-4111-9111-111111111007',
    slug: 'magique',
    name: 'Magique',
    categorySlug: 'chocolate-cakes',
    pastries: 65,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'i-want-something-beautiful',
    tagline: 'Light whipped truffle with glossy finish.',
    description: 'Signature dual-chocolate sponge finished with silky ganache swirls.',
  },
  {
    id: '11111111-1111-4111-9111-111111111008',
    slug: 'nutty-delight',
    name: 'Nutty Delight',
    categorySlug: 'chocolate-cakes',
    pastries: 74,
    small: 400,
    large: 780,
    fancyCake: 880,
    moodTag: 'i-need-chocolate',
    tagline: 'Loaded with roasted nuts & chocolate truffle.',
    description: 'Roasted almonds, cashews, and hazelnuts nestled in rich dark chocolate cream.',
  },
  {
    id: '11111111-1111-4111-9111-111111111009',
    slug: 'rich-truffle',
    name: 'Rich Truffle',
    categorySlug: 'chocolate-cakes',
    pastries: 58,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'i-need-chocolate',
    tagline: 'Deep, intense chocolate truffle ganache.',
    description: 'Double dark chocolate truffle layers finished with mirror-smooth cocoa glaze.',
  },
  {
    id: '11111111-1111-4111-9111-111111111010',
    slug: 'rock-this-love',
    name: 'Rock This Love',
    categorySlug: 'chocolate-cakes',
    small: 360,
    large: 710,
    fancyCake: 810,
    moodTag: 'im-in-love',
    tagline: 'Crunchy praline & rich romance chocolate.',
    description: 'Layered chocolate cake with crispy hazelnut croquant and glossy ganache finish.',
  },
  {
    id: '11111111-1111-4111-9111-111111111011',
    slug: 'truffle',
    name: 'Truffle',
    categorySlug: 'chocolate-cakes',
    pastries: 58,
    small: 340,
    large: 660,
    fancyCake: 760,
    isFeatured: true,
    moodTag: 'i-need-chocolate',
    tagline: 'Rich. Smooth. Irresistible.',
    description: 'Layers of moist chocolate sponge, velvety Belgian ganache and dark chocolate curls.',
  },

  // 2. FRESH CREAM CAKES
  {
    id: '11111111-1111-4111-9111-111111111012',
    slug: 'black-forest',
    name: 'Black Forest',
    categorySlug: 'fresh-cream-cakes',
    pastries: 52,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'im-celebrating',
    tagline: 'Classic cherries, fresh cream & chocolate flakes.',
    description: 'Airy chocolate sponge soaked with cherry syrup, fresh whipped cream, and dark chocolate curls.',
  },
  {
    id: '11111111-1111-4111-9111-111111111013',
    slug: 'choco-chips',
    name: 'Choco Chips',
    categorySlug: 'fresh-cream-cakes',
    pastries: 55,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'i-need-chocolate',
    tagline: 'Fresh cream topped with crunchy chocochips.',
    description: 'Soft chocolate sponge with fresh whipped cream generously studded with chocolate chips.',
  },
  {
    id: '11111111-1111-4111-9111-111111111014',
    slug: 'fruit-of-forest',
    name: 'Fruit of Forest',
    categorySlug: 'fresh-cream-cakes',
    pastries: 58,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'i-want-something-beautiful',
    tagline: 'Fresh seasonal berries & orchard fruit cream.',
    description: 'Tender vanilla sponge layered with light dairy cream and mixed fruit compote.',
  },
  {
    id: '11111111-1111-4111-9111-111111111015',
    slug: 'german-black-forest',
    name: 'German Black Forest',
    categorySlug: 'fresh-cream-cakes',
    pastries: 55,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'im-celebrating',
    tagline: 'Rich cocoa, whipped cream & dark cherry.',
    description: 'Authentic German-style chocolate cream cake with layered cherry preserve and shaved chocolate.',
  },
  {
    id: '11111111-1111-4111-9111-111111111016',
    slug: 'litchi-caramel',
    name: 'Litchi Caramel',
    categorySlug: 'fresh-cream-cakes',
    pastries: 74,
    small: 390,
    large: 770,
    fancyCake: 870,
    moodTag: 'i-want-something-beautiful',
    tagline: 'Juicy litchi pieces & golden caramel cream.',
    description: 'Delicate vanilla sponge layered with chilled whipped cream, litchi fruit, and caramel.',
  },
  {
    id: '11111111-1111-4111-9111-111111111017',
    slug: 'pineapple',
    name: 'Pineapple',
    categorySlug: 'fresh-cream-cakes',
    pastries: 45,
    small: 280,
    large: 540,
    fancyCake: 640,
    moodTag: 'im-celebrating',
    tagline: 'Fresh, juicy, timeless pineapple cream.',
    description: 'Featherlight vanilla sponge layered with pineapple titbits and fresh dairy cream.',
  },
  {
    id: '11111111-1111-4111-9111-111111111018',
    slug: 'rainbow',
    name: 'Rainbow',
    categorySlug: 'fresh-cream-cakes',
    pastries: 55,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'im-celebrating',
    tagline: 'Vibrant multi-colored celebration sponge.',
    description: 'Six cheerful pastel sponge layers dressed in silky vanilla fresh cream.',
  },
  {
    id: '11111111-1111-4111-9111-111111111019',
    slug: 'red-velvet',
    name: 'Red Velvet',
    categorySlug: 'fresh-cream-cakes',
    pastries: 74,
    small: 400,
    large: 780,
    fancyCake: 880,
    moodTag: 'im-in-love',
    tagline: 'Velvety ruby crumb & creamy frosting.',
    description: 'Classic crimson cocoa sponge paired with whipped cream cheese vanilla frosting.',
  },
  {
    id: '11111111-1111-4111-9111-111111111020',
    slug: 'white-forest',
    name: 'White Forest',
    categorySlug: 'fresh-cream-cakes',
    pastries: 55,
    small: 340,
    large: 660,
    fancyCake: 760,
    moodTag: 'i-want-something-beautiful',
    tagline: 'Ivory white chocolate curls & cherry.',
    description: 'Fluffy vanilla sponge layered with fresh cream, cherries, and white chocolate shavings.',
  },

  // 3. CHEESE CAKES
  {
    id: '11111111-1111-4111-9111-111111111021',
    slug: 'blueberry-cheese-cake',
    name: 'Blueberry Cheese Cake',
    categorySlug: 'cheese-cakes',
    small: 600,
    large: 1200,
    moodTag: 'i-want-something-beautiful',
    tagline: 'Creamy cheesecake crowned with blueberry compote.',
    description: 'Rich cream cheese body on buttery biscuit crust topped with wild blueberry glaze.',
  },
  {
    id: '11111111-1111-4111-9111-111111111022',
    slug: 'marble-cheese-cake',
    name: 'Marble Cheese Cake',
    categorySlug: 'cheese-cakes',
    small: 600,
    large: 1200,
    moodTag: 'i-need-chocolate',
    tagline: 'Swirled dark chocolate & classic cream cheese.',
    description: 'Velvety cream cheese swirled with Belgian dark chocolate over a crisp biscuit crust.',
  },
  {
    id: '11111111-1111-4111-9111-111111111023',
    slug: 'new-york-cheese-cake',
    name: 'New York Cheese Cake',
    categorySlug: 'cheese-cakes',
    small: 600,
    large: 1200,
    moodTag: 'i-want-something-beautiful',
    tagline: 'Dense, baked, classic vanilla cheesecake.',
    description: 'Authentic baked cream cheese cake with hints of Madagascar vanilla and golden crust.',
  },

  // 4. MOUSSE CAKES
  {
    id: '11111111-1111-4111-9111-111111111024',
    slug: 'chocolate-coffee-mousse-cake',
    name: 'Chocolate Coffee Mousse Cake',
    categorySlug: 'mousse-cakes',
    small: 500,
    large: 1000,
    moodTag: 'i-need-chocolate',
    tagline: 'Light espresso mousse & dark chocolate.',
    description: 'Whipped dark chocolate and aromatic coffee mousse layered over cocoa sponge.',
  },
  {
    id: '11111111-1111-4111-9111-111111111025',
    slug: 'chocolate-mousse-cake',
    name: 'Chocolate Mousse Cake',
    categorySlug: 'mousse-cakes',
    small: 500,
    large: 1000,
    moodTag: 'i-need-chocolate',
    tagline: 'Cloud-soft dark chocolate mousse gateau.',
    description: 'Silky aerated chocolate mousse over tender sponge finished with cocoa dust.',
  },
  {
    id: '11111111-1111-4111-9111-111111111026',
    slug: 'hazelnut-mousse-cake',
    name: 'Hazelnut Mousse Cake',
    categorySlug: 'mousse-cakes',
    small: 500,
    large: 1000,
    moodTag: 'i-need-chocolate',
    tagline: 'Airy gianduja hazelnut chocolate mousse.',
    description: 'Lightly whipped roasted hazelnut chocolate mousse with praline crunch notes.',
  },
  {
    id: '11111111-1111-4111-9111-111111111027',
    slug: 'trio-mousse-cake',
    name: 'Trio Mousse Cake',
    categorySlug: 'mousse-cakes',
    small: 500,
    large: 1000,
    moodTag: 'i-want-something-beautiful',
    tagline: 'Triple layer of dark, milk & white mousse.',
    description: 'Three distinct velvety mousse tiers crafted in dark, milk, and white couverture.',
  },

  // 5. PHOTO CAKES
  {
    id: '11111111-1111-4111-9111-111111111028',
    slug: 'almond-delight-photo-cake',
    name: 'Almond Delight (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 810,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Almond Delight chocolate cake.',
    description: 'Custom high-resolution edible image printed on Almond Delight chocolate layer cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111029',
    slug: 'cappuccino-chocolate-photo-cake',
    name: 'Cappuccino Chocolate (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 930,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Cappuccino Chocolate cake.',
    description: 'Custom high-resolution edible image printed on rich Cappuccino Chocolate cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111030',
    slug: 'choco-mocca-photo-cake',
    name: 'Choco Mocca (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 810,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Choco Mocca cake.',
    description: 'Custom high-resolution edible image printed on Choco Mocca sponge cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111031',
    slug: 'cocotail-photo-cake',
    name: 'Cocotail (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 910,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Cocotail chocolate cake.',
    description: 'Custom high-resolution edible image printed on signature Cocotail cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111032',
    slug: 'crunchy-bubblegum-photo-cake',
    name: 'Crunchy Bubblegum (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 830,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Crunchy Bubblegum cake.',
    description: 'Custom high-resolution edible image printed on Crunchy Bubblegum cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111033',
    slug: 'hazelnutela-photo-cake',
    name: 'Hazelnutela (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 930,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Hazelnutela chocolate cake.',
    description: 'Custom high-resolution edible image printed on Hazelnutela praline cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111034',
    slug: 'magique-photo-cake',
    name: 'Magique (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 810,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Magique chocolate cake.',
    description: 'Custom high-resolution edible image printed on Magique signature cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111035',
    slug: 'nutty-delight-photo-cake',
    name: 'Nutty Delight (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 930,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Nutty Delight chocolate cake.',
    description: 'Custom high-resolution edible image printed on Nutty Delight chocolate cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111036',
    slug: 'rich-truffle-photo-cake',
    name: 'Rich Truffle (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 810,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on Rich Truffle cake.',
    description: 'Custom high-resolution edible image printed on Rich Truffle ganache cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111037',
    slug: 'rock-this-love-photo-cake',
    name: 'Rock This Love (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 860,
    moodTag: 'im-in-love',
    tagline: 'Edible photo print on Rock This Love cake.',
    description: 'Custom high-resolution edible image printed on Rock This Love celebration cake.',
  },
  {
    id: '11111111-1111-4111-9111-111111111038',
    slug: 'truffle-photo-cake',
    name: 'Truffle (Photo Cake)',
    categorySlug: 'photo-cakes',
    photoRs: 810,
    moodTag: 'im-celebrating',
    tagline: 'Edible photo print on signature Truffle cake.',
    description: 'Custom high-resolution edible image printed on classic Truffle cake.',
  },
];

const CAT_BY_SLUG = new Map(MENU_CATEGORIES.map((c) => [c.slug, c]));

export function buildMenuVariantSpecs(p: MenuProductDef) {
  const list: { label: string; skuCode: string; price: number; weightGrams: number; servings: string }[] = [];
  const baseCode = p.slug.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (p.small !== undefined) {
    list.push({ label: 'Small', skuCode: `CT-${baseCode}-SML`, price: p.small, weightGrams: 500, servings: '500g · 4–6 slices' });
  }
  if (p.large !== undefined) {
    list.push({ label: 'Large', skuCode: `CT-${baseCode}-LRG`, price: p.large, weightGrams: 1000, servings: '1kg · 8–12 slices' });
  }
  if (p.fancyCake !== undefined) {
    list.push({ label: 'Fancy Cake', skuCode: `CT-${baseCode}-FNC`, price: p.fancyCake, weightGrams: 1000, servings: 'Designer Finish' });
  }
  if (p.pastries !== undefined) {
    list.push({ label: 'Pastries', skuCode: `CT-${baseCode}-PST`, price: p.pastries, weightGrams: 120, servings: '1 Pastry Cut Piece' });
  }
  if (p.photoRs !== undefined) {
    list.push({ label: 'Photo Cake', skuCode: `CT-${baseCode}-PHT`, price: p.photoRs, weightGrams: 1000, servings: '1kg · Edible Photo' });
  }
  return list;
}

export function getSeedAdminCategories(): AdminCategory[] {
  return MENU_CATEGORIES.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    name_i18n: { en: c.name },
    description: c.description,
    description_i18n: { en: c.description },
    mood_tag: c.moodTag,
    display_order: c.displayOrder,
    is_active: true,
  }));
}

export function getSeedAdminProducts(): AdminProductFull[] {
  return MENU_PRODUCTS.map((p) => {
    const cat = CAT_BY_SLUG.get(p.categorySlug)!;
    const isPhoto = p.categorySlug === 'photo-cakes';
    const specs = buildMenuVariantSpecs(p);
    const basePrice = specs[0]?.price ?? 500;
    const primaryImg = resolveProductPrimaryImage(p.slug);
    const galleryImgs = resolveProductGallery(p.slug);
    const adminImages = (galleryImgs.length > 0 ? galleryImgs : primaryImg ? [primaryImg] : []).map(
      (url, idx) => ({
        id: `img-${p.slug}-${idx + 1}`,
        product_id: p.id,
        image_url: url,
        alt_text: p.name,
        display_order: idx + 1,
        is_primary: idx === 0,
      }),
    );

    return {
      id: p.id,
      category_id: cat.id,
      subcategory_id: null,
      brand_id: 'br-sig',
      supplier_id: 'sup-1',
      slug: p.slug,
      name: p.name,
      name_i18n: { en: p.name },
      tagline: p.tagline,
      description: p.description,
      base_mrp: basePrice,
      base_price: basePrice,
      hsn_code: '1905',
      gst_rate_id: 'gst-5',
      dietary_default: 'eggless',
      is_customizable: true,
      requires_design_approval: isPhoto,
      lead_time_hours: isPhoto ? 24 : 4,
      is_featured: Boolean(p.isFeatured),
      mood_tag: p.moodTag,
      dna_layers: p.isFeatured
        ? [
            { number: '01', title: 'Belgian Chocolate', subtitle: 'Rich & velvety ganache' },
            { number: '02', title: 'Whipped Cream', subtitle: 'Light & airy' },
            { number: '03', title: 'Cocoa Sponge', subtitle: 'Moist & soft' },
            { number: '04', title: 'Chocolate Crunch', subtitle: 'For that perfect bite' },
          ]
        : [],
      is_active: true,
      images: adminImages,
      variants: specs.map((v, idx) => ({
        id: `pv-${p.slug}-${idx + 1}`,
        product_id: p.id,
        sku: v.skuCode,
        weight_label: v.label,
        dietary_type: 'eggless',
        flavor_option: p.name,
        color_finish: v.servings,
        mrp: v.price,
        selling_price: v.price,
        stock_quantity: 12,
        daily_baking_limit: 20,
        low_stock_threshold: 3,
        is_active: true,
      })),
    };
  });
}

export function getSeedPreviewCategories(nowIso: string): Category[] {
  return MENU_CATEGORIES.map((c) => ({
    id: c.id,
    slug: c.slug,
    name_en: c.name,
    name_i18n: { en: c.name },
    description_i18n: { en: c.description },
    parent_id: null,
    category_type: 'primary',
    image_url: null,
    sort_order: c.displayOrder,
    is_active: true,
    created_at: nowIso,
  }));
}

export function getSeedPreviewProducts(nowIso: string): Product[] {
  return MENU_PRODUCTS.map((p) => {
    const cat = CAT_BY_SLUG.get(p.categorySlug)!;
    const isPhoto = p.categorySlug === 'photo-cakes';
    const specs = buildMenuVariantSpecs(p);
    const basePrice = specs[0]?.price ?? 500;
    const primaryImg = resolveProductPrimaryImage(p.slug);
    const galleryImgs = resolveProductGallery(p.slug);
    const variants: ProductVariant[] = specs.map((v, idx) => ({
      id: `var-${p.slug}-${idx + 1}`,
      product_id: p.id,
      label: v.label,
      weight_grams: v.weightGrams,
      servings_text: v.servings,
      price: v.price,
      compare_at_price: null,
      sku_suffix: v.skuCode,
      image_url: resolveVariantImage(p.slug, v.skuCode, null, primaryImg),
      sort_order: idx + 1,
      is_active: true,
    }));

    return {
      id: p.id,
      slug: p.slug,
      sku: specs[0]?.skuCode || p.slug.toUpperCase(),
      category_id: cat.id,
      subcategory_id: null,
      name_en: p.name,
      name_i18n: { en: p.name },
      short_tagline_i18n: { en: p.tagline },
      description_i18n: { en: p.description },
      ingredients_i18n: { en: 'Artisanal Belgian couverture, fresh dairy cream, unbleached flour' },
      allergens: ['Dairy', 'Gluten'],
      storage_instructions_i18n: { en: 'Keep refrigerated at 4°C–6°C' },
      hsn_code: '1905',
      gst_rate_override: null,
      base_price: basePrice,
      compare_at_price: null,
      is_customizable: true,
      requires_photo_upload: isPhoto,
      requires_design_review: isPhoto,
      allows_cod: !isPhoto,
      is_eggless_available: true,
      is_egg_available: true,
      eggless_surcharge: 0,
      lead_time_hours: isPhoto ? 24 : 4,
      same_day_eligible: !isPhoto,
      daily_stock_limit: 20,
      stock_remaining: 12,
      is_featured: Boolean(p.isFeatured),
      is_hero_flavor: ['truffle', 'hazelnutela', 'red-velvet', 'fruit-of-forest'].includes(p.slug),
      hero_flavor_label: p.name,
      hero_watermark_word: p.name.toUpperCase(),
      mood_tags: [p.moodTag],
      flavor_tags: [p.categorySlug],
      occasion_tags: isPhoto ? ['birthday', 'anniversary'] : ['birthday'],
      dna_layers: [],
      turntable_frames: galleryImgs,
      primary_image_url: primaryImg,
      gallery_urls: galleryImgs,
      rating_avg: 4.9,
      review_count: 18,
      is_active: true,
      created_at: nowIso,
      updated_at: nowIso,
      variants,
    };
  });
}
