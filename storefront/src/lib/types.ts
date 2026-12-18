/** Types partagés avec l'API Laravel `/api/v1`. */

export interface ApiEnvelope<T> {
  data: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
}

export interface Brand {
  id: number;
  slug: string;
  name: string;
  logo_url?: string | null;
}

export interface VehicleCompatibility {
  id: number;
  label: string;
}

export interface Branch {
  id: number;
  slug: string;
  name: string;
  address: string;
  city: string;
  phone?: string | null;
  email?: string | null;
  whatsapp?: string | null;
  opening_hours?: Record<string, string> | null;
  latitude?: number | null;
  longitude?: number | null;
}

export interface ProductImage {
  id: number;
  url: string;
  alt?: string | null;
  position?: number;
}

export interface Product {
  id: number;
  slug: string;
  reference: string; // SKU
  name: string;
  description?: string | null;
  short_description?: string | null;
  brand?: Brand | null;
  category?: Category | null;
  price: number; // XOF
  promo_price?: number | null;
  currency: string;
  stock_status: "in_stock" | "low_stock" | "out_of_stock";
  stock_quantity?: number | null;
  images: ProductImage[];
  compatibilities?: VehicleCompatibility[];
  specifications?: Record<string, string>;
  branches?: BranchStock[];
}

export interface BranchStock {
  branch_id: number;
  branch_name: string;
  branch_slug: string;
  quantity: number;
}

export interface Paginated<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export interface ProductFilters {
  q?: string;
  category?: string;
  brand?: string;
  vehicle?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  page?: number;
  per_page?: number;
}

export interface CartItem {
  product_id: number;
  slug: string;
  name: string;
  reference: string;
  price: number;
  image_url?: string | null;
  quantity: number;
  branch_id?: number | null;
}

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "ready"
  | "out_for_delivery"
  | "delivered"
  | "cancelled";

export type PaymentMethod = "cash_on_delivery" | "tmoney" | "flooz" | "bank_transfer";

export interface OrderItem {
  product_id: number;
  name: string;
  reference: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export interface Order {
  id: number;
  reference: string;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  payment_method: PaymentMethod;
  payment_status: string;
  fulfillment: "pickup" | "delivery";
  branch?: Branch | null;
  created_at: string;
  timeline?: { status: OrderStatus; at: string; label?: string }[];
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  company?: string | null;
}

export interface OrderPayload {
  customer: {
    name: string;
    email: string;
    phone: string;
    company?: string;
  };
  items: { product_id: number; quantity: number; unit_price: number }[];
  fulfillment: "pickup" | "delivery";
  branch_id?: number | null;
  delivery_address?: string | null;
  payment_method: "cash_on_delivery" | "tmoney" | "flooz" | "bank_transfer";
  notes?: string;
}

export interface QuotePayload {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  message?: string;
  items: { product_id?: number | null; reference?: string; name: string; quantity: number }[];
}

export interface QuoteItem {
  product_id?: number | null;
  reference?: string;
  name: string;
  quantity: number;
}

export interface Quote {
  id: number;
  reference: string;
  status: string;
  items: QuoteItem[];
  message?: string | null;
  created_at: string;
}
