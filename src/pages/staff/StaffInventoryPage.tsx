import { useEffect, useState } from 'react';
import { CakeSlice, Minus, Plus, Search, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { useAuth } from '@/context/AuthContext';
import type { AdminInventoryLog, AdminProductFull } from '@/types/adminV2';

export function StaffInventoryPage() {
  const { hasPermission } = useAuth();
  const [products, setProducts] = useState<AdminProductFull[]>([]);
  const [logs, setLogs] = useState<AdminInventoryLog[]>([]);
  const [query, setQuery] = useState('');
  const [reasonByVariant, setReasonByVariant] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);

  const canEditProduct = hasPermission('products.edit');
  const canAdjustStock = hasPermission('inventory.adjust_stock');

  async function load() {
    const [prods, logList] = await Promise.all([
      adminV2Service.listProducts(),
      adminV2Service.listInventoryLogs(),
    ]);
    setProducts(prods);
    setLogs(logList);
  }

  useEffect(() => {
    void load();
  }, []);

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.variants.some((v) => v.sku.toLowerCase().includes(q))
    );
  });

  async function handleAdjust(variantId: string, sku: string, delta: number) {
    const reason = (reasonByVariant[variantId] || '').trim();
    if (!reason) {
      setFeedback(`Please enter a reason note before adjusting stock for ${sku}.`);
      return;
    }
    await adminV2Service.logStockAdjustment({
      variantId,
      supplierId: null,
      changeQty: delta,
      reason,
    });
    setReasonByVariant((prev) => ({ ...prev, [variantId]: '' }));
    setFeedback(`${sku} adjusted by ${delta > 0 ? `+${delta}` : delta} (${reason}).`);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">
            {canAdjustStock ? 'Stock & Baking Capacity Operations' : 'Read-Only Catalog Inspection'}
          </p>
          <h1 className="display-h2 mt-1">Products &amp; Daily Inventory</h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-espresso-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by cake name or SKU…"
            className="w-full rounded-full border border-[var(--border-light-subtle)] bg-white pl-9 pr-4 py-2 text-xs"
          />
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-[var(--accent-gold-warm)]/40 bg-white px-4 py-2.5 text-xs font-medium flex items-center justify-between">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback(null)}>
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {filtered.map((prod) => (
          <div
            key={prod.id}
            className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--accent-gold-warm)] flex items-center gap-1">
                  <CakeSlice className="h-3 w-3" /> {prod.slug}
                </p>
                <h2 className="font-display text-2xl font-medium">{prod.name}</h2>
              </div>
              {canEditProduct ? (
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.toggleProductActive(prod.id, !prod.is_active);
                    setFeedback(`${prod.name} marked ${!prod.is_active ? 'Active' : 'Paused'}.`);
                    await load();
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                    prod.is_active
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)]'
                  }`}
                >
                  {prod.is_active ? 'Active on Storefront' : 'Paused'}
                </button>
              ) : (
                <span className="rounded-full bg-[var(--bg-cream-primary)] px-3 py-1 text-[11px] font-semibold">
                  {prod.is_active ? 'Active' : 'Paused'}
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {prod.variants.map((v) => {
                const isLow = v.stock_quantity <= v.low_stock_threshold;
                return (
                  <div
                    key={v.id}
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold">{v.weight_label}</span> ·{' '}
                        <span className="text-[var(--text-espresso-muted)]">{v.sku}</span> · ₹
                        {v.selling_price}
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isLow
                            ? 'bg-[var(--accent-berry-rose)]/15 text-[var(--accent-berry-rose)]'
                            : 'bg-[var(--bg-cream-primary)] text-[var(--text-espresso-primary)]'
                        }`}
                      >
                        Stock: {v.stock_quantity} / Cap {v.daily_baking_limit}
                      </span>
                    </div>

                    {canAdjustStock && (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          value={reasonByVariant[v.id] || ''}
                          onChange={(e) =>
                            setReasonByVariant((prev) => ({ ...prev, [v.id]: e.target.value }))
                          }
                          placeholder="Mandatory reason (e.g., Fresh morning batch)…"
                          className="flex-1 min-w-[160px] rounded-lg border border-[var(--border-light-subtle)] px-2.5 py-1 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => handleAdjust(v.id, v.sku, -1)}
                          aria-label={`Decrease stock for ${v.sku}`}
                          className="rounded-lg border border-[var(--border-light-subtle)] p-1.5 hover:bg-[var(--bg-cream-primary)]"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjust(v.id, v.sku, 5)}
                          className="rounded-lg bg-[var(--accent-cocoa-cta)] text-white px-2.5 py-1 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <Plus className="h-3 w-3" /> Restock +5
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Recent Inventory Logs */}
      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 space-y-3">
        <h2 className="font-display text-xl font-medium">Recent Stock Adjustment Logs</h2>
        <div className="divide-y divide-[var(--border-light-subtle)] text-xs">
          {logs.slice(0, 10).map((log) => (
            <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
              <div>
                <strong>{log.variant_sku || log.variant_id}</strong> ({log.change_qty > 0 ? `+${log.change_qty}` : log.change_qty}) —{' '}
                <span>{log.reason}</span>
              </div>
              <span className="text-[var(--text-espresso-muted)]">
                {new Date(log.created_at).toLocaleString('en-IN')}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
