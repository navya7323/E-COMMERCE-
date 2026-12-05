import { useEffect, useState, type FormEvent } from 'react';
import { ReceiptIndianRupee, Plus, Trash2 } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminGstRate } from '@/types/adminV2';

export function AdminTaxSettingsPage() {
  const [rates, setRates] = useState<AdminGstRate[]>([]);
  const [slabName, setSlabName] = useState('');
  const [hsnCode, setHsnCode] = useState('1905');
  const [cgst, setCgst] = useState(2.5);
  const [sgst, setSgst] = useState(2.5);
  const [igst, setIgst] = useState(5);

  async function load() {
    setRates(await adminV2Service.listGstRates());
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: FormEvent) {
    e.preventDefault();
    await adminV2Service.upsertGstRate({
      slab_name: slabName,
      hsn_code: hsnCode,
      cgst_percent: cgst,
      sgst_percent: sgst,
      igst_percent: igst,
      is_active: true,
    });
    setSlabName('');
    await load();
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow-label text-[var(--text-espresso-muted)]">Tax Configuration</p>
        <h1 className="display-h2 mt-1">GST Slabs &amp; HSN Codes</h1>
      </div>

      <form
        onSubmit={handleAdd}
        className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 shadow-card-subtle grid grid-cols-1 sm:grid-cols-6 gap-3 items-end text-xs"
      >
        <div className="sm:col-span-2">
          <label className="block font-semibold mb-1">Tax Slab Name</label>
          <input
            required
            value={slabName}
            onChange={(e) => setSlabName(e.target.value)}
            placeholder="e.g., Bakery & Pastries (5%)"
            className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">HSN Code</label>
          <input
            required
            value={hsnCode}
            onChange={(e) => setHsnCode(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">CGST %</label>
          <input
            type="number"
            step="0.25"
            value={cgst}
            onChange={(e) => setCgst(Number(e.target.value))}
            className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">SGST %</label>
          <input
            type="number"
            step="0.25"
            value={sgst}
            onChange={(e) => setSgst(Number(e.target.value))}
            className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
        </div>
        <div>
          <label className="block font-semibold mb-1">IGST %</label>
          <input
            type="number"
            step="0.5"
            value={igst}
            onChange={(e) => setIgst(Number(e.target.value))}
            className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
          />
        </div>
        <div className="sm:col-span-6 flex justify-end">
          <EditorialButton type="submit" variant="solid-dark">
            <span className="inline-flex items-center gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Add GST Slab
            </span>
          </EditorialButton>
        </div>
      </form>

      <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] overflow-x-auto shadow-card-subtle">
        <table className="w-full text-left text-xs">
          <thead className="bg-[var(--bg-cream-soft)] uppercase tracking-[0.1em] text-[var(--text-espresso-muted)]">
            <tr>
              <th className="px-5 py-3">Slab Name</th>
              <th className="px-5 py-3">HSN</th>
              <th className="px-5 py-3">CGST</th>
              <th className="px-5 py-3">SGST</th>
              <th className="px-5 py-3">IGST</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-light-subtle)]">
            {rates.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3.5 font-semibold flex items-center gap-2">
                  <ReceiptIndianRupee className="h-3.5 w-3.5 text-[var(--accent-gold-warm)]" /> {r.slab_name}
                </td>
                <td className="px-5 py-3.5 font-mono">{r.hsn_code}</td>
                <td className="px-5 py-3.5">{r.cgst_percent}%</td>
                <td className="px-5 py-3.5">{r.sgst_percent}%</td>
                <td className="px-5 py-3.5">{r.igst_percent}%</td>
                <td className="px-5 py-3.5">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminV2Service.upsertGstRate({ ...r, is_active: !r.is_active });
                      await load();
                    }}
                    className="rounded-full border px-2.5 py-0.5 font-semibold"
                  >
                    {r.is_active ? 'Active' : 'Inactive'}
                  </button>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminV2Service.deleteGstRate(r.id);
                      await load();
                    }}
                    className="text-[var(--accent-berry-rose)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
