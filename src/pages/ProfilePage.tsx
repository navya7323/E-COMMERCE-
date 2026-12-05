import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MapPin, CalendarHeart, Heart, Award, Package, Plus, Trash2, LogOut, FileDown, UserCheck } from 'lucide-react';
import { StorefrontShell } from '@/components/storefront/StorefrontShell';
import { EditorialButton } from '@/components/ui/EditorialButton';
import { storefrontService, type CelebrationReminder, type CustomerAddress } from '@/lib/storefrontService';
import { downloadOrderInvoicePdf } from '@/lib/invoiceGenerator';
import { useAuth } from '@/context/AuthContext';
import { useLocaleStore } from '@/store/useLocaleStore';
import type { Product } from '@/types/database';
import type { AdminOrderView } from '@/types/admin';

export function ProfilePage() {
  const { pathname } = useLocation();
  const { locale, setLocale } = useLocaleStore();
  const {
    user,
    profile,
    isDemoMode,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signOut,
    refreshProfile,
  } = useAuth();
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [reminders, setReminders] = useState<CelebrationReminder[]>([]);
  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<AdminOrderView[]>([]);

  // Auth mode & form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>(() =>
    pathname === '/register' ? 'register' : 'login',
  );
  const [fullNameInput, setFullNameInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  // Profile edit state
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [profileSaveMsg, setProfileSaveMsg] = useState<string | null>(null);

  // Add Address form
  const [addrLabel, setAddrLabel] = useState('Home');
  const [recipient, setRecipient] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  // Add Reminder form
  const [personName, setPersonName] = useState('');
  const [occasionType, setOccasionType] = useState('Birthday');
  const [celebrationDate, setCelebrationDate] = useState('');

  async function loadAll() {
    const [profData, prods, ordList] = await Promise.all([
      storefrontService.getCustomerProfileData(user?.id),
      storefrontService.getProducts(),
      storefrontService.listCustomerOrders(user?.id),
    ]);
    setAddresses(profData.addresses);
    setReminders(profData.reminders);
    setWishlistIds(profData.wishlistIds);
    setProducts(prods);
    setOrders(ordList);
  }

  useEffect(() => {
    setAuthMode(pathname === '/register' ? 'register' : 'login');
  }, [pathname]);

  useEffect(() => {
    if (profile) {
      setEditFullName(profile.full_name || '');
      setEditPhone(profile.phone || '');
    }
  }, [profile]);

  useEffect(() => {
    loadAll();
  }, [user?.id]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthMsg(null);
    if (authMode === 'register') {
      const res = await signUpWithEmail(email, password, fullNameInput, phoneInput);
      if (res.error) {
        setAuthMsg(res.error);
      } else if (res.needsEmailConfirmation) {
        setAuthMsg('Account created! Please check your email inbox to confirm your address.');
      } else {
        setAuthMsg('Account created and signed in!');
      }
      return;
    }
    const { error } = await signInWithEmail(email, password);
    setAuthMsg(error ?? 'Signed in!');
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    if (!user) return;
    setProfileSaveMsg(null);
    try {
      await storefrontService.updateCustomerProfile(user.id, {
        fullName: editFullName,
        phone: editPhone,
        preferredLocale: locale,
      });
      await refreshProfile();
      setProfileSaveMsg('Profile details saved.');
    } catch (err) {
      setProfileSaveMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    }
  }

  async function handleAddAddress(e: FormEvent) {
    e.preventDefault();
    await storefrontService.addAddress(
      {
        label: addrLabel,
        recipient_name: recipient,
        phone,
        address_line1: line1,
        city,
        state: stateName,
        pincode,
        is_default: addresses.length === 0,
      },
      user?.id,
    );
    setRecipient('');
    setPhone('');
    setLine1('');
    setCity('');
    setStateName('');
    setPincode('');
    await loadAll();
  }

  async function handleAddReminder(e: FormEvent) {
    e.preventDefault();
    if (!personName || !celebrationDate) return;
    await storefrontService.addReminder(
      {
        person_name: personName,
        occasion_type: occasionType,
        celebration_date: celebrationDate,
        notify_days_before: 3,
      },
      user?.id,
    );
    setPersonName('');
    setCelebrationDate('');
    await loadAll();
  }

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  return (
    <StorefrontShell>
      <section className="py-12 md:py-16 bg-[var(--bg-cream-primary)]">
        <div className="editorial-container space-y-10">
          {/* Account Banner */}
          <div className="rounded-3xl bg-[var(--bg-espresso-deep)] text-[var(--text-cream-primary)] p-7 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <p className="eyebrow-label text-[var(--accent-gold-warm)]">Tattva Member Studio</p>
              <h1 className="display-h2">
                {profile?.full_name || user?.email || (isDemoMode ? 'Guest Preview Profile' : 'Welcome to CAKETATTVA')}
              </h1>
              <p className="text-xs text-[var(--text-cream-secondary)]">
                Referral Code: <strong className="text-white">{profile?.referral_code || 'TATTVA150'}</strong> — Give ₹150, Get ₹150
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-[var(--bg-espresso-card)] border border-[var(--border-dark-subtle)] px-5 py-3 text-center">
                <span className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-[var(--accent-gold-warm)]">
                  <Award className="h-3.5 w-3.5" /> Tattva Rewards
                </span>
                <p className="font-display text-2xl font-semibold mt-0.5">
                  {profile?.loyalty_points ?? 230} pts
                </p>
              </div>
              {user && (
                <button
                  type="button"
                  onClick={() => signOut()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-dark-subtle)] px-4 py-2 text-xs"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </button>
              )}
            </div>
          </div>

          {/* Auth Card if live Supabase & not signed in */}
          {!isDemoMode && !user && (
            <div className="max-w-md rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
              <div className="flex gap-2 rounded-full bg-[var(--bg-cream-primary)] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthMsg(null);
                  }}
                  className={`flex-1 rounded-full py-1.5 transition-colors ${
                    authMode === 'login'
                      ? 'bg-[var(--accent-cocoa-cta)] text-white'
                      : 'text-[var(--text-espresso-secondary)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthMsg(null);
                  }}
                  className={`flex-1 rounded-full py-1.5 transition-colors ${
                    authMode === 'register'
                      ? 'bg-[var(--accent-cocoa-cta)] text-white'
                      : 'text-[var(--text-espresso-secondary)]'
                  }`}
                >
                  Create Account
                </button>
              </div>
              <h2 className="font-display text-2xl font-medium">
                {authMode === 'register' ? 'Join CAKETATTVA Rewards' : 'Sign In / Sync Guest Orders'}
              </h2>
              {authMsg && <p className="text-xs text-[var(--accent-berry-rose)]">{authMsg}</p>}
              <form onSubmit={handleLogin} className="space-y-3">
                {authMode === 'register' && (
                  <>
                    <input
                      type="text"
                      required
                      value={fullNameInput}
                      onChange={(e) => setFullNameInput(e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-sm"
                    />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="Mobile Phone (10 digits, optional)"
                      className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-sm"
                    />
                  </>
                )}
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-sm"
                />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3.5 py-2 text-sm"
                />
                <EditorialButton type="submit" variant="solid-dark" className="w-full">
                  {authMode === 'register' ? 'Register Account' : 'Sign In'}
                </EditorialButton>
              </form>
              <button
                type="button"
                onClick={() => signInWithGoogle()}
                className="w-full rounded-full border border-[var(--border-light-subtle)] py-2 text-xs font-semibold uppercase"
              >
                Continue with Google
              </button>
            </div>
          )}

          {/* Account Profile Details when signed in */}
          {user && (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
            >
              <div className="md:col-span-4 flex items-center justify-between gap-2">
                <h2 className="font-display text-xl font-medium flex items-center gap-2">
                  <UserCheck className="h-4 w-4 text-[var(--accent-gold-warm)]" /> Profile &amp; Language Preferences
                </h2>
                {profileSaveMsg && <span className="text-xs font-medium text-emerald-800">{profileSaveMsg}</span>}
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase mb-1">Full Name</label>
                <input
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase mb-1">Phone</label>
                <input
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase mb-1">Language</label>
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as 'en' | 'kn' | 'hi')}
                  className="w-full rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                >
                  <option value="en">English (EN)</option>
                  <option value="kn">ಕನ್ನಡ (KN)</option>
                  <option value="hi">हिन्दी (HI)</option>
                </select>
              </div>
              <EditorialButton type="submit" variant="solid-dark">
                Save Profile
              </EditorialButton>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Saved Addresses */}
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
              <h2 className="font-display text-2xl font-medium flex items-center gap-2">
                <MapPin className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Saved Addresses
              </h2>
              {addresses.length === 0 ? (
                <p className="text-xs text-[var(--text-espresso-muted)]">No saved addresses yet.</p>
              ) : (
                <div className="space-y-3">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="text-xs space-y-0.5">
                        <p className="font-semibold">
                          {addr.label} — {addr.recipient_name}
                        </p>
                        <p className="text-[var(--text-espresso-secondary)]">
                          {addr.address_line1}, {addr.city}, {addr.state} {addr.pincode}
                        </p>
                        <p className="text-[var(--text-espresso-muted)]">{addr.phone}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await storefrontService.deleteAddress(addr.id, user?.id);
                          await loadAll();
                        }}
                        className="text-[var(--accent-berry-rose)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddAddress} className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[var(--border-light-subtle)]">
                <input
                  value={addrLabel}
                  onChange={(e) => setAddrLabel(e.target.value)}
                  placeholder="Label (Home/Work)"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="Recipient Name"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Pin Code"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="Street Address"
                  className="col-span-2 rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <input
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="State"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="col-span-2 rounded-full bg-[var(--accent-cocoa-cta)] text-white py-2 text-xs font-semibold inline-flex items-center justify-center gap-1"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Address
                </button>
              </form>
            </div>

            {/* Birthday & Anniversary Reminder Vault */}
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
              <h2 className="font-display text-2xl font-medium flex items-center gap-2">
                <CalendarHeart className="h-5 w-5 text-[var(--accent-berry-rose)]" /> Celebration Reminder Vault
              </h2>
              <p className="text-xs text-[var(--text-espresso-secondary)]">
                Save loved ones&apos; dates to receive an automated 3-day advance reminder with a curated treat offer.
              </p>

              <div className="space-y-2.5">
                {reminders.map((rem) => (
                  <div
                    key={rem.id}
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-3.5 flex items-center justify-between"
                  >
                    <div className="text-xs">
                      <p className="font-semibold">
                        {rem.person_name} · {rem.occasion_type}
                      </p>
                      <p className="text-[var(--text-espresso-muted)]">
                        {rem.celebration_date} (Notify {rem.notify_days_before} days prior)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await storefrontService.deleteReminder(rem.id, user?.id);
                        await loadAll();
                      }}
                      className="text-[var(--accent-berry-rose)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddReminder} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-[var(--border-light-subtle)]">
                <input
                  required
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  placeholder="Loved One's Name"
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <select
                  value={occasionType}
                  onChange={(e) => setOccasionType(e.target.value)}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                >
                  <option value="Birthday">Birthday</option>
                  <option value="Anniversary">Anniversary</option>
                  <option value="Other">Milestone</option>
                </select>
                <input
                  required
                  type="date"
                  value={celebrationDate}
                  onChange={(e) => setCelebrationDate(e.target.value)}
                  className="rounded-xl border border-[var(--border-light-subtle)] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="sm:col-span-3 rounded-full bg-[var(--accent-cocoa-cta)] text-white py-2 text-xs font-semibold"
                >
                  + Save Celebration Date
                </button>
              </form>
            </div>
          </div>

          {/* Wishlist & Order History */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
              <h2 className="font-display text-2xl font-medium flex items-center gap-2">
                <Heart className="h-5 w-5 text-[var(--accent-berry-rose)]" /> Saved Wishlist ({wishlistProducts.length})
              </h2>
              <div className="space-y-2.5">
                {wishlistProducts.map((p) => (
                  <div
                    key={p.id}
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-3.5 flex items-center justify-between"
                  >
                    <div>
                      <Link to={`/cakes/${p.slug}`} className="font-semibold text-sm hover:underline">
                        {p.name_en}
                      </Link>
                      <p className="text-xs text-[var(--text-espresso-muted)]">
                        ₹{p.base_price.toLocaleString('en-IN')} onwards
                      </p>
                    </div>
                    <Link
                      to={`/cakes/${p.slug}`}
                      className="rounded-full border border-[var(--border-light-subtle)] px-3 py-1 text-[11px] font-semibold"
                    >
                      Customize
                    </Link>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border-light-subtle)] bg-[var(--bg-surface-card-light)] p-6 space-y-4">
              <h2 className="font-display text-2xl font-medium flex items-center gap-2">
                <Package className="h-5 w-5 text-[var(--accent-gold-warm)]" /> Order History
              </h2>
              <div className="space-y-3">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-xl border border-[var(--border-light-subtle)] bg-white p-4 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-semibold text-sm">{ord.order_number}</p>
                      <p className="text-xs text-[var(--text-espresso-muted)]">
                        {ord.delivery_date} · ₹{ord.total_amount.toLocaleString('en-IN')} ·{' '}
                        <span className="capitalize">{ord.status.replace(/_/g, ' ')}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {['pending_payment', 'pending_design_review', 'confirmed'].includes(ord.status) && (
                        <button
                          type="button"
                          onClick={async () => {
                            await storefrontService.cancelOrder(ord.id, 'Customer cancelled from Order History');
                            await loadAll();
                          }}
                          className="rounded-full border border-[var(--accent-berry-rose)] px-3 py-1.5 text-[11px] font-semibold text-[var(--accent-berry-rose)]"
                        >
                          Cancel
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          const biz = await storefrontService.getBusinessSettings();
                          downloadOrderInvoicePdf({ order: ord, settings: biz });
                        }}
                        className="rounded-full border border-[var(--border-light-subtle)] px-3 py-1.5 text-[11px] font-semibold inline-flex items-center gap-1"
                        title="Download PDF Invoice"
                      >
                        <FileDown className="h-3 w-3" /> PDF
                      </button>
                      <Link
                        to={`/orders/${ord.order_number}`}
                        className="rounded-full bg-[var(--accent-cocoa-cta)] text-white px-4 py-1.5 text-[11px] font-semibold"
                      >
                        Track →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </StorefrontShell>
  );
}
