import { useEffect, useState, type FormEvent } from 'react';
import { Factory, Plus, Pencil, Trash2, X } from 'lucide-react';
import { adminV2Service } from '@/lib/adminV2Service';
import { EditorialButton } from '@/components/ui/EditorialButton';
import type { AdminSupplier } from '@/types/adminV2';

export function AdminSuppliersPage() {
  const [suppliers, setSuppliers] = useState<AdminSupplier[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminSupplier | null>(null);

  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gstin, setGstin] = useState('');
  const [address, setAddress] = useState('');
  const [itemsCat, setItemsCat] = useState('');
  const [terms, setTerms] = useState('');
  const [notes, setNotes] = useState('');

  async function load() {
    setSuppliers(await adminV2Service.listSuppliers());
  }

  useEffect(() => {
    load();
  }, []);

  function openNew() {
    setEditing(null);
    setName('');
    setContactPerson('');
    setEmail('');
    setPhone('');
    setGstin('');
    setAddress('');
    setItemsCat('');
    setTerms('');
    setNotes('');
    setModalOpen(true);
  }

  function openEdit(s: AdminSupplier) {
    setEditing(s);
    setName(s.name);
    setContactPerson(s.contact_person ?? '');
    setEmail(s.email ?? '');
    setPhone(s.phone ?? '');
    setGstin(s.gstin ?? '');
    setAddress(s.address ?? '');
    setItemsCat(s.supplied_items_category ?? '');
    setTerms(s.payment_terms ?? '');
    setNotes(s.notes ?? '');
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    await adminV2Service.upsertSupplier({
      id: editing?.id,
      name,
      contact_person: contactPerson || null,
      email: email || null,
      phone: phone || null,
      gstin: gstin || null,
      address: address || null,
      supplied_items_category: itemsCat || null,
      payment_terms: terms || null,
      notes: notes || null,
      is_active: true,
    });
    setModalOpen(false);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="eyebrow-label text-[var(--text-espresso-muted)]">Procurement &amp; Vendors</p>
          <h1 className="display-h2 mt-1">Dealers &amp; Suppliers</h1>
        </div>
        <EditorialButton variant="solid-dark" onClick={openNew}>
          <span className="inline-flex items-center gap-2">
            <Plus className="h-3.5 w-3.5" /> Add Supplier
          </span>
        </EditorialButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {suppliers.map((s) => (
          <div
            key={s.id}
            className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-5 shadow-card-subtle space-y-2.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-[var(--accent-gold-warm)] font-semibold">
                  <Factory className="h-3 w-3" /> {s.supplied_items_category || 'Patisserie Supply'}
                </span>
                <h2 className="font-display text-2xl font-medium mt-0.5">{s.name}</h2>
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => openEdit(s)} className="rounded-lg border p-1.5">
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminV2Service.deleteSupplier(s.id);
                    await load();
                  }}
                  className="rounded-lg border p-1.5 text-[var(--accent-berry-rose)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="text-xs text-[var(--text-espresso-secondary)] space-y-1">
              <p>
                <strong>Contact:</strong> {s.contact_person || '—'} · {s.phone || '—'} · {s.email || '—'}
              </p>
              <p>
                <strong>GSTIN:</strong> {s.gstin || 'Not provided'} · <strong>Terms:</strong>{' '}
                {s.payment_terms || 'Standard'}
              </p>
              {s.address && <p>{s.address}</p>}
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-surface-card-light)] p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--border-light-subtle)] pb-3">
              <h2 className="font-display text-2xl font-medium">
                {editing ? 'Edit Supplier' : 'Add Supplier'}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vendor / Dealer Name *"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="Contact Person"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="Vendor GSTIN"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 uppercase"
                />
                <input
                  value={itemsCat}
                  onChange={(e) => setItemsCat(e.target.value)}
                  placeholder="Supplied Category (Couverture, Boxes...)"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
                <input
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  placeholder="Payment Terms (Net 15)"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
                />
              </div>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Address"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
              />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes"
                className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2"
              />
              <div className="flex justify-end pt-2">
                <EditorialButton type="submit" variant="solid-dark">
                  Save Supplier
                </EditorialButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
