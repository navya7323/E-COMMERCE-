import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Upload, Sparkles } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import {
  BespokeCakePreview,
  type BespokeFillingId,
  type BespokeFinishId,
  type BespokeShapeId,
  type BespokeSizeId,
  type BespokeSpongeId,
  type CakeFlavorTheme,
} from '@/components/storefront/PatisserieArt';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { storefrontService } from '@/lib/storefrontService';
import { useAuth } from '@/context/AuthContext';
import { useCartStore } from '@/store/useCartStore';
import type { DietaryType } from '@/types/database';

const SIZE_OPTIONS: { id: BespokeSizeId; label: string; servings: string; price: number }[] = [
  { id: '500g', label: '500g Classic Single-Tier', servings: '4–6 slices', price: 550 },
  { id: '1kg', label: '1kg Celebration Single-Tier', servings: '8–12 slices', price: 850 },
  { id: '1.5kg', label: '1.5kg Signature Tall', servings: '14–18 slices', price: 1050 },
  { id: '2kg-2tier', label: '2kg Two-Tier Centerpiece', servings: '20–25 slices', price: 1250 },
  { id: '3kg-2tier', label: '3kg Grand Two-Tier', servings: '32–40 slices', price: 1350 },
  { id: '4.5kg-3tier', label: '4.5kg Royal Three-Tier', servings: '45–60 slices', price: 1450 },
];

const SHAPE_OPTIONS: { id: BespokeShapeId; label: string; subtitle: string; delta: number }[] = [
  { id: 'round', label: 'Circle (Classic Round)', subtitle: 'Timeless patisserie cylinder', delta: 0 },
  { id: 'heart', label: 'Heart (Romantic)', subtitle: 'Sculpted anniversary & proposal cut', delta: 50 },
  { id: 'square', label: 'Square (Architectural)', subtitle: 'Crisp contemporary edges', delta: 50 },
  { id: 'hexagon', label: 'Hexagon (Geometric)', subtitle: 'Faceted couture silhouette', delta: 50 },
];

const SPONGE_OPTIONS: {
  id: BespokeSpongeId;
  label: string;
  swatch: string;
  theme: CakeFlavorTheme;
  delta: number;
}[] = [
  { id: 'belgian-cocoa', label: '54% Belgian Dark Cocoa Sponge', swatch: '#4A2517', theme: 'chocolate', delta: 0 },
  { id: 'madagascar-vanilla', label: 'Madagascar Vanilla Bean Sponge', swatch: '#F4DFC0', theme: 'vanilla', delta: 0 },
  { id: 'red-velvet', label: 'Buttermilk Red Velvet Crumb', swatch: '#8A1C26', theme: 'red-velvet', delta: 50 },
  { id: 'almond-berry', label: 'Roasted Almond & Berry Sponge', swatch: '#EAC6C0', theme: 'strawberry', delta: 50 },
  { id: 'hazelnut-espresso', label: 'Belgian Hazelnut & Espresso Sponge', swatch: '#5D3B28', theme: 'chocolate', delta: 50 },
  { id: 'pistachio-cardamom', label: 'Pistachio & Cardamom Sponge', swatch: '#A8BE89', theme: 'vanilla', delta: 50 },
  { id: 'biscoff-spice', label: 'Lotus Biscoff Caramel Spice Sponge', swatch: '#B8743B', theme: 'vanilla', delta: 50 },
  { id: 'lemon-blueberry', label: 'Amalfi Lemon & Blueberry Sponge', swatch: '#F6E394', theme: 'vanilla', delta: 50 },
];

const FILLING_OPTIONS: { id: BespokeFillingId; label: string; swatch: string; delta: number }[] = [
  { id: 'dark-ganache', label: 'Velvety Belgian Dark Ganache', swatch: '#26110A', delta: 0 },
  { id: 'salted-caramel', label: 'Sea-Salt Caramel & Roasted Hazelnut', swatch: '#C87D32', delta: 50 },
  { id: 'strawberry-compote', label: 'Mahabaleshwar Strawberry Compote', swatch: '#B83A4B', delta: 50 },
  { id: 'mascarpone', label: 'Whipped Mascarpone Chantilly', swatch: '#FFF9F2', delta: 50 },
  { id: 'ferrero-praline', label: 'Ferrero Praline Crunch Mousse', swatch: '#6C3A1F', delta: 50 },
  { id: 'raspberry-rose', label: 'Raspberry & Damask Rose Curd', swatch: '#C84B6E', delta: 50 },
  { id: 'biscoff-cream', label: 'Lotus Biscoff Buttercream & Crumb', swatch: '#D48A46', delta: 50 },
  { id: 'mango-passion', label: 'Alphonso Mango & Passionfruit Crémeux', swatch: '#F2A922', delta: 50 },
];

const FINISH_OPTIONS: { id: BespokeFinishId; label: string; note: string; delta: number }[] = [
  { id: 'truffle-drip', label: 'Silky Ganache Drip & Cocoa Curls', note: 'Dark couverture pour with shards', delta: 0 },
  { id: 'swiss-buttercream', label: 'Swiss Meringue Buttercream Swirls', note: 'Ivory piped rosettes & pearl border', delta: 50 },
  { id: 'floral-botanical', label: 'Botanical Edible Blooms & Gold Leaf', note: 'Pressed petals & 24k edible gold', delta: 100 },
  { id: 'edible-photo', label: 'Custom Edible Photo Medallion', note: 'Sugar-sheet print framed in gold', delta: 100 },
  { id: 'ombre-macaron', label: 'Ombre Berry Blush & Macaron Crown', note: 'Rose ombre glaze topped with macarons', delta: 100 },
  { id: 'velvet-mirror', label: 'Royal Velvet Mirror Glaze', note: 'High-gloss crimson glaze & gold crest', delta: 100 },
  { id: 'rustic-berries', label: 'Rustic Semi-Naked Cream & Berries', note: 'Textured cream with fresh berries', delta: 50 },
  { id: 'ferrero-gold', label: 'Golden Ferrero & Praline Crown', note: 'Gold-dusted truffles & caramel shards', delta: 100 },
];

export function CreateYourCakePage() {
  const { user } = useAuth();
  const addItem = useCartStore((s) => s.addItem);

  const [step, setStep] = useState(1);
  const [sizeId, setSizeId] = useState<BespokeSizeId>(SIZE_OPTIONS[1]!.id);
  const [shapeId, setShapeId] = useState<BespokeShapeId>(SHAPE_OPTIONS[0]!.id);
  const [dietaryType, setDietaryType] = useState<DietaryType>('eggless');
  const [spongeId, setSpongeId] = useState<BespokeSpongeId>(SPONGE_OPTIONS[0]!.id);
  const [fillingId, setFillingId] = useState<BespokeFillingId>(FILLING_OPTIONS[0]!.id);
  const [finishId, setFinishId] = useState<BespokeFinishId>(FINISH_OPTIONS[0]!.id);
  const [inscription, setInscription] = useState('');
  const [designNotes, setDesignNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  const selectedSize = SIZE_OPTIONS.find((s) => s.id === sizeId) ?? SIZE_OPTIONS[0]!;
  const selectedShape = SHAPE_OPTIONS.find((s) => s.id === shapeId) ?? SHAPE_OPTIONS[0]!;
  const selectedSponge = SPONGE_OPTIONS.find((s) => s.id === spongeId) ?? SPONGE_OPTIONS[0]!;
  const selectedFilling = FILLING_OPTIONS.find((f) => f.id === fillingId) ?? FILLING_OPTIONS[0]!;
  const selectedFinish = FINISH_OPTIONS.find((f) => f.id === finishId) ?? FINISH_OPTIONS[0]!;

  const totalPrice = Math.min(
    1500,
    Math.max(
      500,
      selectedSize.price +
        selectedShape.delta +
        selectedSponge.delta +
        selectedFilling.delta +
        selectedFinish.delta,
    ),
  );

  async function handleFile(file?: File) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await storefrontService.uploadCustomCakePhoto(file, user?.id);
      setPhotoUrl(url);
    } finally {
      setUploading(false);
    }
  }

  function handleAddBespokeCake() {
    addItem({
      productId: `custom-builder-${Date.now()}`,
      slug: 'bespoke-edible-photo-cake',
      name: `Bespoke ${selectedShape.label.split(' ')[0]} ${selectedSponge.label.split(' ')[0]} Cake`,
      imageUrl: photoUrl || null,
      variantId: null,
      variantLabel: `${selectedSize.label} · ${selectedShape.label.split(' ')[0]}`,
      dietaryType,
      unitPrice: totalPrice,
      egglessSurcharge: 0,
      quantity: 1,
      inscriptionText: inscription.trim() || undefined,
      customPhotoUrl: photoUrl || undefined,
      requiresDesignReview: true,
      allowsCod: false,
      addons: [],
      customBuilderSpec: {
        size: selectedSize.label,
        shape: selectedShape.label,
        sponge: selectedSponge.label,
        filling: selectedFilling.label,
        finish: selectedFinish.label,
        notes: designNotes,
      },
    });
  }

  return (
    <StorefrontShell>
      <section className="py-12 md:py-20 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <p className="eyebrow-label text-[var(--text-espresso-muted)]">Bespoke Studio Configurator</p>
            <h1 className="display-h1">Build Your Own Cake</h1>
            <p className="text-sm text-[var(--text-espresso-secondary)]">
              Five curated steps from size, tiers, and shape to sponge architecture and edible artistry. Reviewed by our Head Pastry Chef within 2 hours of booking.
            </p>
          </div>

          {/* 5-Step Progress Rail */}
          <div className="flex flex-wrap justify-center gap-2 md:gap-4">
            {[
              '01 Size, Tiers & Shape',
              '02 Sponge & Filling',
              '03 Frosting & Finish',
              '04 Photo & Message',
              '05 Preview & Summary',
            ].map((label, idx) => {
              const stepNum = idx + 1;
              const active = step === stepNum;
              const done = step > stepNum;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setStep(stepNum)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                    active
                      ? 'bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)]'
                      : done
                      ? 'bg-[var(--accent-gold-warm)]/25 text-[var(--text-espresso-primary)]'
                      : 'bg-[var(--bg-surface-card-light)] border border-[var(--border-light-subtle)] text-[var(--text-espresso-muted)]'
                  }`}
                >
                  {done && <Check className="h-3 w-3" />}
                  {label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Live Preview Canvas */}
            <div className="lg:col-span-5 rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-cream-soft)] p-8 text-center space-y-4 lg:sticky lg:top-24">
              <BespokeCakePreview
                sizeId={sizeId}
                shapeId={shapeId}
                spongeId={spongeId}
                fillingId={fillingId}
                finishId={finishId}
                photoUrl={photoUrl || undefined}
                className="max-w-[330px] mx-auto"
              />
              <div>
                <p className="eyebrow-label text-[var(--accent-gold-warm)]">
                  {selectedSize.label} · {selectedShape.label.split(' ')[0]}
                </p>
                <p className="font-display text-3xl font-semibold mt-1">
                  ₹{totalPrice.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-[var(--text-espresso-secondary)] mt-1">
                  {dietaryType === 'eggless' ? '100% Eggless' : 'Classic Egg'} · {selectedSize.servings}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                <span className="rounded-full border border-[var(--border-light-subtle)] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[var(--text-espresso-secondary)]">
                  {selectedSponge.label}
                </span>
                <span className="rounded-full border border-[var(--border-light-subtle)] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[var(--text-espresso-secondary)]">
                  {selectedFilling.label}
                </span>
                <span className="rounded-full border border-[var(--border-light-subtle)] bg-white px-2.5 py-0.5 text-[10px] font-medium text-[var(--text-espresso-secondary)]">
                  {selectedFinish.label}
                </span>
              </div>
              {inscription && (
                <p className="script-annotation text-lg text-[var(--text-espresso-primary)]">
                  &ldquo;{inscription}&rdquo;
                </p>
              )}
            </div>

            {/* Step Panel */}
            <div className="lg:col-span-7 rounded-3xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 md:p-8 shadow-card-subtle space-y-6">
              {step === 1 && (
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-medium uppercase">
                    Step 1: Size, Tiers, Shape &amp; Dietary
                  </h2>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em]">Select Size &amp; Tiers</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {SIZE_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setSizeId(opt.id)}
                          className={`text-left rounded-2xl border p-4 transition-all ${
                            sizeId === opt.id
                              ? 'border-[var(--accent-cocoa-cta)] bg-[var(--bg-espresso-deep)] text-white'
                              : 'border-[var(--border-light-subtle)] bg-white hover:border-[var(--accent-gold-warm)]'
                          }`}
                        >
                          <p className="font-semibold text-sm">{opt.label}</p>
                          <p className="text-xs opacity-80 mt-1">
                            ₹{opt.price.toLocaleString('en-IN')} · {opt.servings}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em]">Select Cake Shape</p>
                    <div className="grid grid-cols-2 gap-3">
                      {SHAPE_OPTIONS.map((sh) => (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => setShapeId(sh.id)}
                          className={`text-left rounded-2xl border p-3.5 transition-all ${
                            shapeId === sh.id
                              ? 'border-[var(--accent-cocoa-cta)] bg-[var(--bg-espresso-deep)] text-white'
                              : 'border-[var(--border-light-subtle)] bg-white hover:border-[var(--accent-gold-warm)]'
                          }`}
                        >
                          <p className="font-semibold text-xs">{sh.label}</p>
                          <p className="text-[11px] opacity-80 mt-0.5">
                            {sh.subtitle} {sh.delta > 0 ? `(+₹${sh.delta})` : ''}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em]">Dietary Preference</p>
                    <div className="flex gap-3">
                      {(['eggless', 'egg'] as const).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDietaryType(d)}
                          className={`rounded-full px-5 py-2 text-xs font-semibold border ${
                            dietaryType === d
                              ? 'bg-[var(--accent-cocoa-cta)] text-white border-[var(--accent-cocoa-cta)]'
                              : 'bg-white border-[var(--border-light-subtle)]'
                          }`}
                        >
                          {d === 'eggless' ? '100% Eggless' : 'Classic Egg'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <h2 className="font-display text-2xl font-medium uppercase">Step 2: Sponge &amp; Filling</h2>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em]">Select Sponge</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {SPONGE_OPTIONS.map((sp) => (
                        <button
                          key={sp.id}
                          type="button"
                          onClick={() => setSpongeId(sp.id)}
                          className={`text-left rounded-xl border p-3.5 flex items-center gap-3 transition-colors ${
                            spongeId === sp.id
                              ? 'border-[var(--accent-cocoa-cta)] bg-[var(--bg-cream-primary)] font-semibold'
                              : 'border-[var(--border-light-subtle)] bg-white hover:border-[var(--accent-gold-warm)]'
                          }`}
                        >
                          <span
                            className="h-6 w-6 rounded-full border border-[var(--border-light-subtle)] shrink-0"
                            style={{ backgroundColor: sp.swatch }}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="text-xs">{sp.label}</p>
                            <p className="text-[11px] text-[var(--text-espresso-muted)]">
                              {sp.delta > 0 ? `+₹${sp.delta}` : 'Included'}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em]">Select Filling</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {FILLING_OPTIONS.map((fl) => (
                        <button
                          key={fl.id}
                          type="button"
                          onClick={() => setFillingId(fl.id)}
                          className={`text-left rounded-xl border p-3.5 flex items-center gap-3 transition-colors ${
                            fillingId === fl.id
                              ? 'border-[var(--accent-cocoa-cta)] bg-[var(--bg-cream-primary)] font-semibold'
                              : 'border-[var(--border-light-subtle)] bg-white hover:border-[var(--accent-gold-warm)]'
                          }`}
                        >
                          <span
                            className="h-6 w-6 rounded-full border border-[var(--border-light-subtle)] shrink-0"
                            style={{ backgroundColor: fl.swatch }}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="text-xs">{fl.label}</p>
                            <p className="text-[11px] text-[var(--text-espresso-muted)]">
                              {fl.delta > 0 ? `+₹${fl.delta}` : 'Included'}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <h2 className="font-display text-2xl font-medium uppercase">Step 3: Frosting &amp; Aesthetic Finish</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {FINISH_OPTIONS.map((fn) => (
                      <button
                        key={fn.id}
                        type="button"
                        onClick={() => setFinishId(fn.id)}
                        className={`text-left rounded-2xl border p-4 transition-colors ${
                          finishId === fn.id
                            ? 'border-[var(--accent-cocoa-cta)] bg-[var(--bg-cream-primary)] font-semibold'
                            : 'border-[var(--border-light-subtle)] bg-white hover:border-[var(--accent-gold-warm)]'
                        }`}
                      >
                        <p className="text-sm">{fn.label}</p>
                        <p className="text-[11px] text-[var(--text-espresso-secondary)] mt-0.5 font-normal">
                          {fn.note}
                        </p>
                        <p className="text-xs text-[var(--text-espresso-muted)] mt-1">
                          {fn.delta > 0 ? `+₹${fn.delta}` : 'Included'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <h2 className="font-display text-2xl font-medium uppercase">Step 4: Photo, Inscription &amp; Notes</h2>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Cake Inscription (max 40 chars)</label>
                    <input
                      maxLength={40}
                      value={inscription}
                      onChange={(e) => setInscription(e.target.value)}
                      placeholder="Happy Silver Jubilee!"
                      className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Theme / Color Notes for Pastry Chef</label>
                    <textarea
                      rows={3}
                      value={designNotes}
                      onChange={(e) => setDesignNotes(e.target.value)}
                      placeholder="Warm ivory buttercream with brushed antique gold accents..."
                      className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div className="rounded-xl border border-dashed border-[var(--accent-gold-warm)] p-4 space-y-2">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white border border-[var(--border-light-subtle)] px-4 py-2 text-xs font-semibold">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{uploading ? 'Uploading…' : 'Upload Reference / Edible Photo'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => handleFile(e.target.files?.[0])}
                      />
                    </label>
                    {photoUrl && (
                      <img src={photoUrl} alt="Reference upload" className="h-20 rounded-xl object-cover border" />
                    )}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-5">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[var(--accent-gold-warm)]" />
                    <h2 className="font-display text-2xl font-medium uppercase">Step 5: Bespoke Summary</h2>
                  </div>
                  <dl className="divide-y divide-[var(--border-light-subtle)] text-sm">
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[var(--text-espresso-muted)]">Size, Tiers &amp; Dietary</dt>
                      <dd className="font-semibold">
                        {selectedSize.label} ({dietaryType === 'eggless' ? '100% Eggless' : 'Classic Egg'})
                      </dd>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[var(--text-espresso-muted)]">Shape</dt>
                      <dd className="font-semibold">{selectedShape.label}</dd>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[var(--text-espresso-muted)]">Sponge</dt>
                      <dd className="font-semibold">{selectedSponge.label}</dd>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[var(--text-espresso-muted)]">Filling</dt>
                      <dd className="font-semibold">{selectedFilling.label}</dd>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <dt className="text-[var(--text-espresso-muted)]">Finish</dt>
                      <dd className="font-semibold">{selectedFinish.label}</dd>
                    </div>
                    <div className="py-2.5 flex justify-between text-base">
                      <dt className="font-semibold">Estimated Studio Total</dt>
                      <dd className="font-display text-2xl font-semibold">₹{totalPrice.toLocaleString('en-IN')}</dd>
                    </div>
                  </dl>
                  <p className="text-xs text-[var(--text-espresso-secondary)]">
                    Note: Bespoke cakes enter <strong>Pending Design Review</strong> upon checkout and require 100% online prepayment (minimum 24h lead time).
                  </p>
                </div>
              )}

              {/* Stepper Navigation */}
              <div className="flex items-center justify-between pt-4 border-t border-[var(--border-light-subtle)]">
                <button
                  type="button"
                  disabled={step === 1}
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-light-subtle)] px-4 py-2 text-xs font-semibold disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Back
                </button>

                {step < 5 ? (
                  <EditorialButton variant="solid-dark" onClick={() => setStep((s) => Math.min(5, s + 1))}>
                    <span className="inline-flex items-center gap-1.5">
                      Next Step <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </EditorialButton>
                ) : (
                  <EditorialButton variant="solid-dark" withArrow onClick={handleAddBespokeCake}>
                    Add Bespoke Cake to Bag
                  </EditorialButton>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
