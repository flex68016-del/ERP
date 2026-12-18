import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Package, Truck, ShieldCheck, Headset, Warehouse } from "lucide-react";
import type { Metadata } from "next";
import { fetchCategories, fetchProducts } from "@/lib/api";
import { ProductCard } from "@/components/product-card";

export const metadata: Metadata = {
  title: "CHIMACO — Pièces détachées camions & poids lourds à Lomé",
  description:
    "Import-export et distribution de pièces détachées pour camions, bus et engins de chantier. Catalogue en ligne, 3 agences à Lomé et Kpalimé, livraison ou retrait.",
};

const categoryImages: Record<string, string> = {
  moteur: "/images/cat-moteur.svg",
  freinage: "/images/cat-freinage.svg",
  suspension: "/images/cat-suspension.svg",
  electricite: "/images/cat-electricite.svg",
  filtres: "/images/cat-filtres.svg",
  pneumatique: "/images/cat-pneumatique.svg",
  transmission: "/images/cat-transmission.svg",
  carrosserie: "/images/cat-carrosserie.svg",
};

export default async function HomePage() {
  const [categories, featured] = await Promise.all([
    fetchCategories().catch(() => []),
    fetchProducts({ per_page: 8, in_stock: true }).catch(() => ({
      data: [],
      meta: { current_page: 1, last_page: 1, per_page: 8, total: 0 },
    })),
  ]);

  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden bg-slate-950">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-30"
          style={{ backgroundImage: "url(/images/hero.svg)" }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-slate-950/40" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 py-24 sm:px-6 sm:py-32">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-amber-400">
            <Warehouse className="h-3.5 w-3.5" aria-hidden />
            Import · Export · Distribution
          </p>
          <h1 className="max-w-3xl text-4xl font-black leading-tight tracking-tight text-white sm:text-6xl">
            Pièces détachées poids lourds,
            <span className="text-amber-500"> prêtes au départ.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-slate-300">
            CHIMACO HOLDING approvisionne camions, bus et engins de chantier en
            Afrique de l&apos;Ouest. Catalogue en ligne, stock multi-agences,
            sourcing international.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link
              href="/produits"
              className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-6 py-3.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
            >
              Voir le catalogue <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <Link
              href="/devis"
              className="inline-flex items-center gap-2 rounded-md border border-slate-600 px-6 py-3.5 text-sm font-bold text-white transition-colors hover:border-amber-500 hover:text-amber-400"
            >
              Demander un devis
            </Link>
          </div>
          <dl className="mt-14 grid max-w-2xl grid-cols-3 gap-6 border-t border-slate-800 pt-8">
            {[
              ["3", "Agences"],
              ["500+", "Références"],
              ["24h", "Délai devis"],
            ].map(([v, l]) => (
              <div key={l}>
                <dt className="text-2xl font-black text-amber-400 sm:text-3xl">{v}</dt>
                <dd className="text-xs uppercase tracking-wide text-slate-400">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* CATÉGORIES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white sm:text-3xl">Nos catégories</h2>
            <p className="mt-1 text-slate-400">Tout l&apos;essentiel pour vos véhicules.</p>
          </div>
          <Link href="/produits" className="hidden text-sm font-semibold text-amber-400 hover:text-amber-300 sm:inline">
            Tout voir →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {categories.map((c) => (
            <Link
              key={c.id}
              href={`/produits?category=${c.slug}`}
              className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-800 bg-slate-900"
            >
              <div
                className="absolute inset-0 bg-cover bg-center opacity-40 transition-transform duration-300 group-hover:scale-105"
                style={{
                  backgroundImage: `url(${categoryImages[c.slug] ?? "/images/product-default.svg"})`,
                }}
                aria-hidden
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 to-transparent" aria-hidden />
              <span className="absolute bottom-3 left-3 text-sm font-bold text-white sm:text-base">
                {c.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* PRODUITS PHARES */}
      {featured.data.length > 0 && (
        <section className="border-y border-slate-800 bg-slate-900/40">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
            <div className="mb-8 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white sm:text-3xl">Produits phares</h2>
                <p className="mt-1 text-slate-400">Les références les plus demandées.</p>
              </div>
              <Link href="/produits" className="text-sm font-semibold text-amber-400 hover:text-amber-300">
                Catalogue complet →
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featured.data.slice(0, 8).map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SERVICES RÉSUMÉ */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Truck,
              title: "Import-Export",
              text: "Sourcing direct Asie & Europe, transit douanier géré, livraisons vers toute l'Afrique de l'Ouest.",
            },
            {
              icon: ShieldCheck,
              title: "Stock multi-agences",
              text: "Réservations et retraits dans nos 3 agences. Disponibilité visible en temps réel.",
            },
            {
              icon: Headset,
              title: "Conseil technique",
              text: "Nos équipes identifient la bonne pièce pour votre véhicule — par téléphone ou sur place.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <h3 className="mb-2 font-bold text-white">{title}</h3>
              <p className="text-sm leading-relaxed text-slate-400">{text}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex justify-center">
          <Link
            href="/agences"
            className="inline-flex items-center gap-2 rounded-md border border-amber-500/50 px-6 py-3 text-sm font-bold text-amber-400 transition-colors hover:bg-amber-500/10"
          >
            <Package className="h-4 w-4" aria-hidden /> Retrouver nos agences
          </Link>
        </div>
      </section>
    </div>
  );
}
