import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Pencil, Trash2, Upload, Star, Layers, Tag, PackagePlus, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type {
  AdminBrand,
  AdminCategory,
  AdminDnaLayerInput,
  AdminGstRate,
  AdminInventoryLog,
  AdminProductFull,
  AdminProductImage,
  AdminProductVariant,
  AdminSubcategory,
  AdminSupplier,
} from '@/types/adminV2';

type CatalogTab = 'products' | 'inventory' | 'categories' | 'brands';

function isChocolatesOrSweetsCategory(cat?: AdminCategory): boolean {
  if (!cat) return false;
  const slug = cat.slug.toLowerCase();
  const name = cat.name.toLowerCase();
  return slug === 'chocolates-and-sweets' || name.includes('chocolate') || name.includes('sweet');
}

export function AdminCatalogPage() {
  const [tab, setTab] = useState<CatalogTab>('products');
  const [products, setProducts] = useState<AdminProductFull[]>([]);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [subcategories, setSubcategories] = useState<AdminSubcategory[]>([]);
  const [brands, setBrands] = useState<AdminBrand[]>([]);
  const [suppliers, setSuppliers] = useState<AdminSupplier[]>([]);
  const [gstRates, setGstRates] = useState<AdminGstRate[]>([]);
  const [invLogs, setInvLogs] = useState<AdminInventoryLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Product Modal State
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [pName, setPName] = useState('');
  const [pNameKn, setPNameKn] = useState('');
  const [pNameHi, setPNameHi] = useState('');
  const [pSlug, setPSlug] = useState('');
  const [pTagline, setPTagline] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pCatId, setPCatId] = useState('');
  const [pSubId, setPSubId] = useState('');
  const [pBrandId, setPBrandId] = useState('');
  const [pSupplierId, setPSupplierId] = useState('');
  const [pGstId, setPGstId] = useState('');
  const [pGstRate, setPGstRate] = useState<string>('');
  const [pTaxInclusive, setPTaxInclusive] = useState(true);
  const [pHsn, setPHsn] = useState('1905');
  const [pMrp, setPMrp] = useState(750);
  const [pPrice, setPPrice] = useState(650);
  const [pDiet, setPDiet] = useState<'eggless' | 'contains_egg'>('eggless');
  const [pCustom, setPCustom] = useState(true);
  const [pApproval, setPApproval] = useState(false);
  const [pLead, setPLead] = useState(4);
  const [pFeatured, setPFeatured] = useState(false);
  const [pMood, setPMood] = useState('i-need-chocolate');
  const [pImages, setPImages] = useState<AdminProductImage[]>([]);
  const [pDna, setPDna] = useState<AdminDnaLayerInput[]>([]);
  const [pVariants, setPVariants] = useState<AdminProductVariant[]>([]);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Restock Modal State
  const [restockVariant, setRestockVariant] = useState<AdminProductVariant | null>(null);
  const [restockQty, setRestockQty] = useState(10);
  const [restockSupplierId, setRestockSupplierId] = useState('');
  const [restockReason, setRestockReason] = useState('Fresh studio batch & ingredient restock');

  // Category & Brand quick forms
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catKn, setCatKn] = useState('');
  const [catHi, setCatHi] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catMood, setCatMood] = useState('i-need-chocolate');

  const [brandName, setBrandName] = useState('');
  const [brandSlug, setBrandSlug] = useState('');
  const [brandTagline, setBrandTagline] = useState('');

  async function loadAll() {
    setLoading(true);
    const [prods, cats, subs, brs, sups, gsts, logs] = await Promise.all([
      adminV2Service.listProducts(),
      adminV2Service.listCategories(),
      adminV2Service.listSubcategories(),
      adminV2Service.listBrands(),
      adminV2Service.listSuppliers(),
      adminV2Service.listGstRates(),
      adminV2Service.listInventoryLogs(),
    ]);
    setProducts(prods);
    setCategories(cats);
    setSubcategories(subs);
    setBrands(brs);
    setSuppliers(sups);
    setGstRates(gsts);
    setInvLogs(logs);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, []);

  function openNewProduct() {
    setEditingProductId(null);
    setPName('');
    setPNameKn('');
    setPNameHi('');
    setPSlug('');
    setPTagline('');
    setPDesc('');
    const initialCat = categories[0];
    const initialIsChoc = isChocolatesOrSweetsCategory(initialCat);
    setPCatId(initialCat?.id ?? '');
    setPSubId('');
    setPBrandId(brands[0]?.id ?? '');
    setPSupplierId(suppliers[0]?.id ?? '');
    setPGstId(
      (initialIsChoc ? gstRates.find((g) => g.hsn_code === '1806')?.id : gstRates[0]?.id) ?? '',
    );
    setPGstRate(initialIsChoc ? '18' : '5');
    setPTaxInclusive(true);
    setPHsn(initialIsChoc ? '1806' : '1905');
    setPMrp(750);
    setPPrice(650);
    setPDiet('eggless');
    setPCustom(!initialIsChoc);
    setPApproval(false);
    setPLead(4);
    setPFeatured(false);
    setPMood('i-need-chocolate');
    setPImages([]);
    setPDna(initialIsChoc ? [] : [{ number: '01', title: 'Belgian Chocolate', subtitle: 'Rich & velvety ganache' }]);
    setPVariants([
      {
        id: `pv-new-${Date.now()}`,
        product_id: '',
        sku: `CT-${Math.floor(1000 + Math.random() * 9000)}`,
        weight_label: '500g',
        dietary_type: 'eggless',
        flavor_option: 'Belgian Chocolate',
        color_finish: 'Classic Ganache',
        mrp: 750,
        selling_price: 650,
        stock_quantity: 10,
        daily_baking_limit: 20,
        low_stock_threshold: 3,
        is_active: true,
      },
    ]);
    setProductModalOpen(true);
  }

  function openEditProduct(p: AdminProductFull) {
    setEditingProductId(p.id);
    setPName(p.name);
    setPNameKn(p.name_i18n?.kn ?? '');
    setPNameHi(p.name_i18n?.hi ?? '');
    setPSlug(p.slug);
    setPTagline(p.tagline ?? '');
    setPDesc(p.description ?? '');
    setPCatId(p.category_id);
    setPSubId(p.subcategory_id ?? '');
    setPBrandId(p.brand_id ?? '');
    setPSupplierId(p.supplier_id ?? '');
    setPGstId(p.gst_rate_id ?? '');
    setPGstRate(p.gst_rate !== null && p.gst_rate !== undefined ? String(p.gst_rate) : '');
    setPTaxInclusive(p.is_tax_inclusive !== undefined ? p.is_tax_inclusive : true);
    setPHsn(p.hsn_code ?? '1905');
    setPMrp(p.base_mrp);
    setPPrice(p.base_price);
    setPDiet(p.dietary_default);
    setPCustom(p.is_customizable);
    setPApproval(p.requires_design_approval);
    setPLead(p.lead_time_hours);
    setPFeatured(p.is_featured);
    setPMood(p.mood_tag ?? '');
    setPImages(p.images);
    setPDna(p.dna_layers);
    setPVariants(p.variants);
    setProductModalOpen(true);
  }

  async function handleImageUpload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    try {
      const uploaded: AdminProductImage[] = [];
      for (const file of Array.from(files)) {
        const url = await adminV2Service.uploadProductImage(file);
        uploaded.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          product_id: editingProductId || '',
          image_url: url,
          alt_text: pName || file.name,
          display_order: pImages.length + uploaded.length,
          is_primary: pImages.length === 0 && uploaded.length === 0,
        });
      }
      setPImages((prev) => [...prev, ...uploaded]);
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleVariantImageUpload(idx: number, files: FileList | null) {
    if (!files || files.length === 0) return;
    setUploadingImg(true);
    try {
      const url = await adminV2Service.uploadProductImage(files[0]!);
      setPVariants((prev) => prev.map((v, i) => (i === idx ? { ...v, image_url: url } : v)));
    } finally {
      setUploadingImg(false);
    }
  }

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    const isChocCat = isChocolatesOrSweetsCategory(categories.find((c) => c.id === pCatId));
    await adminV2Service.upsertProduct({
      id: editingProductId ?? undefined,
      category_id: pCatId,
      subcategory_id: pSubId || null,
      brand_id: pBrandId || null,
      supplier_id: pSupplierId || null,
      slug: pSlug || pName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: pName,
      name_i18n: { en: pName, ...(pNameKn ? { kn: pNameKn } : {}), ...(pNameHi ? { hi: pNameHi } : {}) },
      tagline: isChocCat ? null : pTagline || null,
      description: pDesc || null,
      base_mrp: pMrp,
      base_price: pPrice,
      hsn_code: pHsn || null,
      gst_rate_id: pGstId || null,
      gst_rate: pGstRate !== '' ? Number(pGstRate) : null,
      is_tax_inclusive: pTaxInclusive,
      dietary_default: pDiet,
      is_customizable: pCustom,
      requires_design_approval: pApproval,
      lead_time_hours: pLead,
      is_featured: pFeatured,
      mood_tag: pMood || null,
      dna_layers: isChocCat ? [] : pDna,
      is_active: true,
      images: pImages,
      variants: pVariants,
    });
    setProductModalOpen(false);
    setFeedback(editingProductId ? `Updated ${pName}.` : `Created ${pName}.`);
    await loadAll();
  }

  async function handleRestockSubmit(e: FormEvent) {
    e.preventDefault();
    if (!restockVariant) return;
    await adminV2Service.logStockAdjustment({
      variantId: restockVariant.id,
      supplierId: restockSupplierId || null,
      changeQty: restockQty,
      reason: restockReason,
    });
    setFeedback(`Adjusted stock by ${restockQty >= 0 ? '+' : ''}${restockQty} for ${restockVariant.sku}.`);
    setRestockVariant(null);
    await loadAll();
  }

  const catById = new Map(categories.map((c) => [c.id, c]));
  const catNameById = new Map(categories.map((c) => [c.id, c.name]));
  const brandNameById = new Map(brands.map((b) => [b.id, b.name]));
  const isChocolatesSelected = isChocolatesOrSweetsCategory(catById.get(pCatId));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Merchandising &amp; Stock</p>
          <h1 className="display-h2 mt-1">Catalog, Variants &amp; Collections</h1>
        </div>
        {tab === 'products' && (
          <EditorialButton variant="solid-dark" onClick={openNewProduct}>
            <span className="inline-flex items-center gap-2">
              <Plus className="h-3.5 w-3.5" /> Add Product
            </span>
          </EditorialButton>
        )}
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-light-subtle)] pb-3">
        {(
          [
            { id: 'products', label: 'Products, Multi-Image & DNA' },
            { id: 'inventory', label: 'Variants, MRP Discounts & Logs' },
            { id: 'categories', label: 'Categories & Subcategories' },
            { id: 'brands', label: 'Brands / Collections' },
          ] as const
        ).map((tItem) => (
          <button
            key={tItem.id}
            type="button"
            onClick={() => setTab(tItem.id)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              tab === tItem.id
                ? 'bg-[var(--bg-espresso-deep)] text-white'
                : 'bg-white border border-[var(--border-light-subtle)] text-[var(--text-espresso-secondary)]'
            }`}
          >
            {tItem.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-sm text-[var(--text-espresso-secondary)] py-8">Loading catalog…</p>
      ) : (
        <>
          {/* TAB 1: PRODUCTS */}
          {tab === 'products' && (
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
                  <tr>
                    <th className="px-5 py-3.5">Product / Collection</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">MRP / Price</th>
                    <th className="px-5 py-3.5">Variants &amp; Images</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-light-subtle)]">
                  {products.map((p) => {
                    const discPct =
                      p.base_mrp > p.base_price
                        ? Math.round(((p.base_mrp - p.base_price) / p.base_mrp) * 100)
                        : 0;
                    return (
                      <tr key={p.id}>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            {p.images[0]?.image_url ? (
                              <img
                                src={p.images.find((i) => i.is_primary)?.image_url ?? p.images[0]?.image_url}
                                alt={p.name}
                                className="h-11 w-11 rounded-xl object-cover border border-[var(--border-light-subtle)] shrink-0"
                              />
                            ) : (
                              <div className="h-11 w-11 rounded-xl border border-[var(--border-light-subtle)] bg-[var(--bg-cream-primary)] flex items-center justify-center text-[10px] text-[var(--text-espresso-muted)] shrink-0">
                                No Img
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-sm">{p.name}</span>
                                {p.is_featured && <Star className="h-3.5 w-3.5 fill-[var(--accent-gold-warm)] text-[var(--accent-gold-warm)]" />}
                              </div>
                              <p className="text-[11px] text-[var(--text-espresso-muted)]">
                                {p.brand_id ? brandNameById.get(p.brand_id) : 'Signature'} · HSN {p.hsn_code || '—'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4">{catNameById.get(p.category_id) ?? '—'}</td>
                        <td className="px-5 py-4">
                          <span className="font-semibold text-sm">₹{p.base_price}</span>{' '}
                          {discPct > 0 && (
                            <span className="text-[11px] line-through text-[var(--text-espresso-muted)] ml-1">
                              ₹{p.base_mrp}
                            </span>
                          )}
                          {discPct > 0 && (
                            <span className="ml-1.5 rounded-full bg-[var(--accent-gold-warm)]/20 px-2 py-0.5 text-[10px] font-semibold">
                              {discPct}% OFF
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4">
                          {p.variants.length} variants · {p.images.length} images
                          {!isChocolatesOrSweetsCategory(catById.get(p.category_id)) &&
                            ` · ${p.dna_layers.length} DNA layers`}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <div className="inline-flex gap-2">
                            <button type="button" onClick={() => openEditProduct(p)} className="rounded-lg border p-1.5">
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!window.confirm(`Delete product "${p.name}"?`)) return;
                                await adminV2Service.deleteProduct(p.id);
                                setFeedback(`Deleted product ${p.name}.`);
                                await loadAll();
                              }}
                              className="rounded-lg border p-1.5 text-[var(--accent-berry-rose)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: VARIANTS, MRP DISCOUNTS & INVENTORY LOGS */}
          {tab === 'inventory' && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
                    <tr>
                      <th className="px-4 py-3">SKU / Product</th>
                      <th className="px-4 py-3">Spec (Weight / Diet / Finish)</th>
                      <th className="px-4 py-3">MRP / Selling / Disc%</th>
                      <th className="px-4 py-3">Stock / Daily Cap</th>
                      <th className="px-4 py-3 text-right">Restock</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-light-subtle)]">
                    {products.flatMap((p) =>
                      p.variants.map((v) => {
                        const disc = v.mrp > v.selling_price ? Math.round(((v.mrp - v.selling_price) / v.mrp) * 100) : 0;
                        const low = v.stock_quantity <= v.low_stock_threshold;
                        return (
                          <tr key={v.id}>
                            <td className="px-4 py-3">
                              <p className="font-semibold">{v.sku}</p>
                              <p className="text-[11px] text-[var(--text-espresso-muted)]">{p.name}</p>
                            </td>
                            <td className="px-4 py-3">
                              {v.weight_label} · {v.dietary_type} · {v.flavor_option || 'Classic'} ({v.color_finish || 'Std'})
                            </td>
                            <td className="px-4 py-3">
                              ₹{v.mrp} → <strong>₹{v.selling_price}</strong>{' '}
                              {disc > 0 && <span className="text-[var(--accent-gold-warm)] font-semibold">({disc}% off)</span>}
                            </td>
                            <td className="px-4 py-3">
                              <span className={low ? 'text-[var(--accent-berry-rose)] font-bold' : 'font-semibold'}>
                                {v.stock_quantity} in stock
                              </span>{' '}
                              / {v.daily_baking_limit} daily cap
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  setRestockVariant(v);
                                  setRestockSupplierId(suppliers[0]?.id ?? '');
                                }}
                                className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-cocoa-cta)] text-white px-3 py-1 font-semibold"
                              >
                                <PackagePlus className="h-3 w-3" /> Log Restock
                              </button>
                            </td>
                          </tr>
                        );
                      }),
                    )}
                  </tbody>
                </table>
              </div>

              {/* Inventory Logs */}
              <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 space-y-3">
                <h2 className="font-display text-xl font-medium">Inventory Adjustment Logs</h2>
                <div className="divide-y divide-[var(--border-light-subtle)] text-xs">
                  {invLogs.map((log) => (
                    <div key={log.id} className="py-2 flex items-center justify-between gap-4">
                      <div>
                        <span className="font-semibold">{log.variant_sku || log.variant_id}</span>:{' '}
                        <strong className={log.change_qty >= 0 ? 'text-emerald-700' : 'text-[var(--accent-berry-rose)]'}>
                          {log.change_qty >= 0 ? `+${log.change_qty}` : log.change_qty}
                        </strong>{' '}
                        — {log.reason} {log.supplier_name ? `(Supplier: ${log.supplier_name})` : ''}
                      </div>
                      <span className="text-[var(--text-espresso-muted)]">{log.created_at.slice(0, 10)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: CATEGORIES & SUBCATEGORIES */}
          {tab === 'categories' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminV2Service.upsertCategory({
                    id: editingCatId ?? undefined,
                    name: catName,
                    slug: catSlug || catName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                    name_i18n: { en: catName, ...(catKn ? { kn: catKn } : {}), ...(catHi ? { hi: catHi } : {}) },
                    description: null,
                    description_i18n: { en: '' },
                    mood_tag: catMood || null,
                    display_order: editingCatId
                      ? (catById.get(editingCatId)?.display_order ?? categories.length + 1)
                      : categories.length + 1,
                    is_active: true,
                  });
                  setFeedback(editingCatId ? `Updated category ${catName}.` : `Added category ${catName}.`);
                  setEditingCatId(null);
                  setCatName('');
                  setCatKn('');
                  setCatHi('');
                  setCatSlug('');
                  await loadAll();
                }}
                className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 text-xs items-end"
              >
                <input
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="Category Name (EN) *"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={catKn}
                  onChange={(e) => setCatKn(e.target.value)}
                  placeholder="Kannada (ಕನ್ನಡ)"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={catHi}
                  onChange={(e) => setCatHi(e.target.value)}
                  placeholder="Hindi (हिन्दी)"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={catMood}
                  onChange={(e) => setCatMood(e.target.value)}
                  placeholder="Mood Tag"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <div className="flex gap-2">
                  <EditorialButton type="submit" variant="solid-dark" className="flex-1">
                    {editingCatId ? 'Update Category' : '+ Add Category'}
                  </EditorialButton>
                  {editingCatId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(null);
                        setCatName('');
                        setCatKn('');
                        setCatHi('');
                        setCatSlug('');
                      }}
                      className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categories.map((cat) => (
                  <div key={cat.id} className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-sm">{cat.name}</p>
                        <p className="text-[11px] text-[var(--text-espresso-muted)]">
                          KN: {cat.name_i18n?.kn || '—'} · HI: {cat.name_i18n?.hi || '—'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(cat.id);
                            setCatName(cat.name);
                            setCatKn(cat.name_i18n?.kn || '');
                            setCatHi(cat.name_i18n?.hi || '');
                            setCatSlug(cat.slug);
                            setCatMood(cat.mood_tag || '');
                          }}
                          className="rounded-lg border p-1.5"
                          title="Edit category"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminV2Service.deleteCategory(cat.id);
                            await loadAll();
                          }}
                          className="text-[var(--accent-berry-rose)] p-1.5"
                          title="Delete category"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {subcategories
                        .filter((s) => s.category_id === cat.id)
                        .map((sub) => (
                          <span key={sub.id} className="rounded-full bg-[var(--bg-cream-primary)] px-2.5 py-0.5 text-[11px]">
                            {sub.name}
                          </span>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: BRANDS / COLLECTIONS */}
          {tab === 'brands' && (
            <div className="space-y-6">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await adminV2Service.upsertBrand({
                    name: brandName,
                    slug: brandSlug || brandName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                    tagline: brandTagline || null,
                    description: null,
                    logo_url: null,
                    display_order: brands.length + 1,
                    is_active: true,
                  });
                  setBrandName('');
                  setBrandSlug('');
                  setBrandTagline('');
                  await loadAll();
                }}
                className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs items-end"
              >
                <input
                  required
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="Collection / Brand Name *"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={brandSlug}
                  onChange={(e) => setBrandSlug(e.target.value)}
                  placeholder="Slug"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={brandTagline}
                  onChange={(e) => setBrandTagline(e.target.value)}
                  placeholder="Tagline"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <EditorialButton type="submit" variant="solid-dark">
                  + Add Collection
                </EditorialButton>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {brands.map((b) => (
                  <div key={b.id} className="rounded-2xl border border-[var(--border-light-subtle)] bg-white p-5 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <span className="inline-flex items-center gap-1 text-[10px] uppercase text-[var(--accent-gold-warm)] font-semibold">
                          <Tag className="h-3 w-3" /> /{b.slug}
                        </span>
                        <h3 className="font-display text-xl font-medium mt-0.5">{b.name}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminV2Service.deleteBrand(b.id);
                          await loadAll();
                        }}
                        className="text-[var(--accent-berry-rose)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-[var(--text-espresso-secondary)]">{b.tagline}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* PRODUCT + MULTI-IMAGE + DNA + VARIANTS MODAL */}
      {productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-2xl bg-[var(--bg-surface-card-light)] p-6 shadow-2xl max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-light-subtle)] pb-3">
              <h2 className="font-display text-2xl font-medium">
                {editingProductId ? `Edit ${pName}` : 'Create Patisserie Product'}
              </h2>
              <button type="button" onClick={() => setProductModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  required
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="Product Name (EN) *"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={pNameKn}
                  onChange={(e) => setPNameKn(e.target.value)}
                  placeholder="Name (Kannada)"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={pNameHi}
                  onChange={(e) => setPNameHi(e.target.value)}
                  placeholder="Name (Hindi)"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={pCatId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setPCatId(nextId);
                    const nextCat = catById.get(nextId);
                    if (isChocolatesOrSweetsCategory(nextCat)) {
                      setPTagline('');
                      setPDna([]);
                      setPCustom(false);
                      setPHsn('1806');
                      const gst18 = gstRates.find((g) => g.hsn_code === '1806');
                      if (gst18) setPGstId(gst18.id);
                    } else {
                      if (pHsn === '1806') {
                        setPHsn('1905');
                        const gst5 = gstRates.find((g) => g.hsn_code === '1905');
                        if (gst5) setPGstId(gst5.id);
                      }
                      if (pDna.length === 0) {
                        setPDna([{ number: '01', title: 'Belgian Chocolate', subtitle: 'Rich & velvety ganache' }]);
                      }
                    }
                  }}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      Category: {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={pSubId}
                  onChange={(e) => setPSubId(e.target.value)}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                >
                  <option value="">Subcategory (Optional)</option>
                  {subcategories
                    .filter((s) => s.category_id === pCatId)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                </select>
                <select
                  value={pBrandId}
                  onChange={(e) => setPBrandId(e.target.value)}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                >
                  <option value="">Brand / Collection</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={pSupplierId}
                  onChange={(e) => setPSupplierId(e.target.value)}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                >
                  <option value="">Primary Supplier</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <select
                  value={pGstId}
                  onChange={(e) => setPGstId(e.target.value)}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                >
                  <option value="">GST Rate Slab</option>
                  {gstRates.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.slab_name}
                    </option>
                  ))}
                </select>
                <select
                  value={pGstRate}
                  onChange={(e) => setPGstRate(e.target.value)}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                >
                  <option value="">Default GST %</option>
                  <option value="0">0% GST (Exempt)</option>
                  <option value="5">5% GST (Bakery / Cakes)</option>
                  <option value="12">12% GST</option>
                  <option value="18">18% GST (Chocolates / Gift)</option>
                  <option value="28">28% GST</option>
                </select>
                <input
                  value={pHsn}
                  onChange={(e) => setPHsn(e.target.value)}
                  placeholder="HSN Code"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Base MRP (₹)</label>
                  <input
                    type="number"
                    value={pMrp}
                    onChange={(e) => setPMrp(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    value={pPrice}
                    onChange={(e) => setPPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Dietary Default</label>
                  <select
                    value={pDiet}
                    onChange={(e) => setPDiet(e.target.value as 'eggless' | 'contains_egg')}
                    className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                  >
                    <option value="eggless">100% Eggless</option>
                    <option value="contains_egg">Contains Egg</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold mb-1">Lead Time (hrs)</label>
                  <input
                    type="number"
                    value={pLead}
                    onChange={(e) => setPLead(Number(e.target.value))}
                    className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                  />
                </div>
              </div>

              {!isChocolatesSelected && (
                <input
                  value={pTagline}
                  onChange={(e) => setPTagline(e.target.value)}
                  placeholder="Sensory Tagline (Rich. Smooth. Irresistible.)"
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
              )}
              <textarea
                rows={2}
                value={pDesc}
                onChange={(e) => setPDesc(e.target.value)}
                placeholder="Editorial Description"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
              />

              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={pCustom} onChange={(e) => setPCustom(e.target.checked)} /> Customizable
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={pApproval} onChange={(e) => setPApproval(e.target.checked)} /> Requires Design Approval
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={pFeatured} onChange={(e) => setPFeatured(e.target.checked)} /> Featured Spotlight
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={pTaxInclusive} onChange={(e) => setPTaxInclusive(e.target.checked)} /> Tax Inclusive Price
                </label>
              </div>

              {/* Multi-Image Uploader */}
              <div className="rounded-xl border border-dashed border-[var(--accent-gold-warm)] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase">Product Images (`product-media` bucket)</span>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white border px-3 py-1 font-semibold">
                    <Upload className="h-3 w-3" /> {uploadingImg ? 'Uploading…' : 'Upload Images'}
                    <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => handleImageUpload(e.target.files)} />
                  </label>
                </div>
                {pImages.length > 0 && (
                  <div className="flex flex-wrap gap-3">
                    {pImages.map((img, i) => (
                      <div key={img.id} className="relative rounded-xl border bg-white p-1.5 space-y-1">
                        <img src={img.image_url} alt="" className="h-16 w-16 rounded-lg object-cover" />
                        <div className="flex justify-between gap-1 text-[10px]">
                          <button
                            type="button"
                            onClick={() =>
                              setPImages((prev) => prev.map((x, idx) => ({ ...x, is_primary: idx === i })))
                            }
                            className={img.is_primary ? 'font-bold text-[var(--accent-gold-warm)]' : ''}
                          >
                            {img.is_primary ? 'Primary' : 'Set Primary'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setPImages((prev) => prev.filter((_, idx) => idx !== i))}
                            className="text-[var(--accent-berry-rose)]"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Cake DNA Layer Editor (not required for Chocolates & Sweets) */}
              {!isChocolatesSelected && (
                <div className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold uppercase inline-flex items-center gap-1.5">
                      <Layers className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> Interactive Cake DNA Layers
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPDna((prev) => [
                          ...prev,
                          { number: String(prev.length + 1).padStart(2, '0'), title: '', subtitle: '' },
                        ])
                      }
                      className="underline font-semibold"
                    >
                      + Add Layer
                    </button>
                  </div>
                  {pDna.map((layer, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        value={layer.number}
                        onChange={(e) =>
                          setPDna((prev) => prev.map((l, i) => (i === idx ? { ...l, number: e.target.value } : l)))
                        }
                        className="col-span-2 rounded-lg border px-2 py-1"
                      />
                      <input
                        placeholder="Layer Title"
                        value={layer.title}
                        onChange={(e) =>
                          setPDna((prev) => prev.map((l, i) => (i === idx ? { ...l, title: e.target.value } : l)))
                        }
                        className="col-span-4 rounded-lg border px-2 py-1"
                      />
                      <input
                        placeholder="Subtitle"
                        value={layer.subtitle}
                        onChange={(e) =>
                          setPDna((prev) => prev.map((l, i) => (i === idx ? { ...l, subtitle: e.target.value } : l)))
                        }
                        className="col-span-5 rounded-lg border px-2 py-1"
                      />
                      <button
                        type="button"
                        onClick={() => setPDna((prev) => prev.filter((_, i) => i !== idx))}
                        className="col-span-1 text-[var(--accent-berry-rose)]"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Variants */}
              <div className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold uppercase">Product Variants (Weight, Diet, MRP, Stock)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setPVariants((prev) => [
                        ...prev,
                        {
                          id: `pv-${Date.now()}`,
                          product_id: editingProductId || '',
                          sku: `CT-${Math.floor(1000 + Math.random() * 9000)}`,
                          weight_label: '1kg',
                          dietary_type: 'eggless',
                          flavor_option: 'Belgian Chocolate',
                          color_finish: 'Classic',
                          mrp: 1299,
                          selling_price: 1150,
                          stock_quantity: 10,
                          daily_baking_limit: 15,
                          low_stock_threshold: 3,
                          is_active: true,
                        },
                      ])
                    }
                    className="underline font-semibold"
                  >
                    + Add Variant
                  </button>
                </div>
                {pVariants.map((v, idx) => (
                  <div key={v.id} className="grid grid-cols-12 gap-1.5 items-center">
                    <div className="col-span-2 flex items-center gap-1.5">
                      {v.image_url ? (
                        <img
                          src={v.image_url}
                          alt={v.weight_label}
                          className="h-8 w-8 rounded-lg object-cover border border-[var(--border-light-subtle)] shrink-0"
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-lg border border-dashed border-[var(--border-light-subtle)] bg-[var(--bg-cream-primary)] shrink-0" />
                      )}
                      <label
                        title="Upload variant image"
                        className="cursor-pointer rounded-lg border border-[var(--border-light-subtle)] px-1.5 py-1 text-[10px] font-medium hover:bg-[var(--bg-cream-primary)]"
                      >
                        <Upload className="h-3 w-3" />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => void handleVariantImageUpload(idx, e.target.files)}
                        />
                      </label>
                    </div>
                    <input
                      placeholder="SKU"
                      value={v.sku}
                      onChange={(e) =>
                        setPVariants((prev) => prev.map((x, i) => (i === idx ? { ...x, sku: e.target.value } : x)))
                      }
                      className="col-span-2 rounded-lg border px-2 py-1"
                    />
                    <input
                      placeholder="Weight"
                      value={v.weight_label}
                      onChange={(e) =>
                        setPVariants((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, weight_label: e.target.value } : x)),
                        )
                      }
                      className="col-span-2 rounded-lg border px-2 py-1"
                    />
                    <input
                      type="number"
                      placeholder="MRP"
                      value={v.mrp}
                      onChange={(e) =>
                        setPVariants((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, mrp: Number(e.target.value) } : x)),
                        )
                      }
                      className="col-span-2 rounded-lg border px-2 py-1"
                    />
                    <input
                      type="number"
                      placeholder="Price"
                      value={v.selling_price}
                      onChange={(e) =>
                        setPVariants((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, selling_price: Number(e.target.value) } : x)),
                        )
                      }
                      className="col-span-2 rounded-lg border px-2 py-1"
                    />
                    <input
                      type="number"
                      placeholder="Stock"
                      value={v.stock_quantity}
                      onChange={(e) =>
                        setPVariants((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, stock_quantity: Number(e.target.value) } : x)),
                        )
                      }
                      className="col-span-1 rounded-lg border px-1.5 py-1"
                    />
                    <button
                      type="button"
                      onClick={() => setPVariants((prev) => prev.filter((_, i) => i !== idx))}
                      className="col-span-1 text-[var(--accent-berry-rose)] text-center"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <EditorialButton type="submit" variant="solid-dark">
                  Save Product
                </EditorialButton>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESTOCK LOG MODAL */}
      {restockVariant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface-card-light)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-2">
              <h2 className="font-display text-xl font-medium">Log Stock Adjustment ({restockVariant.sku})</h2>
              <button type="button" onClick={() => setRestockVariant(null)}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleRestockSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Quantity Change (+ add / - deduct)</label>
                <input
                  type="number"
                  required
                  value={restockQty}
                  onChange={(e) => setRestockQty(Number(e.target.value))}
                  className="w-full rounded-xl border bg-white px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Supplier</label>
                <select
                  value={restockSupplierId}
                  onChange={(e) => setRestockSupplierId(e.target.value)}
                  className="w-full rounded-xl border bg-white px-3 py-2"
                >
                  <option value="">Internal Kitchen Batch</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Reason</label>
                <input
                  required
                  value={restockReason}
                  onChange={(e) => setRestockReason(e.target.value)}
                  className="w-full rounded-xl border bg-white px-3 py-2"
                />
              </div>
              <div className="flex justify-end pt-2">
                <EditorialButton type="submit" variant="solid-dark">
                  Record Adjustment
                </EditorialButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
