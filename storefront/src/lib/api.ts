import type {
  ApiEnvelope,
  Branch,
  Category,
  Customer,
  Order,
  OrderItem,
  OrderPayload,
  OrderStatus,
  Paginated,
  Product,
  ProductFilters,
  Quote,
  QuoteItem,
  QuotePayload,
} from "./types";

// Côté serveur (SSR dans Docker), NEXT_PUBLIC_API_URL pointe sur localhost
// qui n'est pas accessible depuis le conteneur : on utilise API_INTERNAL_URL.
function apiBase(): string {
  if (typeof window === "undefined") {
    return (
      process.env.API_INTERNAL_URL ??
      process.env.NEXT_PUBLIC_API_URL ??
      "http://localhost:8000/api/v1"
    );
  }
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
}
const DEMO = process.env.NEXT_PUBLIC_DEMO_DATA === "true";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public errors?: Record<string, string[]>
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${apiBase()}${path}`, {
    ...options,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Erreur API (${res.status})`;
    let errors: Record<string, string[]> | undefined;
    try {
      const body = (await res.json()) as ApiEnvelope<unknown>;
      if (body.message) message = body.message;
      errors = body.errors;
    } catch {
      /* réponse non JSON */
    }
    throw new ApiError(message, res.status, errors);
  }

  return (await res.json()) as T;
}

function qs(params: Record<string, string | number | boolean | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== null) sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/* ---------- Adaptateurs API Laravel → types storefront ---------- */

interface RawBranch {
  id: number;
  name: string;
  code: string;
  address?: string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  is_headquarters?: boolean;
}

interface RawStockLevel {
  branch_id: number;
  quantity: string | number;
  reserved_quantity: string | number;
  branch?: RawBranch | null;
}

interface RawProduct {
  id: number;
  sku: string;
  name: string;
  slug: string;
  description?: string | null;
  technical_specs?: Record<string, string> | null;
  selling_price: string | number;
  promo_price?: string | number | null;
  min_stock?: string | number | null;
  category?: { id: number; name: string; slug: string } | null;
  brand?: { id: number; name: string; slug: string } | null;
  images?: { id: number; path: string; alt?: string | null; sort_order?: number }[];
  vehicle_compatibilities?: {
    id: number;
    brand?: string | null;
    model?: string | null;
    engine_type?: string | null;
    year_from?: number | null;
    year_to?: number | null;
  }[];
  stock_levels?: RawStockLevel[];
}

interface RawOrderItem {
  product_id: number;
  quantity: string | number;
  unit_price: string | number;
  total: string | number;
  product?: { id: number; name: string; sku: string } | null;
}

interface RawOrder {
  id: number;
  reference: string;
  status: string;
  subtotal: string | number;
  discount?: string | number;
  total: string | number;
  delivery_method?: string | null;
  delivery_address?: string | null;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string | null;
  notes?: string | null;
  branch?: RawBranch | null;
  items?: RawOrderItem[];
  created_at: string;
}

interface RawQuoteItem {
  product_id?: number | null;
  description: string;
  quantity: string | number;
  product?: { id: number; name: string; sku: string } | null;
}

interface RawQuote {
  id: number;
  reference: string;
  status: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string | null;
  message?: string | null;
  items?: RawQuoteItem[];
  created_at: string;
}

interface RawCustomer {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
}

interface RawPaginated<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

const ORDER_STATUS_MAP: Record<string, OrderStatus> = {
  pending: "pending",
  confirmed: "confirmed",
  processing: "processing",
  ready_for_pickup: "ready",
  out_for_delivery: "out_for_delivery",
  delivered: "delivered",
  cancelled: "cancelled",
};

function toBranch(raw: RawBranch): Branch {
  return {
    id: raw.id,
    slug: raw.code?.toLowerCase() ?? String(raw.id),
    name: raw.name,
    address: raw.address ?? "",
    city: raw.city ?? "",
    phone: raw.phone ?? null,
    email: raw.email ?? null,
    whatsapp: null,
    opening_hours: null,
    latitude: null,
    longitude: null,
  };
}

function toProduct(raw: RawProduct): Product {
  const levels = raw.stock_levels ?? [];
  const available = levels.reduce(
    (sum, l) => sum + (Number(l.quantity) - Number(l.reserved_quantity)),
    0
  );
  const minStock = Number(raw.min_stock ?? 0);
  const stock_status: Product["stock_status"] =
    available <= 0 ? "out_of_stock" : available <= minStock ? "low_stock" : "in_stock";

  const promo = raw.promo_price != null ? Number(raw.promo_price) : null;
  const price = Number(raw.selling_price);

  return {
    id: raw.id,
    slug: raw.slug,
    reference: raw.sku,
    name: raw.name,
    description: raw.description ?? null,
    short_description: null,
    brand: raw.brand ? { ...raw.brand, logo_url: null } : null,
    category: raw.category ?? null,
    price,
    promo_price: promo !== null && promo > 0 && promo < price ? promo : null,
    currency: "XOF",
    stock_status,
    stock_quantity: available,
    images: (raw.images ?? []).map((img) => ({
      id: img.id,
      url: img.path,
      alt: img.alt ?? null,
      position: img.sort_order ?? 0,
    })),
    compatibilities: (raw.vehicle_compatibilities ?? []).map((v) => ({
      id: v.id,
      label: [v.brand, v.model, v.engine_type].filter(Boolean).join(" ") || "—",
    })),
    specifications: raw.technical_specs ?? undefined,
    branches: levels
      .map((l) => ({
        branch_id: l.branch_id,
        branch_name: l.branch?.name ?? "",
        branch_slug: l.branch?.code?.toLowerCase() ?? String(l.branch_id),
        quantity: Number(l.quantity) - Number(l.reserved_quantity),
      }))
      .filter((b) => b.quantity > 0),
  };
}

function toOrderItem(raw: RawOrderItem): OrderItem {
  return {
    product_id: raw.product_id,
    name: raw.product?.name ?? "Article",
    reference: raw.product?.sku ?? "",
    quantity: Number(raw.quantity),
    unit_price: Number(raw.unit_price),
    total: Number(raw.total),
  };
}

function toOrder(raw: RawOrder): Order {
  return {
    id: raw.id,
    reference: raw.reference,
    status: ORDER_STATUS_MAP[raw.status] ?? "pending",
    items: (raw.items ?? []).map(toOrderItem),
    subtotal: Number(raw.subtotal),
    delivery_fee: 0,
    total: Number(raw.total),
    payment_method: "cash_on_delivery",
    payment_status: "pending",
    fulfillment: raw.delivery_method === "delivery" ? "delivery" : "pickup",
    branch: raw.branch ? toBranch(raw.branch) : null,
    created_at: raw.created_at,
  };
}

function toQuoteItem(raw: RawQuoteItem): QuoteItem {
  return {
    product_id: raw.product_id ?? raw.product?.id ?? null,
    reference: raw.product?.sku,
    name: raw.product?.name ?? raw.description,
    quantity: Number(raw.quantity),
  };
}

function toQuote(raw: RawQuote): Quote {
  return {
    id: raw.id,
    reference: raw.reference,
    status: raw.status,
    items: (raw.items ?? []).map(toQuoteItem),
    message: raw.message ?? null,
    created_at: raw.created_at,
  };
}

function toCustomer(raw: RawCustomer): Customer {
  return { id: raw.id, name: raw.name, email: raw.email, phone: raw.phone ?? null };
}

/* ---------- Catalogue public ---------- */

export async function fetchProducts(
  filters: ProductFilters = {}
): Promise<Paginated<Product>> {
  if (DEMO) return (await import("./demo-data")).demoProducts(filters);
  const env = await request<ApiEnvelope<RawPaginated<RawProduct>>>(
    `/public/products${qs({
      search: filters.q,
      category: filters.category,
      brand: filters.brand,
      vehicle_model: filters.vehicle,
      min_price: filters.min_price,
      max_price: filters.max_price,
      page: filters.page ?? 1,
      per_page: filters.per_page ?? 12,
    })}`
  );
  const p = env.data;
  return {
    data: p.data.map(toProduct),
    meta: {
      current_page: p.current_page,
      last_page: p.last_page,
      per_page: p.per_page,
      total: p.total,
    },
  };
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  if (DEMO) return (await import("./demo-data")).demoProductBySlug(slug);
  try {
    const env = await request<ApiEnvelope<RawProduct>>(`/public/products/${slug}`);
    return toProduct(env.data);
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function fetchCategories(): Promise<Category[]> {
  if (DEMO) return (await import("./demo-data")).demoCategories();
  const env = await request<ApiEnvelope<Category[]>>(`/public/categories`);
  return env.data;
}

export async function fetchBrands() {
  if (DEMO) return (await import("./demo-data")).demoBrands();
  const env = await request<ApiEnvelope<{ id: number; slug: string; name: string }[]>>(`/public/brands`);
  return env.data;
}

export async function fetchBranches(): Promise<Branch[]> {
  if (DEMO) return (await import("./demo-data")).demoBranches();
  const env = await request<ApiEnvelope<RawBranch[]>>(`/public/branches`);
  return env.data.map(toBranch);
}

/* ---------- Formulaires publics ---------- */

export interface ContactPayload {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

export async function submitContact(payload: ContactPayload): Promise<void> {
  if (DEMO) {
    await new Promise((r) => setTimeout(r, 600));
    return;
  }
  await request<ApiEnvelope<unknown>>(`/public/contact`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createOrder(payload: OrderPayload): Promise<Order> {
  if (DEMO) {
    const { demoCreateOrder } = await import("./demo-data");
    return demoCreateOrder(payload);
  }
  const env = await request<ApiEnvelope<RawOrder>>(`/public/orders`, {
    method: "POST",
    body: JSON.stringify({
      customer_name: payload.customer.name,
      customer_email: payload.customer.email,
      customer_phone: payload.customer.phone || null,
      delivery_method: payload.fulfillment,
      delivery_address: payload.delivery_address ?? null,
      branch_id: payload.branch_id ?? null,
      notes: payload.notes ?? null,
      items: payload.items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
    }),
  });
  return toOrder(env.data);
}

export async function createQuote(payload: QuotePayload): Promise<Quote> {
  if (DEMO) {
    const { demoCreateQuote } = await import("./demo-data");
    return demoCreateQuote(payload);
  }
  const env = await request<ApiEnvelope<RawQuote>>(`/public/quotes`, {
    method: "POST",
    body: JSON.stringify({
      customer_name: payload.name,
      customer_email: payload.email,
      customer_phone: payload.phone ?? null,
      message: [payload.company, payload.message].filter(Boolean).join(" — ") || null,
      items: payload.items.map((i) => ({
        product_id: i.product_id ?? null,
        description: i.reference ? `${i.name} (réf. ${i.reference})` : i.name,
        quantity: i.quantity,
      })),
    }),
  });
  return toQuote(env.data);
}

/* ---------- Compte client (auth Sanctum côté storefront) ---------- */

const TOKEN_KEY = "chimaco_token";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export async function registerCustomer(payload: {
  name: string;
  email: string;
  phone?: string;
  password: string;
  password_confirmation: string;
}): Promise<Customer> {
  if (DEMO) {
    const { demoRegister } = await import("./demo-data");
    return demoRegister(payload);
  }
  const env = await request<ApiEnvelope<{ customer: RawCustomer; token: string }>>(
    `/public/customer/register`,
    { method: "POST", body: JSON.stringify(payload) }
  );
  setToken(env.data.token);
  return toCustomer(env.data.customer);
}

export async function loginCustomer(payload: {
  email: string;
  password: string;
}): Promise<Customer> {
  if (DEMO) {
    const { demoLogin } = await import("./demo-data");
    return demoLogin(payload);
  }
  const env = await request<ApiEnvelope<{ customer: RawCustomer; token: string }>>(
    `/public/customer/login`,
    { method: "POST", body: JSON.stringify(payload) }
  );
  setToken(env.data.token);
  return toCustomer(env.data.customer);
}

export async function fetchMyOrders(): Promise<Order[]> {
  if (DEMO) {
    const { demoOrders } = await import("./demo-data");
    return demoOrders();
  }
  const token = getToken();
  const env = await request<ApiEnvelope<RawPaginated<RawOrder>>>(`/public/customer/orders`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  return env.data.data.map(toOrder);
}

export async function fetchMyOrder(id: number): Promise<Order | null> {
  if (DEMO) {
    const { demoOrderById } = await import("./demo-data");
    return demoOrderById(id);
  }
  const token = getToken();
  try {
    const env = await request<ApiEnvelope<RawOrder>>(`/public/customer/orders/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return toOrder(env.data);
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 401)) return null;
    throw e;
  }
}
