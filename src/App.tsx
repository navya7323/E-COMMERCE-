import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/context/AuthContext';
import { LandingPage } from '@/pages/LandingPage';

const CatalogPage = lazy(() => import('@/pages/CatalogPage').then((m) => ({ default: m.CatalogPage })));
const ProductDetailPage = lazy(() =>
  import('@/pages/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })),
);
const CreateYourCakePage = lazy(() =>
  import('@/pages/CreateYourCakePage').then((m) => ({ default: m.CreateYourCakePage })),
);
const CheckoutPage = lazy(() => import('@/pages/CheckoutPage').then((m) => ({ default: m.CheckoutPage })));
const CartPage = lazy(() => import('@/pages/CartPage').then((m) => ({ default: m.CartPage })));
const WishlistPage = lazy(() => import('@/pages/WishlistPage').then((m) => ({ default: m.WishlistPage })));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));
const CustomerLoginPage = lazy(() =>
  import('@/pages/CustomerLoginPage').then((m) => ({ default: m.CustomerLoginPage })),
);
const CustomerSignupPage = lazy(() =>
  import('@/pages/CustomerSignupPage').then((m) => ({ default: m.CustomerSignupPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const TrackOrderPage = lazy(() => import('@/pages/TrackOrderPage').then((m) => ({ default: m.TrackOrderPage })));
const AboutPage = lazy(() => import('@/pages/EditorialInfoPages').then((m) => ({ default: m.AboutPage })));
const ReviewsPage = lazy(() => import('@/pages/EditorialInfoPages').then((m) => ({ default: m.ReviewsPage })));
const ContactPage = lazy(() => import('@/pages/EditorialInfoPages').then((m) => ({ default: m.ContactPage })));

const AdminLoginPage = lazy(() =>
  import('@/pages/admin/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage })),
);
const AdminLayout = lazy(() =>
  import('@/components/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })),
);
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })),
);
const AdminCatalogPage = lazy(() =>
  import('@/pages/admin/AdminCatalogPage').then((m) => ({ default: m.AdminCatalogPage })),
);
const AdminSuppliersPage = lazy(() =>
  import('@/pages/admin/AdminSuppliersPage').then((m) => ({ default: m.AdminSuppliersPage })),
);
const AdminOrdersPage = lazy(() =>
  import('@/pages/admin/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })),
);
const AdminPaymentsPage = lazy(() =>
  import('@/pages/admin/AdminPaymentsPage').then((m) => ({ default: m.AdminPaymentsPage })),
);
const AdminMarketingPage = lazy(() =>
  import('@/pages/admin/AdminMarketingPage').then((m) => ({ default: m.AdminMarketingPage })),
);
const AdminCustomersPage = lazy(() =>
  import('@/pages/admin/AdminCustomersPage').then((m) => ({ default: m.AdminCustomersPage })),
);
const AdminTaxSettingsPage = lazy(() =>
  import('@/pages/admin/AdminTaxSettingsPage').then((m) => ({ default: m.AdminTaxSettingsPage })),
);
const AdminShippingPage = lazy(() =>
  import('@/pages/admin/AdminShippingPage').then((m) => ({ default: m.AdminShippingPage })),
);
const AdminStaffPage = lazy(() =>
  import('@/pages/admin/AdminStaffPage').then((m) => ({ default: m.AdminStaffPage })),
);
const AdminLogsPage = lazy(() =>
  import('@/pages/admin/AdminLogsPage').then((m) => ({ default: m.AdminLogsPage })),
);
const AdminBusinessSettingsPage = lazy(() =>
  import('@/pages/admin/AdminBusinessSettingsPage').then((m) => ({
    default: m.AdminBusinessSettingsPage,
  })),
);
const AdminReportsPage = lazy(() =>
  import('@/pages/admin/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage })),
);
const AdminEnquiriesPage = lazy(() =>
  import('@/pages/admin/AdminEnquiriesPage').then((m) => ({ default: m.AdminEnquiriesPage })),
);

const StaffLayout = lazy(() =>
  import('@/components/staff/StaffLayout').then((m) => ({ default: m.StaffLayout })),
);
const StaffLoginPage = lazy(() =>
  import('@/pages/staff/StaffLoginPage').then((m) => ({ default: m.StaffLoginPage })),
);
const StaffDashboardPage = lazy(() =>
  import('@/pages/staff/StaffDashboardPage').then((m) => ({ default: m.StaffDashboardPage })),
);
const StaffOrdersPage = lazy(() =>
  import('@/pages/staff/StaffOrdersPage').then((m) => ({ default: m.StaffOrdersPage })),
);
const StaffInventoryPage = lazy(() =>
  import('@/pages/staff/StaffInventoryPage').then((m) => ({ default: m.StaffInventoryPage })),
);
const StaffSupportPage = lazy(() =>
  import('@/pages/staff/StaffSupportPage').then((m) => ({ default: m.StaffSupportPage })),
);
const StaffActivityPage = lazy(() =>
  import('@/pages/staff/StaffActivityPage').then((m) => ({ default: m.StaffActivityPage })),
);
const StaffProfilePage = lazy(() =>
  import('@/pages/staff/StaffProfilePage').then((m) => ({ default: m.StaffProfilePage })),
);
const DeliveryStaffWorkspace = lazy(() =>
  import('@/pages/staff/DeliveryStaffWorkspace').then((m) => ({
    default: m.DeliveryStaffWorkspace,
  })),
);
const AccountantWorkspace = lazy(() =>
  import('@/pages/staff/AccountantWorkspace').then((m) => ({ default: m.AccountantWorkspace })),
);

function RouteLoader() {
  return (
    <div className="min-h-screen bg-[var(--bg-cream-primary)] flex items-center justify-center">
      <p className="eyebrow-label text-[var(--text-espresso-secondary)]">CAKETATTVA…</p>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<RouteLoader />}>
          <Routes>
            {/* Customer Editorial Storefront */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/our-cakes" element={<CatalogPage />} />
            <Route path="/cakes" element={<CatalogPage />} />
            <Route path="/category/:slug" element={<CatalogPage />} />
            <Route path="/brand/:slug" element={<CatalogPage />} />
            <Route path="/mood/:mood" element={<CatalogPage />} />
            <Route path="/cakes/:slug" element={<ProductDetailPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/create-your-cake" element={<CreateYourCakePage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/login" element={<CustomerLoginPage />} />
            <Route path="/signup" element={<CustomerSignupPage />} />
            <Route path="/register" element={<CustomerSignupPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/account" element={<ProfilePage />} />
            <Route path="/account/orders" element={<ProfilePage />} />
            <Route path="/track-order" element={<TrackOrderPage />} />
            <Route path="/orders/:orderNumber" element={<TrackOrderPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/reviews" element={<ReviewsPage />} />
            <Route path="/contact" element={<ContactPage />} />

            {/* Admin Login & Role-Guarded Console */}
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboardPage />} />
              <Route path="catalog" element={<AdminCatalogPage />} />
              <Route path="suppliers" element={<AdminSuppliersPage />} />
              <Route path="orders" element={<AdminOrdersPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="marketing" element={<AdminMarketingPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="tax-settings" element={<AdminTaxSettingsPage />} />
              <Route path="shipping" element={<AdminShippingPage />} />
              <Route path="staff" element={<AdminStaffPage />} />
              <Route path="logs" element={<AdminLogsPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="enquiries" element={<AdminEnquiriesPage />} />
              <Route path="settings" element={<AdminBusinessSettingsPage />} />
            </Route>

            {/* Role-Restricted Staff Portal */}
            <Route path="/staff/login" element={<StaffLoginPage />} />
            <Route path="/staff" element={<StaffLayout />}>
              <Route index element={<StaffDashboardPage />} />
              <Route path="orders" element={<StaffOrdersPage />} />
              <Route path="kitchen" element={<StaffOrdersPage />} />
              <Route path="inventory" element={<StaffInventoryPage />} />
              <Route path="catalog" element={<StaffInventoryPage />} />
              <Route path="support" element={<StaffSupportPage />} />
              <Route path="deliveries" element={<DeliveryStaffWorkspace />} />
              <Route path="ledger" element={<AccountantWorkspace />} />
              <Route path="activity" element={<StaffActivityPage />} />
              <Route path="profile" element={<StaffProfilePage />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
