export type AccountType = "school" | "office" | "individual";
export type AlertFrequency = "daily" | "weekly" | "off";
export type SaleStatus = "active" | "void";
export type PaymentStatus = "paid" | "partial" | "unpaid";
export type PaymentMethod = "bank_transfer" | "cash" | "pos" | "other";
export type StockMovementType = "restock" | "sale" | "void_restore" | "adjustment";
export type CustomerMovementType = "in" | "usage" | "adjustment";
export type EventType =
  | "page_view"
  | "product_view"
  | "whatsapp_click"
  | "search"
  | "add_to_order_list";

export interface StoreSettings {
  id: number;
  business_name: string;
  tagline: string;
  whatsapp_number: string;
  support_email: string;
  city: string;
  default_low_stock_level: number;
  receipt_footer_note: string;
  tracking_enabled: boolean;
  animations_enabled_default: boolean;
  updated_at: string;
}

export interface Organization {
  id: string;
  name: string;
  account_type: AccountType;
  phone: string | null;
  email: string | null;
  address: string | null;
  delivery_area: string | null;
  default_reorder_level: number;
  allow_admin_health_view: boolean;
  alert_frequency: AlertFrequency;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  organization_id: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  role: "customer";
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  brand: string | null;
  is_published: boolean;
  is_featured: boolean;
  low_stock_threshold: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  label: string;
  sku: string;
  cost_price: number;
  selling_price: number;
  stock_quantity: number;
  low_stock_threshold: number | null;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PriceTier {
  id: string;
  variant_id: string;
  min_quantity: number;
  unit_price: number;
  created_at: string;
}

export interface Bundle {
  id: string;
  name: string;
  slug: string;
  description: string;
  bundle_type: "school" | "office" | "general";
  bundle_price: number;
  is_published: boolean;
  image_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface Sale {
  id: string;
  receipt_number: string;
  receipt_token: string;
  organization_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  amount_paid: number;
  balance_due: number;
  total_cogs: number;
  status: SaleStatus;
  payment_status: PaymentStatus;
  sync_to_customer_inventory: boolean;
  note: string | null;
  void_reason: string | null;
  voided_at: string | null;
  sold_at: string;
  created_at: string;
  updated_at: string;
}

export interface CustomerItem {
  id: string;
  organization_id: string;
  variant_id: string | null;
  location_id: string | null;
  name: string;
  category_name: string;
  unit_label: string;
  quantity: number;
  reorder_level: number;
  last_unit_cost: number;
  created_at: string;
  updated_at: string;
}

export interface AlertRow {
  id: string;
  scope: "admin" | "customer";
  organization_id: string | null;
  variant_id: string | null;
  customer_item_id: string | null;
  message: string;
  current_quantity: number;
  threshold: number;
  status: "open" | "acknowledged" | "resolved";
  emailed_at: string | null;
  created_at: string;
  resolved_at: string | null;
}

export interface AuditLogRow {
  id: string;
  actor_id: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  summary: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AdminDashboardSummary {
  revenue: number;
  cogs: number;
  gross_profit: number;
  expenses: number;
  net_profit: number;
  restock_spend: number;
  cash_flow: number;
  balance_due: number;
  active_sales: number;
  stock_value: number;
  low_stock_count: number;
  visitors: number;
  whatsapp_clicks: number;
}
