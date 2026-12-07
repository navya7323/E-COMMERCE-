export interface CatalogMediaSpec {
  primary: string;
  gallery: string[];
  variants?: Record<string, string>;
}

const IMG = {
  // Chocolate Cakes
  almondDelight: '/images/products/almond-delight.jpg',
  cappuccinoChocolate: '/images/products/cappuccino-chocolate.jpg',
  chocoMocca: '/images/products/choco-mocca.jpg',
  cocotail: '/images/products/cocotail.jpg',
  crunchyBubblegum: '/images/products/crunchy-bubblegum.jpg',
  hazelnutela: '/images/products/belgian-hazelnut-praline-crunch.jpg',
  magique: '/images/products/magique.jpg',
  nuttyDelight: '/images/products/nutty-delight.jpg',
  richTruffle: '/images/products/rich-truffle-studio.jpg',
  richTruffleAlt: '/images/products/rich-truffle.jpg',
  rockThisLove: '/images/products/rock-this-love.jpg',
  truffle: '/images/products/belgian-chocolate-truffle.jpg',
  truffle1kg: '/images/products/belgian-chocolate-truffle-1kg.jpg',
  truffle2kg: '/images/products/belgian-chocolate-truffle-2kg.jpg',

  // Fresh Cream Cakes
  blackForest: '/images/products/black-forest.jpg',
  chocoChips: '/images/products/choco-chips-studio.jpg',
  chocoChipsAlt: '/images/products/choco-chips.jpg',
  fruitOfForest: '/images/products/fruit-of-forest.jpg',
  germanBlackForest: '/images/products/german-black-forest.jpg',
  litchiCaramel: '/images/products/litchi-caramel-studio.jpg',
  litchiCaramelAlt: '/images/products/litchi-caramel.jpg',
  pineapple: '/images/products/pineapple-studio.jpg',
  pineappleAlt: '/images/products/pineapple.jpg',
  rainbow: '/images/products/rainbow-studio.jpg',
  rainbowAlt: '/images/products/rainbow.jpg',
  redVelvet: '/images/products/crimson-red-velvet-royale.jpg',
  whiteForest: '/images/products/white-forest-studio.jpg',
  whiteForestAlt: '/images/products/white-forest.jpg',

  // Cheese Cakes
  blueberryCheese: '/images/products/blueberry-cheese-cake.jpg',
  marbleCheese: '/images/products/marble-cheese-cake.jpg',
  newYorkCheese: '/images/products/new-york-cheese-cake.jpg',

  // Mousse Cakes
  chocoCoffeeMousse: '/images/products/chocolate-coffee-mousse-cake.jpg',
  chocoMousse: '/images/products/chocolate-mousse-cake.jpg',
  hazelnutMousse: '/images/products/hazelnut-mousse-cake-studio.jpg',
  hazelnutMousseAlt: '/images/products/hazelnut-mousse-cake.jpg',
  trioMousse: '/images/products/trio-mousse-cake.jpg',

  // Photo Cakes
  photoAlmond: '/images/products/photo-cake-almond-nutty.jpg',
  photoCappuccino: '/images/products/photo-cake-coffee-mocha.jpg',
  photoChocoMocca: '/images/products/photo-cake-choco-mocca.jpg',
  photoCocotail: '/images/products/belgian-chocolate-truffle-2kg.jpg',
  photoBubblegum: '/images/products/atelier-two-tier-celebration.jpg',
  photoHazelnut: '/images/products/photo-cake-playful-celebration.jpg',
  photoMagique: '/images/products/photo-cake-magique.jpg',
  photoNutty: '/images/products/photo-cake-nutty.jpg',
  photoRichTruffle: '/images/products/belgian-chocolate-truffle-1kg.jpg',
  photoRockLove: '/images/products/photo-cake-romantic-love.jpg',
  photoTruffle: '/images/products/bespoke-edible-photo-cake.jpg',

  // Supporting Gallery Extras
  vanilla: '/images/products/madagascar-vanilla-bean.jpg',
  strawberry: '/images/products/mahabaleshwar-strawberry-velvet.jpg',
  rosePistachio: '/images/products/rose-pistachio-anniversary-gateau.jpg',
  operaCoffee: '/images/products/opera-coffee-ganache-pastry-duo.jpg',
  twoTier: '/images/products/atelier-two-tier-celebration.jpg',
};

export const PRODUCT_MEDIA_BY_SLUG: Record<string, CatalogMediaSpec> = {
  // 1. Chocolate Cakes
  'almond-delight': { primary: IMG.almondDelight, gallery: [IMG.almondDelight, IMG.hazelnutela] },
  'cappuccino-chocolate': { primary: IMG.cappuccinoChocolate, gallery: [IMG.cappuccinoChocolate, IMG.operaCoffee] },
  'choco-mocca': { primary: IMG.chocoMocca, gallery: [IMG.chocoMocca, IMG.cappuccinoChocolate] },
  cocotail: { primary: IMG.cocotail, gallery: [IMG.cocotail, IMG.truffle2kg] },
  'crunchy-bubblegum': { primary: IMG.crunchyBubblegum, gallery: [IMG.crunchyBubblegum, IMG.truffle] },
  hazelnutela: { primary: IMG.hazelnutela, gallery: [IMG.hazelnutela, IMG.truffle2kg] },
  magique: { primary: IMG.magique, gallery: [IMG.magique, IMG.truffle1kg] },
  'nutty-delight': { primary: IMG.nuttyDelight, gallery: [IMG.nuttyDelight, IMG.hazelnutela] },
  'rich-truffle': { primary: IMG.richTruffle, gallery: [IMG.richTruffle, IMG.richTruffleAlt, IMG.truffle2kg, IMG.truffle] },
  'rock-this-love': { primary: IMG.rockThisLove, gallery: [IMG.rockThisLove, IMG.redVelvet] },
  truffle: { primary: IMG.truffle, gallery: [IMG.truffle, IMG.truffle1kg, IMG.truffle2kg] },

  // 2. Fresh Cream Cakes
  'black-forest': { primary: IMG.blackForest, gallery: [IMG.blackForest, IMG.germanBlackForest] },
  'choco-chips': { primary: IMG.chocoChips, gallery: [IMG.chocoChips, IMG.chocoChipsAlt, IMG.truffle] },
  'fruit-of-forest': { primary: IMG.fruitOfForest, gallery: [IMG.fruitOfForest, IMG.strawberry] },
  'german-black-forest': { primary: IMG.germanBlackForest, gallery: [IMG.germanBlackForest, IMG.blackForest] },
  'litchi-caramel': { primary: IMG.litchiCaramel, gallery: [IMG.litchiCaramel, IMG.litchiCaramelAlt, IMG.vanilla] },
  pineapple: { primary: IMG.pineapple, gallery: [IMG.pineapple, IMG.pineappleAlt, IMG.vanilla] },
  rainbow: { primary: IMG.rainbow, gallery: [IMG.rainbow, IMG.rainbowAlt, IMG.twoTier] },
  'red-velvet': { primary: IMG.redVelvet, gallery: [IMG.redVelvet, IMG.rosePistachio] },
  'white-forest': { primary: IMG.whiteForest, gallery: [IMG.whiteForest, IMG.whiteForestAlt, IMG.vanilla] },

  // 3. Cheese Cakes
  'blueberry-cheese-cake': { primary: IMG.blueberryCheese, gallery: [IMG.blueberryCheese, IMG.newYorkCheese] },
  'marble-cheese-cake': { primary: IMG.marbleCheese, gallery: [IMG.marbleCheese, IMG.newYorkCheese] },
  'new-york-cheese-cake': { primary: IMG.newYorkCheese, gallery: [IMG.newYorkCheese, IMG.vanilla] },

  // 4. Mousse Cakes
  'chocolate-coffee-mousse-cake': { primary: IMG.chocoCoffeeMousse, gallery: [IMG.chocoCoffeeMousse, IMG.operaCoffee] },
  'chocolate-mousse-cake': { primary: IMG.chocoMousse, gallery: [IMG.chocoMousse, IMG.truffle] },
  'hazelnut-mousse-cake': { primary: IMG.hazelnutMousse, gallery: [IMG.hazelnutMousse, IMG.hazelnutMousseAlt, IMG.hazelnutela] },
  'trio-mousse-cake': { primary: IMG.trioMousse, gallery: [IMG.trioMousse, IMG.truffle2kg] },

  // 5. Photo Cakes
  'almond-delight-photo-cake': { primary: IMG.photoAlmond, gallery: [IMG.photoAlmond, IMG.almondDelight] },
  'cappuccino-chocolate-photo-cake': { primary: IMG.photoCappuccino, gallery: [IMG.photoCappuccino, IMG.cappuccinoChocolate] },
  'choco-mocca-photo-cake': { primary: IMG.photoChocoMocca, gallery: [IMG.photoChocoMocca, IMG.chocoMocca] },
  'cocotail-photo-cake': { primary: IMG.photoCocotail, gallery: [IMG.photoCocotail, IMG.cocotail] },
  'crunchy-bubblegum-photo-cake': { primary: IMG.photoBubblegum, gallery: [IMG.photoBubblegum, IMG.crunchyBubblegum] },
  'hazelnutela-photo-cake': { primary: IMG.photoHazelnut, gallery: [IMG.photoHazelnut, IMG.hazelnutela] },
  'magique-photo-cake': { primary: IMG.photoMagique, gallery: [IMG.photoMagique, IMG.magique] },
  'nutty-delight-photo-cake': { primary: IMG.photoNutty, gallery: [IMG.photoNutty, IMG.nuttyDelight] },
  'rich-truffle-photo-cake': { primary: IMG.photoRichTruffle, gallery: [IMG.photoRichTruffle, IMG.richTruffle] },
  'rock-this-love-photo-cake': { primary: IMG.photoRockLove, gallery: [IMG.photoRockLove, IMG.rockThisLove] },
  'truffle-photo-cake': { primary: IMG.photoTruffle, gallery: [IMG.photoTruffle, IMG.truffle] },
};

export function resolveProductPrimaryImage(
  slug: string,
  currentUrl?: string | null,
): string | null {
  const mapped = PRODUCT_MEDIA_BY_SLUG[slug]?.primary ?? null;
  // User-supplied *-studio.jpg images always override earlier DB/demo placeholders
  if (mapped && mapped.endsWith('-studio.jpg')) {
    return mapped;
  }
  if (currentUrl && currentUrl.trim().length > 0) {
    // Preserve custom admin-uploaded images (e.g., Supabase Storage URLs),
    // while upgrading older static seeded /images/products/ paths to each flavor's dedicated photo.
    if (!currentUrl.startsWith('/images/products/') || !mapped) {
      return currentUrl;
    }
  }
  return mapped;
}

export function resolveProductGallery(slug: string, currentGallery?: string[]): string[] {
  const mapped = PRODUCT_MEDIA_BY_SLUG[slug]?.gallery ?? [];
  if (mapped[0]?.endsWith('-studio.jpg')) {
    return mapped;
  }
  if (currentGallery && currentGallery.length > 0) {
    const hasCustomUpload = currentGallery.some((u) => !u.startsWith('/images/products/'));
    if (hasCustomUpload || mapped.length === 0) {
      return currentGallery;
    }
  }
  return mapped;
}

export function resolveVariantImage(
  slug: string,
  skuOrSuffix?: string | null,
  currentVariantImageUrl?: string | null,
  fallbackProductImageUrl?: string | null,
): string | null {
  const spec = PRODUCT_MEDIA_BY_SLUG[slug];
  if (spec?.primary.endsWith('-studio.jpg')) {
    return spec.primary;
  }
  if (
    currentVariantImageUrl &&
    currentVariantImageUrl.trim().length > 0 &&
    !currentVariantImageUrl.startsWith('/images/products/')
  ) {
    return currentVariantImageUrl;
  }
  if (skuOrSuffix && spec?.variants?.[skuOrSuffix]) {
    return spec.variants[skuOrSuffix]!;
  }
  return resolveProductPrimaryImage(slug, fallbackProductImageUrl);
}
