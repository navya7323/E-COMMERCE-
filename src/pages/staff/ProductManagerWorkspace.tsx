import { useEffect, useState } from 'react';
import { CakeSlice, PackageCheck, X } from 'lucide-react';
import { adminService } from '@/lib/adminService';
import type { Category, Product } from '@/types/database';

/**
 * Product Manager Workspace (/staff/catalog)
 * Strictly scoped to catalog items, variants, categories, and daily stock limits.
 * Enforces RLS: no access to financials, orders, coupons, or RBAC settings.
 */
export function ProductManagerWorkspace() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadCatalog() {
    setLoading(true);
    const [prods, cats] = await Promise.all([adminService.listProducts(), adminService.listCategories()]);
    setProducts(prods);
    setCategories(cats);
    setLoading(false);
  }

  useEffect(() => {
    loadCatalog();
  }, []);

  const catName = new Map(categories.map((c) => [c.id, c.name_en]));

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Product Manager Scope</p>
        <h1 className="display-h2 mt-1">Catalog &amp; Daily Stock Limits</h1>
        <p className="text-xs text-[var(--text-espresso-secondary)] mt-1">
          Role-restricted view: manage active SKUs, pricing variants, and daily kitchen stock allocations.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[var(--text-espresso-secondary)]">Loading catalog…</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {products.map((p) => (
            <StockEditorCard
              key={p.id}
              product={p}
              categoryLabel={catName.get(p.category_id) ?? 'Patisserie'}
              onSave={async (remaining, limit) => {
                await adminService.updateProductStock(p.id, remaining, limit);
                setFeedback(`Updated stock limits for ${p.name_en}.`);
                await loadCatalog();
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function StockEditorCard({
  product,
  categoryLabel,
  onSave,
}: {
  product: Product;
  categoryLabel: string;
  onSave: (remaining: number, limit: number) => Promise<void>;
}) {
  const [remaining, setRemaining] = useState(product.stock_remaining ?? 0);
  const [limit, setLimit] = useState(product.daily_stock_limit ?? 0);

  return (
    <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-gold-warm)]">
            <CakeSlice className="h-3 w-3" /> {categoryLabel}
          </span>
          <h2 className="font-display text-2xl font-medium mt-0.5">{product.name_en}</h2>
          <p className="text-xs text-[var(--text-espresso-muted)]">SKU: {product.sku}</p>
        </div>
        <span className="rounded-full bg-[var(--bg-cream-primary)] px-3 py-1 text-xs font-semibold">
          ₹{product.base_price.toLocaleString('en-IN')}+
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(product.variants ?? []).map((v) => (
          <span
            key={v.id}
            className="rounded-full border border-[var(--border-light-subtle)] bg-white px-2.5 py-0.5 text-[11px]"
          >
            {v.label}: ₹{v.price}
          </span>
        ))}
      </div>

      <div className="pt-3 border-t border-[var(--border-light-subtle)] flex items-end justify-between gap-3">
        <div className="flex gap-3">
          <div>
            <label className="block text-[10px] uppercase font-semibold text-[var(--text-espresso-muted)] mb-1">
              Stock Left
            </label>
            <input
              type="number"
              min={0}
              value={remaining}
              onChange={(e) => setRemaining(Number(e.target.value))}
              className="w-20 rounded-xl border border-[var(--border-light-subtle)] bg-white px-2.5 py-1.5 text-xs font-semibold"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase font-semibold text-[var(--text-espresso-muted)] mb-1">
              Daily Cap
            </label>
            <input
              type="number"
              min={0}
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="w-20 rounded-xl border border-[var(--border-light-subtle)] bg-white px-2.5 py-1.5 text-xs font-semibold"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSave(remaining, limit)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-cocoa-cta)] text-white px-4 py-2 text-xs font-semibold"
        >
          <PackageCheck className="h-3.5 w-3.5" /> Save Stock
        </button>
      </div>
    </div>
  );
}
