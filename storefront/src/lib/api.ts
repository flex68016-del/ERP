import type {
  ApiEnvelope,
  Branch,
  Category,
  Customer,
  Order,
  Paginated,
  Product,
  ProductFilters,
  Quote,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";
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
  const res = await fetch(`${API_URL}${path}`, {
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

/* ---------- Catalogue public ---------- */

export async function fetchProducts(
  filters: ProductFilters = {}
): Promise<Paginated<Product>> {
  if (DEMO) return (await import("./demo-data")).demoProducts(filters);
  const env = await request<ApiEnvelope<Paginated<Product>> | Paginated<Product>>(
    `/public/products${qs({
      q: filters.q,
      category: filters.category,
      brand: filters.brand,
      vehicle: filters.vehicle,
      min_price: filters.min_price,
      max_price: filters.max_price,
      in_stock: filters.in_stock,
      page: filters.page ?? 1,
      per_page: filters.per_page ?? 12,
    })}`
  );
  // L'API peut envelopper dans {data:{data:[],meta:{}}} ou renvoyer directement.
  if ("data" in env && Array.isArray((env as Paginated<Product>).data)) {
    return env as Paginated<Product>;
  }
  const wrapped = env as ApiEnvelope<Paginated<Product>>;
  return wrapped.data;
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  if (DEMO) return (await import("./demo-data")).demoProductBySlug(slug);
  try {
    const env = await request<ApiEnvelope<Product>>(`/public/products/${slug}`);
    return env.data;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  }
}

export async function fetchCategories(): Promise<Category[]> {
  if (DEMO) return (await import("./demo-data")).demoCategories();
  const env = await request<ApiEnvelope<Category[]> | Category[]>(`/public/categories`);
  if (Array.isArray(env)) return env;
  return (env as ApiEnvelope<Category[]>).data;
}

export async function fetchBrands() {
  if (DEMO) return (await import("./demo-data")).demoBrands();
  const env = await request<ApiEnvelope<{ id: number; slug: string; name: string }[]> | { id: number; slug: string; name: string }[]>(`/public/brands`);
  if (Array.isArray(env)) return env;
  return (env as ApiEnvelope<{ id: number; slug: string; name: string }[]>).data;
}

export async function fetchBranches(): Promise<Branch[]> {
  if (DEMO) return (await import("./demo-data")).demoBranches();
  const env = await request<ApiEnvelope<Branch[]> | Branch[]>(`/public/branches`);
  if (Array.isArray(env)) return env;
  return (env as ApiEnvelope<Branch[]>).data;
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

export async function createOrder(payload: OrderPayload): Promise<Order> {
  if (DEMO) {
    const { demoCreateOrder } = await import("./demo-data");
    return demoCreateOrder(payload);
  }
  const env = await request<ApiEnvelope<Order>>(`/public/orders`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return env.data;
}

export interface QuotePayload {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  message?: string;
  items: { product_id?: number | null; reference?: string; name: string; quantity: number }[];
}

export async function createQuote(payload: QuotePayload): Promise<Quote> {
  if (DEMO) {
    const { demoCreateQuote } = await import("./demo-data");
    return demoCreateQuote(payload);
  }
  const env = await request<ApiEnvelope<Quote>>(`/public/quotes`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return env.data;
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
  const env = await request<ApiEnvelope<{ customer: Customer; token: string }>>(
    `/public/register`,
    { method: "POST", body: JSON.stringify(payload) }
  );
  setToken(env.data.token);
  return env.data.customer;
}

export async function loginCustomer(payload: {
  email: string;
  password: string;
}): Promise<Customer> {
  if (DEMO) {
    const { demoLogin } = await import("./demo-data");
    return demoLogin(payload);
  }
  const env = await request<ApiEnvelope<{ customer: Customer; token: string }>>(
    `/public/login`,
    { method: "POST", body: JSON.stringify(payload) }
  );
  setToken(env.data.token);
  return env.data.customer;
}

export async function fetchMyOrders(): Promise<Order[]> {
  if (DEMO) {
    const { demoOrders } = await import("./demo-data");
    return demoOrders();
  }
  const token = getToken();
  const env = await request<ApiEnvelope<Order[]> | Order[]>(`/customer/orders`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (Array.isArray(env)) return env;
  return (env as ApiEnvelope<Order[]>).data;
}

export async function fetchMyOrder(id: number): Promise<Order | null> {
  if (DEMO) {
    const { demoOrderById } = await import("./demo-data");
    return demoOrderById(id);
  }
  const token = getToken();
  try {
    const env = await request<ApiEnvelope<Order>>(`/customer/orders/${id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    return env.data;
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 401)) return null;
    throw e;
  }
}
