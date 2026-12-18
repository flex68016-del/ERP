import type {
  Branch,
  Category,
  Customer,
  Order,
  OrderPayload,
  Paginated,
  Product,
  ProductFilters,
  Quote,
  QuotePayload,
} from "./types";

/**
 * Données de démonstration utilisées quand NEXT_PUBLIC_DEMO_DATA=true
 * ou quand l'API est injoignable en dev. À supprimer quand le backend
 * `/api/v1/public/*` est branché.
 */

const catImg = (categorySlug: string) =>
  `/images/product-${((categories.findIndex((c) => c.slug === categorySlug) % 6) + 1)}.svg`;

const categories: Category[] = [
  { id: 1, slug: "moteur", name: "Moteur" },
  { id: 2, slug: "freinage", name: "Freinage" },
  { id: 3, slug: "suspension", name: "Suspension & Direction" },
  { id: 4, slug: "electricite", name: "Électricité" },
  { id: 5, slug: "filtres", name: "Filtres" },
  { id: 6, slug: "pneumatique", name: "Pneumatique" },
  { id: 7, slug: "transmission", name: "Transmission" },
  { id: 8, slug: "carrosserie", name: "Carrosserie & Cabine" },
];

const brands = [
  { id: 1, slug: "bosch", name: "Bosch" },
  { id: 2, slug: "man", name: "MAN" },
  { id: 3, slug: "woco", name: "Woco" },
  { id: 4, slug: "knorr-bremse", name: "Knorr-Bremse" },
  { id: 5, slug: "filtron", name: "Filtron" },
  { id: 6, slug: "febi", name: "FEBI" },
];

const branches: Branch[] = [
  {
    id: 1,
    slug: "lomé-centre",
    name: "CHIMACO Lomé Centre",
    address: "Rue de la Paix, Adjacent au Marché Grand-Marché",
    city: "Lomé",
    phone: "+228 22 21 45 67",
    email: "centre@chimaco.tg",
    whatsapp: "+228 90 00 00 01",
    opening_hours: {
      lundi_jeudi: "08:00 - 18:00",
      vendredi: "08:00 - 19:00",
      samedi: "08:00 - 14:00",
      dimanche: "Fermé",
    },
    latitude: 6.1725,
    longitude: 1.2314,
  },
  {
    id: 2,
    slug: "lomé-port",
    name: "CHIMACO Lomé Port",
    address: "Zone Portuaire, Quai 4, près du Port Autonome",
    city: "Lomé",
    phone: "+228 22 23 45 67",
    email: "port@chimaco.tg",
    whatsapp: "+228 90 00 00 02",
    opening_hours: {
      lundi_samedi: "07:00 - 19:00",
      dimanche: "Fermé",
    },
    latitude: 6.1349,
    longitude: 1.2109,
  },
  {
    id: 3,
    slug: "kpalimé",
    name: "CHIMACO Kpalimé",
    address: "Route de Kloto, Zone Industrielle",
    city: "Kpalimé",
    phone: "+228 22 01 23 45",
    email: "kpalime@chimaco.tg",
    whatsapp: "+228 90 00 00 03",
    opening_hours: {
      lundi_samedi: "08:00 - 17:30",
      dimanche: "Fermé",
    },
    latitude: 6.8998,
    longitude: 1.2212,
  },
];

interface Seed {
  slug: string;
  reference: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  promo?: number;
  stock: Product["stock_status"];
  compat: string[];
  desc: string;
}

const seeds: Seed[] = [
  { slug: "filtre-a-huile-man-d2870", reference: "CHM-FLT-001", name: "Filtre à huile moteur", category: "filtres", brand: "man", price: 8500, stock: "in_stock", compat: ["Mercedes Actros", "Mercedes Atego", "MAN TGX"], desc: "Filtre à huile haute capacité pour moteurs diesel poids lourds." },
  { slug: "plaquettes-frein-avant-knorr-bremse", reference: "CHM-FRN-014", name: "Plaquettes de frein avant (jeu)", category: "freinage", brand: "knorr-bremse", price: 42000, promo: 38000, stock: "in_stock", compat: ["Volvo FH", "Scania R", "Mercedes Actros"], desc: "Jeu de plaquettes frein avant pour véhicules articulés." },
  { slug: "amortisseur-cabine-gaz", reference: "CHM-SUS-032", name: "Amortisseur cabine à gaz", category: "suspension", brand: "febi", price: 18500, stock: "low_stock", compat: ["Renault T", "Mercedes Atego", "Isuzu NPR"], desc: "Amortisseur pneumatique/hydraulique pour cabine." },
  { slug: "alternateur-24v-bosch", reference: "CHM-ELE-007", name: "Alternateur 24V 120A", category: "electricite", brand: "bosch", price: 95000, stock: "in_stock", compat: ["Tous véhicules 24V"], desc: "Alternateur reconditionné testé 12 mois." },
  { slug: "turbo-compresseur-man", reference: "CHM-MOT-019", name: "Turbo compresseur NEF", category: "moteur", brand: "man", price: 385000, stock: "out_of_stock", compat: ["MAN TGX Euro 5"], desc: "Turbo compresseur échange standard qualité OEM." },
  { slug: "pneu-315-80-r22-5", reference: "CHM-PNU-003", name: "Pneu 315/80 R22.5 (neuf)", category: "pneumatique", brand: "febi", price: 145000, stock: "in_stock", compat: ["Porteurs", "Semi-remorques"], desc: "Pneu radial poids lourd, sculpture traction routière." },
  { slug: "embrayage-kit-350mm", reference: "CHM-TRA-011", name: "Kit embrayage 350mm", category: "transmission", brand: "woco", price: 265000, stock: "low_stock", compat: ["Renault T", "Volvo FL"], desc: "Kit complet : plateau, disque, butée." },
  { slug: "releve-vitre-cabine", reference: "CHM-CAR-026", name: "Mécanisme lève-vitre avant", category: "carrosserie", brand: "febi", price: 32000, stock: "in_stock", compat: ["Mercedes Atego", "Renault K"], desc: "Mécanisme complet avec moteur." },
  { slug: "filtre-air-primaire", reference: "CHM-FLT-004", name: "Filtre à air primaire", category: "filtres", brand: "man", price: 62000, stock: "in_stock", compat: ["MAN TGX", "Scania R"], desc: "Cartouche filtre air moteur." },
  { slug: "compresseur-pneumatique", reference: "CHM-PNU-009", name: "Compresseur air 24V", category: "pneumatique", brand: "woco", price: 210000, stock: "in_stock", compat: ["Volvo FH", "Scania R", "Mercedes Actros"], desc: "Compresseur Wabco équivalent, montage direct." },
  { slug: "feu-arriere-led", reference: "CHM-ELE-021", name: "Feu arrière LED 24V", category: "electricite", brand: "febi", price: 14500, stock: "in_stock", compat: ["Semi-remorques", "Porteurs"], desc: "Feu arrière étanche IP67." },
  { slug: "rotule-direction", reference: "CHM-SUS-041", name: "Rotule de direction", category: "suspension", brand: "febi", price: 9800, stock: "in_stock", compat: ["Tous porteurs"], desc: "Rotule avant renforcée." },
  { slug: "pompe-injection-denso", reference: "CHM-MOT-027", name: "Pompe injection HP", category: "moteur", brand: "bosch", price: 890000, stock: "out_of_stock", compat: ["Cummins ISB", "Volvo D13"], desc: "Pompe haute pression common rail." },
  { slug: "reservoir-air-90l", reference: "CHM-PNU-015", name: "Réservoir air 90L inox", category: "pneumatique", brand: "woco", price: 135000, stock: "in_stock", compat: ["Remorques", "Camions"], desc: "Réservoir inox 90 litres, vannes conformes." },
  { slug: "alternateur-reman", reference: "CHM-ELE-008", name: "Alternateur 28V 90A", category: "electricite", brand: "woco", price: 78000, stock: "in_stock", compat: ["Engins TP", "Bus"], desc: "Alternateur 28V pour engins de chantier." },
  { slug: "courroie-distribution", reference: "CHM-MOT-033", name: "Courroie distribution multi-gorges", category: "moteur", brand: "febi", price: 18500, stock: "in_stock", compat: ["Renault Dti", "Iveco Daily"], desc: "Courroie crantée haute résistance." },
];

function toProduct(s: Seed): Product {
  const cat = categories.find((c) => c.slug === s.category);
  const brand = brands.find((b) => b.slug === s.brand);
  return {
    id: seeds.indexOf(s) + 1,
    slug: s.slug,
    reference: s.reference,
    name: s.name,
    description: s.desc,
    short_description: s.desc,
    price: s.price,
    promo_price: s.promo ?? null,
    currency: "XOF",
    stock_status: s.stock,
    stock_quantity: s.stock === "in_stock" ? 15 : s.stock === "low_stock" ? 3 : 0,
    images: [{ id: 1, url: catImg(s.category), alt: s.name }],
    brand: brand ? { id: brand.id, slug: brand.slug, name: brand.name } : null,
    category: cat ?? null,
    compatibilities: s.compat.map((label, i) => ({ id: i + 1, label })),
    specifications: {
      "Référence OEM": s.reference,
      "Poids approximatif": "1,2 - 8 kg selon modèle",
      Garantie: "12 mois",
    },
    branches: branches.map((b) => ({
      branch_id: b.id,
      branch_name: b.name,
      branch_slug: b.slug,
      quantity: s.stock === "out_of_stock" ? 0 : s.stock === "low_stock" ? 2 : 8,
    })),
  };
}

const products: Product[] = seeds.map(toProduct);

export function demoCategories() {
  return categories;
}
export function demoBrands() {
  return brands;
}
export function demoBranches() {
  return branches;
}

export async function demoProducts(filters: ProductFilters): Promise<Paginated<Product>> {
  await delay(300);
  let list = [...products];
  if (filters.q) {
    const q = filters.q.toLowerCase();
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.reference.toLowerCase().includes(q) ||
        p.brand?.name.toLowerCase().includes(q) ||
        p.compatibilities?.some((c) => c.label.toLowerCase().includes(q))
    );
  }
  if (filters.category) {
    const c = categories.find((c) => c.slug === filters.category);
    if (c) list = list.filter((p) => p.category?.id === c.id);
  }
  if (filters.brand) {
    const b = brands.find((b) => b.slug === filters.brand);
    if (b) list = list.filter((p) => p.brand?.id === b.id);
  }
  if (filters.vehicle) {
    const v = filters.vehicle.toLowerCase();
    list = list.filter((p) => p.compatibilities?.some((c) => c.label.toLowerCase().includes(v)));
  }
  if (filters.min_price) list = list.filter((p) => (p.promo_price ?? p.price) >= (filters.min_price ?? 0));
  if (filters.max_price) list = list.filter((p) => (p.promo_price ?? p.price) <= (filters.max_price ?? Infinity));
  if (filters.in_stock) list = list.filter((p) => p.stock_status !== "out_of_stock");

  const perPage = filters.per_page ?? 12;
  const page = filters.page ?? 1;
  const total = list.length;
  const lastPage = Math.max(1, Math.ceil(total / perPage));
  const start = (page - 1) * perPage;
  return {
    data: list.slice(start, start + perPage),
    meta: { current_page: page, last_page: lastPage, per_page: perPage, total },
  };
}

export async function demoProductBySlug(slug: string): Promise<Product | null> {
  await delay(200);
  return products.find((p) => p.slug === slug) ?? null;
}

export async function demoCreateOrder(payload: OrderPayload): Promise<Order> {
  await delay(700);
  const subtotal = payload.items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  const delivery_fee = payload.fulfillment === "delivery" ? 5000 : 0;
  const ref = `CHM-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
  const order: Order = {
    id: Math.floor(Math.random() * 10000),
    reference: ref,
    status: "pending",
    items: payload.items.map((i) => ({
      product_id: i.product_id,
      name: products.find((p) => p.id === i.product_id)?.name ?? `Produit #${i.product_id}`,
      reference: products.find((p) => p.id === i.product_id)?.reference ?? "",
      quantity: i.quantity,
      unit_price: i.unit_price,
      total: i.unit_price * i.quantity,
    })),
    subtotal,
    delivery_fee,
    total: subtotal + delivery_fee,
    payment_method: payload.payment_method,
    payment_status: "pending",
    fulfillment: payload.fulfillment,
    branch: payload.branch_id ? branches.find((b) => b.id === payload.branch_id) ?? null : null,
    created_at: new Date().toISOString(),
    timeline: [
      { status: "pending", at: new Date().toISOString(), label: "Commande reçue" },
    ],
  };
  demoOrdersCache = [order, ...demoOrdersCache];
  return order;
}

export async function demoCreateQuote(payload: QuotePayload): Promise<Quote> {
  await delay(600);
  const ref = `DEV-${new Date().getFullYear()}-${String(Math.floor(10000 + Math.random() * 90000))}`;
  const quote: Quote = {
    id: Math.floor(Math.random() * 10000),
    reference: ref,
    status: "pending",
    items: payload.items,
    message: payload.message ?? null,
    created_at: new Date().toISOString(),
  };
  demoQuotesCache = [quote, ...demoQuotesCache];
  return quote;
}

let demoOrdersCache: Order[] = [];
let demoQuotesCache: Quote[] = [];

export async function demoOrders(): Promise<Order[]> {
  await delay(200);
  return demoOrdersCache.length
    ? demoOrdersCache
    : [
        {
          id: 1,
          reference: "CHM-2025-DEMO01",
          status: "processing",
          items: [
            { product_id: 1, name: "Filtre à huile moteur", reference: "CHM-FLT-001", quantity: 4, unit_price: 8500, total: 34000 },
          ],
          subtotal: 34000,
          delivery_fee: 0,
          total: 34000,
          payment_method: "cash_on_delivery",
          payment_status: "pending",
          fulfillment: "pickup",
          branch: branches[0] ?? null,
          created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
          timeline: [
            { status: "pending", at: new Date(Date.now() - 86400000 * 3).toISOString(), label: "Commande reçue" },
            { status: "confirmed", at: new Date(Date.now() - 86400000 * 2).toISOString(), label: "Confirmée par l'agence" },
            { status: "processing", at: new Date(Date.now() - 86400000).toISOString(), label: "Préparation en cours" },
          ],
        },
      ];
}

export async function demoOrderById(id: number): Promise<Order | null> {
  const orders = await demoOrders();
  return orders.find((o) => o.id === id) ?? null;
}

export async function demoRegister(payload: { name: string; email: string; phone?: string }) {
  await delay(500);
  return { id: 1, name: payload.name, email: payload.email, phone: payload.phone ?? null, company: null } satisfies Customer;
}

export async function demoLogin(payload: { email: string }) {
  await delay(400);
  return { id: 1, name: "Client Démo", email: payload.email, phone: "+228 90 00 00 00", company: null } satisfies Customer;
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
