import type { Metadata } from "next";
import { Suspense } from "react";
import { fetchBrands, fetchBranches, fetchCategories, fetchProducts } from "@/lib/api";
import { ProductCard } from "@/components/product-card";
import { ProductFilters } from "@/components/product-filters";
import type { ProductFilters as Filters } from "@/lib/types";

export const metadata: Metadata = {
  title: "Catalogue produits",
  description:
    "Catalogue de pièces détachées pour camions et poids lourds : moteur, freinage, suspension, électricité, filtres, pneumatique.",
};

interface SearchParams {
  q?: string;
  category?: string;
  brand?: string;
  vehicle?: string;
  branch?: string;
  min_price?: string;
  max_price?: string;
  in_stock?: string;
  page?: string;
}

const compatibilities = [
  "Mercedes Actros",
  "Mercedes Atego",
  "MAN TGX",
  "Volvo FH",
  "Volvo FL",
  "Scania R",
  "Renault T",
  "Isuzu NPR",
  "Iveco Daily",
];

async function Catalog({ params }: { params: SearchParams }) {
  const filters: Filters = {
    q: params.q,
    category: params.category,
    brand: params.brand,
    vehicle: params.vehicle,
    min_price: params.min_price ? Number(params.min_price) : undefined,
    max_price: params.max_price ? Number(params.max_price) : undefined,
    in_stock: params.in_stock === "1",
    page: params.page ? Number(params.page) : 1,
    per_page: 12,
  };

  const [categories, brands, branches, result] = await Promise.all([
    fetchCategories().catch(() => []),
    fetchBrands().catch(() => []),
    fetchBranches().catch(() => []),
    fetchProducts(filters).catch(() => ({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 12, total: 0 },
    })),
  ]);

  const { data: products, meta } = result;
  const page = meta.current_page;

  function pageHref(p: number) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v) sp.set(k, v);
    }
    sp.set("page", String(p));
    return `/produits?${sp.toString()}`;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-black text-white">Catalogue produits</h1>
        <p className="mt-1 text-slate-400">
          Pièces détachées camions & poids lourds — tous prix en FCFA (XOF).
        </p>
      </header>

      <Suspense>
        <ProductFilters
          categories={categories}
          brands={brands}
          branches={branches}
          compatibilities={compatibilities}
          total={meta.total}
        />
      </Suspense>

      {products.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-800 bg-slate-900 p-12 text-center">
          <p className="text-lg font-semibold text-white">Aucun produit trouvé</p>
          <p className="mt-1 text-sm text-slate-400">
            Essayez d&apos;élargir vos filtres ou demandez un devis pour une pièce
            spécifique.
          </p>
          <a
            href="/devis"
            className="mt-4 inline-block rounded-md bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Demander un devis
          </a>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>

          {meta.last_page > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
              {page > 1 && (
                <a
                  href={pageHref(page - 1)}
                  className="rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  ← Précédent
                </a>
              )}
              {Array.from({ length: meta.last_page }, (_, i) => i + 1)
                .filter((p) => Math.abs(p - page) <= 2 || p === 1 || p === meta.last_page)
                .map((p, idx, arr) => (
                  <span key={p} className="flex items-center gap-2">
                    {idx > 0 && arr[idx - 1] !== p - 1 && <span className="text-slate-600">…</span>}
                    <a
                      href={pageHref(p)}
                      aria-current={p === page ? "page" : undefined}
                      className={
                        p === page
                          ? "rounded-md bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950"
                          : "rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                      }
                    >
                      {p}
                    </a>
                  </span>
                ))}
              {page < meta.last_page && (
                <a
                  href={pageHref(page + 1)}
                  className="rounded-md border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
                >
                  Suivant →
                </a>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  return <Catalog params={params} />;
}
