// Types alignés sur le contrat API Laravel `/api/v1` (enveloppe { data, message, errors? }).

export interface ApiEnvelope<T> {
  data: T;
  message?: string | null;
  errors?: Record<string, string[]> | null;
}

export interface Paginated<T> {
  data: T[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  roles?: string[];
  permissions?: string[];
  branch_id?: number | null;
  branch?: Branch | null;
  is_active: boolean;
  created_at?: string;
}

export interface Branch {
  id: number;
  code: string;
  name: string;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  is_active: boolean;
  is_headquarters?: boolean;
  created_at?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  description?: string | null;
  brand?: string | null;
  category?: Category | null;
  category_id?: number | null;
  unit?: string | null;
  purchase_price?: number | string | null;
  sale_price?: number | string | null;
  promo_price?: number | string | null;
  compatibility?: string[] | string | null;
  is_active: boolean;
  stock?: number;
  min_stock?: number;
  branch_id?: number | null;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  slug?: string;
}

export interface StockItem {
  product_id: number;
  product?: Product;
  branch_id: number;
  branch?: Branch;
  quantity: number;
  min_stock?: number;
}

export interface StockMovement {
  id: number;
  product_id: number;
  product?: Product;
  branch_id: number;
  branch?: Branch;
  type: "in" | "out" | "transfer" | "adjust" | string;
  quantity: number;
  reason?: string | null;
  reference?: string | null;
  user?: User;
  created_at: string;
}

export interface Customer {
  id: number;
  name: string;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  type?: "customer" | "supplier" | string;
  balance?: number | string;
  is_active: boolean;
  created_at?: string;
}

export interface Supplier extends Customer {
  type: "supplier";
}

export type PaymentMethod = "cash" | "tmoney" | "flooz" | "transfer" | "card";

export interface SaleItem {
  product_id: number;
  product?: Product;
  quantity: number;
  unit_price: number | string;
  total?: number | string;
}

export interface Sale {
  id: number;
  reference: string;
  branch_id: number;
  branch?: Branch;
  user?: User;
  customer_id?: number | null;
  customer?: Customer | null;
  items: SaleItem[];
  subtotal: number | string;
  discount?: number | string;
  tax?: number | string;
  total: number | string;
  payments?: Payment[];
  status: "completed" | "pending" | "cancelled" | string;
  created_at: string;
}

export interface Payment {
  id?: number;
  method: PaymentMethod | string;
  amount: number | string;
}

export interface OnlineOrder {
  id: number;
  reference: string;
  customer?: Customer | null;
  customer_name?: string;
  branch_id?: number | null;
  branch?: Branch | null;
  items: OrderItem[];
  total: number | string;
  status: OrderStatus;
  created_at: string;
}

export interface OrderItem {
  product_id?: number;
  product?: Product;
  name?: string;
  quantity: number;
  unit_price: number | string;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready_for_pickup"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export interface CashSession {
  id: number;
  branch_id: number;
  branch?: Branch;
  user?: User;
  opening_amount: number | string;
  closing_amount?: number | string | null;
  expected_amount?: number | string | null;
  difference?: number | string | null;
  status: "open" | "closed" | string;
  opened_at?: string;
  closed_at?: string | null;
  created_at: string;
}

export interface CashMovement {
  id: number;
  cash_session_id: number;
  type: "in" | "out" | string;
  amount: number | string;
  reason?: string | null;
  created_at: string;
}

export interface Account {
  id: number;
  code: string;
  name: string;
  type?: string;
  parent_id?: number | null;
}

export interface JournalEntry {
  id: number;
  reference?: string;
  date: string;
  description?: string;
  total_debit?: number | string;
  total_credit?: number | string;
  lines?: JournalLine[];
  created_at?: string;
}

export interface JournalLine {
  id?: number;
  account_id: number;
  account?: Account;
  debit: number | string;
  credit: number | string;
  description?: string;
}

export interface BalanceRow {
  account_code: string;
  account_name: string;
  debit: number | string;
  credit: number | string;
  balance: number | string;
}

export interface AuditLog {
  id: number;
  user_id?: number | null;
  user?: User | null;
  branch_id?: number | null;
  branch?: Branch | null;
  action: string;
  auditable_type?: string | null;
  auditable_id?: number | null;
  old_values?: Record<string, unknown> | null;
  new_values?: Record<string, unknown> | null;
  ip_address?: string | null;
  created_at: string;
}

export interface AppNotification {
  id: number;
  type: string;
  title: string;
  body?: string | null;
  data?: Record<string, unknown> | null;
  read_at?: string | null;
  created_at: string;
}

export interface DashboardData {
  sales_today?: number | string;
  sales_today_count?: number;
  low_stock_count?: number;
  pending_orders_count?: number;
  cash_balance?: number | string;
  sales_chart?: { date: string; total: number }[];
  alerts?: { id: number; type: string; message: string; created_at?: string }[];
}

export interface ReportRow {
  [key: string]: string | number | null;
}

export interface QueryParams {
  [key: string]: string | number | boolean | undefined | null;
}
