export interface CatalogMediaSpec {
  primary: string;
  gallery: string[];
  variants?: Record<string, string>;
}

const IMG = {
  truffle: '/images/products/belgian-chocolate-truffle.jpg',
  truffle1kg: '/images/products/belgian-chocolate-truffle-1kg.jpg',
  truffle2kg: '/images/products/belgian-chocolate-truffle-2kg.jpg',
  hazelnut: '/images/products/belgian-hazelnut-praline-crunch.jpg',
  vanilla: '/images/products/madagascar-vanilla-bean.jpg',
  redVelvet: '/images/products/crimson-red-velvet-royale.jpg',
  strawberry: '/images/products/mahabaleshwar-strawberry-velvet.jpg',
  twoTier: '/images/products/atelier-two-tier-celebration.jpg',
  birthdayCrown: '/images/products/golden-confetti-birthday-crown.svg',
  rosePistachio: '/images/products/rose-pistachio-anniversary-gateau.jpg',
  operaCoffee: '/images/products/opera-coffee-ganache-pastry-duo.jpg',
  photoCake: '/images/products/bespoke-edible-photo-cake.jpg',
  botanical: '/images/products/sculpted-botanical-theme-cake.svg',
};

export const PRODUCT_MEDIA_BY_SLUG: Record<string, CatalogMediaSpec> = {
  // 1. Chocolate Cakes
  'almond-delight': { primary: IMG.hazelnut, gallery: [IMG.hazelnut, IMG.truffle1kg] },
  'cappuccino-chocolate': { primary: IMG.operaCoffee, gallery: [IMG.operaCoffee, IMG.truffle] },
  'choco-mocca': { primary: IMG.truffle1kg, gallery: [IMG.truffle1kg, IMG.operaCoffee] },
  cocotail: { primary: IMG.truffle2kg, gallery: [IMG.truffle2kg, IMG.truffle] },
  'crunchy-bubblegum': { primary: IMG.birthdayCrown, gallery: [IMG.birthdayCrown, IMG.truffle] },
  hazelnutela: { primary: IMG.hazelnut, gallery: [IMG.hazelnut, IMG.truffle2kg] },
  magique: { primary: IMG.truffle, gallery: [IMG.truffle, IMG.truffle1kg] },
  'nutty-delight': { primary: IMG.hazelnut, gallery: [IMG.hazelnut, IMG.truffle1kg] },
  'rich-truffle': { primary: IMG.truffle2kg, gallery: [IMG.truffle2kg, IMG.truffle1kg, IMG.truffle] },
  'rock-this-love': { primary: IMG.redVelvet, gallery: [IMG.redVelvet, IMG.truffle2kg] },
  truffle: { primary: IMG.truffle, gallery: [IMG.truffle, IMG.truffle1kg, IMG.truffle2kg] },

  // 2. Fresh Cream Cakes
  'black-forest': { primary: IMG.truffle1kg, gallery: [IMG.truffle1kg, IMG.strawberry] },
  'choco-chips': { primary: IMG.truffle, gallery: [IMG.truffle, IMG.truffle1kg] },
  'fruit-of-forest': { primary: IMG.strawberry, gallery: [IMG.strawberry, IMG.botanical] },
  'german-black-forest': { primary: IMG.truffle2kg, gallery: [IMG.truffle2kg, IMG.redVelvet] },
  'litchi-caramel': { primary: IMG.birthdayCrown, gallery: [IMG.birthdayCrown, IMG.vanilla] },
  pineapple: { primary: IMG.vanilla, gallery: [IMG.vanilla, IMG.birthdayCrown] },
  rainbow: { primary: IMG.botanical, gallery: [IMG.botanical, IMG.twoTier] },
  'red-velvet': { primary: IMG.redVelvet, gallery: [IMG.redVelvet, IMG.rosePistachio] },
  'white-forest': { primary: IMG.vanilla, gallery: [IMG.vanilla, IMG.twoTier] },

  // 3. Cheese Cakes
  'blueberry-cheese-cake': { primary: IMG.strawberry, gallery: [IMG.strawberry, IMG.vanilla] },
  'marble-cheese-cake': { primary: IMG.operaCoffee, gallery: [IMG.operaCoffee, IMG.vanilla] },
  'new-york-cheese-cake': { primary: IMG.vanilla, gallery: [IMG.vanilla, IMG.twoTier] },

  // 4. Mousse Cakes
  'chocolate-coffee-mousse-cake': { primary: IMG.operaCoffee, gallery: [IMG.operaCoffee, IMG.truffle] },
  'chocolate-mousse-cake': { primary: IMG.truffle, gallery: [IMG.truffle, IMG.truffle1kg] },
  'hazelnut-mousse-cake': { primary: IMG.hazelnut, gallery: [IMG.hazelnut, IMG.truffle] },
  'trio-mousse-cake': { primary: IMG.truffle2kg, gallery: [IMG.truffle2kg, IMG.vanilla] },

  // 5. Photo Cakes
  'almond-delight-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.hazelnut] },
  'cappuccino-chocolate-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.operaCoffee] },
  'choco-mocca-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.truffle1kg] },
  'cocotail-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.truffle2kg] },
  'crunchy-bubblegum-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.birthdayCrown] },
  'hazelnutela-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.hazelnut] },
  'magique-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.truffle] },
  'nutty-delight-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.hazelnut] },
  'rich-truffle-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.truffle2kg] },
  'rock-this-love-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.redVelvet] },
  'truffle-photo-cake': { primary: IMG.photoCake, gallery: [IMG.photoCake, IMG.truffle] },
};

export function resolveProductPrimaryImage(
  slug: string,
  currentUrl?: string | null,
): string | null {
  if (currentUrl && currentUrl.trim().length > 0) return currentUrl;
  return PRODUCT_MEDIA_BY_SLUG[slug]?.primary ?? null;
}

export function resolveProductGallery(slug: string, currentGallery?: string[]): string[] {
  if (currentGallery && currentGallery.length > 0) return currentGallery;
  return PRODUCT_MEDIA_BY_SLUG[slug]?.gallery ?? [];
}

export function resolveVariantImage(
  slug: string,
  skuOrSuffix?: string | null,
  currentVariantImageUrl?: string | null,
  fallbackProductImageUrl?: string | null,
): string | null {
  if (currentVariantImageUrl && currentVariantImageUrl.trim().length > 0) {
    return currentVariantImageUrl;
  }
  const spec = PRODUCT_MEDIA_BY_SLUG[slug];
  if (skuOrSuffix && spec?.variants?.[skuOrSuffix]) {
    return spec.variants[skuOrSuffix]!;
  }
  return resolveProductPrimaryImage(slug, fallbackProductImageUrl);
}
