import type { StaffRole } from '@/types/database';

export type StaffPermissionKey =
  | 'orders.view'
  | 'orders.update_status'
  | 'orders.approve_custom_design'
  | 'orders.assign_delivery'
  | 'products.view'
  | 'products.edit'
  | 'inventory.adjust_stock'
  | 'customers.view_basic'
  | 'support.manage_reviews_and_inquiries'
  | 'deliveries.view_assigned'
  | 'deliveries.update_status'
  | 'reports.view_financials';

export interface StaffPermissionMeta {
  key: StaffPermissionKey;
  label: string;
  group: 'Orders & Kitchen' | 'Catalog & Inventory' | 'Support & CRM' | 'Deliveries' | 'Finance';
  description: string;
}

export const ALL_STAFF_PERMISSIONS: StaffPermissionMeta[] = [
  {
    key: 'orders.view',
    label: 'View Orders Queue',
    group: 'Orders & Kitchen',
    description: 'View kitchen & fulfillment orders, cake inscriptions, and custom reference artwork.',
  },
  {
    key: 'orders.update_status',
    label: 'Update Kitchen Status',
    group: 'Orders & Kitchen',
    description: 'Progress orders through Confirmed, Baking, Decorating, and Ready to Dispatch.',
  },
  {
    key: 'orders.approve_custom_design',
    label: 'Approve Custom Cake Designs',
    group: 'Orders & Kitchen',
    description: 'Approve or request revision on uploaded Photo Cakes & custom theme requests.',
  },
  {
    key: 'orders.assign_delivery',
    label: 'Assign Delivery Riders',
    group: 'Orders & Kitchen',
    description: 'Assign delivery fleet staff and order managers to ready celebration orders.',
  },
  {
    key: 'products.view',
    label: 'Inspect Product Catalog',
    group: 'Catalog & Inventory',
    description: 'Inspect catalog SKUs, cake variants, weights, and daily stock limits.',
  },
  {
    key: 'products.edit',
    label: 'Toggle & Edit Products',
    group: 'Catalog & Inventory',
    description: 'Activate/pause storefront product availability and edit item details.',
  },
  {
    key: 'inventory.adjust_stock',
    label: 'Adjust Stock & Baking Caps',
    group: 'Catalog & Inventory',
    description: 'Log batch restocks and adjust variant stock_quantity & daily baking capacities.',
  },
  {
    key: 'customers.view_basic',
    label: 'Scoped Customer Lookup',
    group: 'Support & CRM',
    description: 'Look up customer name, phone, and active orders for slot or inscription support.',
  },
  {
    key: 'support.manage_reviews_and_inquiries',
    label: 'Moderate Reviews & Inquiries',
    group: 'Support & CRM',
    description: 'Approve or hide customer reviews, post official replies, and resolve inquiries.',
  },
  {
    key: 'deliveries.view_assigned',
    label: 'View Assigned Delivery Runs',
    group: 'Deliveries',
    description: 'Access delivery run-sheet for orders assigned to the signed-in rider.',
  },
  {
    key: 'deliveries.update_status',
    label: 'Update Delivery Status',
    group: 'Deliveries',
    description: 'Advance assigned runs to Out for Delivery / Delivered and add delivery notes.',
  },
  {
    key: 'reports.view_financials',
    label: 'Read-Only GST & Ledger',
    group: 'Finance',
    description: 'View order revenue totals, CGST/SGST/IGST ledgers, and generated PDF invoices.',
  },
];

export const ALL_PERMISSION_KEYS: StaffPermissionKey[] = ALL_STAFF_PERMISSIONS.map((p) => p.key);

export const ROLE_DEFAULT_PERMISSIONS: Record<StaffRole, StaffPermissionKey[]> = {
  super_admin: [...ALL_PERMISSION_KEYS],
  store_manager: [...ALL_PERMISSION_KEYS],
  order_manager: [
    'orders.view',
    'orders.update_status',
    'orders.approve_custom_design',
    'orders.assign_delivery',
    'products.view',
    'customers.view_basic',
    'support.manage_reviews_and_inquiries',
  ],
  product_manager: ['products.view', 'products.edit', 'inventory.adjust_stock'],
  delivery_staff: ['deliveries.view_assigned', 'deliveries.update_status'],
  accountant: ['orders.view', 'reports.view_financials'],
};

/**
 * Resolves effective permissions matching public.has_permission(p_key) in 004_staff_operations.sql.
 */
export function resolveEffectivePermissions(
  role: StaffRole | 'customer' | null,
  isActive = true,
  overrides: Partial<Record<StaffPermissionKey, boolean>> = {},
): StaffPermissionKey[] {
  if (!role || role === 'customer' || !isActive) return [];
  if (role === 'super_admin') return [...ALL_PERMISSION_KEYS];

  const defaults = new Set<StaffPermissionKey>(ROLE_DEFAULT_PERMISSIONS[role] ?? []);
  return ALL_PERMISSION_KEYS.filter((key) => {
    const ov = overrides[key];
    return typeof ov === 'boolean' ? ov : defaults.has(key);
  });
}

export interface StaffTaskItem {
  id: string;
  title: string;
  description: string | null;
  assigned_to: string;
  assigned_to_name?: string | null;
  assigned_by: string | null;
  order_id: string | null;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}
