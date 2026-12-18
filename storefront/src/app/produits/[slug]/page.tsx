import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fetchProductBySlug } from "@/lib/api";
import { AddToCartButton } from "@/components/add-to-cart";
import { StockBadge } from "@/components/badges";
import { formatPrice } from "@/lib/utils";
import { Package, MapPin, FileText } from "lucide-react";
import type { Product } from "@/lib/types";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await fetchProductBySlug(slug).catch(() => null);
  if (!product) return { title: "Produit introuvable" };
  return {
    title: product.name,
    description:
      product.short_description ??
      `${product.name} — réf. ${product.reference}. Pièce détachée ${product.brand?.name ?? ""} pour poids lourds, disponible à Lomé.`,
    openGraph: {
      images: product.images[0] ? [product.images[0].url] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product: Product | null = await fetchProductBySlug(slug).catch(() => null);
  if (!product) notFound();

  const price = product.promo_price ?? product.price;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.reference,
    brand: product.brand ? { "@type": "Brand", name: product.brand.name } : undefined,
    image: product.images[0]?.url,
    description: product.description ?? product.short_description ?? undefined,
    offers: {
      "@type": "Offer",
      price: price,
      priceCurrency: product.currency || "XOF",
      availability:
        product.stock_status === "out_of_stock"
          ? "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="mb-6 text-sm text-slate-500" aria-label="Fil d'Ariane">
        <Link href="/" className="hover:text-amber-400">Accueil</Link>
        {" / "}
        <Link href="/produits" className="hover:text-amber-400">Produits</Link>
        {" / "}
        {product.category && (
          <>
            <Link href={`/produits?category=${product.category.slug}`} className="hover:text-amber-400">
              {product.category.name}
            </Link>
            {" / "}
          </>
        )}
        <span className="text-slate-300">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* Images */}
        <div>
          <div className="relative aspect-square overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <Image
              src={product.images[0]?.url ?? "/images/product-default.svg"}
              alt={product.images[0]?.alt ?? product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
            <div className="absolute left-4 top-4">
              <StockBadge status={product.stock_status} />
            </div>
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {product.images.map((img) => (
                <div key={img.id} className="relative aspect-square overflow-hidden rounded-md border border-slate-800 bg-slate-900">
                  <Image src={img.url} alt={img.alt ?? product.name} fill sizes="120px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Infos */}
        <div>
          {product.brand && (
            <p className="text-sm font-semibold uppercase tracking-wide text-amber-500">
              {product.brand.name}
            </p>
          )}
          <h1 className="mt-1 text-3xl font-black text-white">{product.name}</h1>
          <p className="mt-2 text-sm text-slate-400">
            Référence : <span className="font-mono text-slate-200">{product.reference}</span>
            {product.category && <> · {product.category.name}</>}
          </p>

          <div className="mt-6 flex items-baseline gap-3">
            <p className="text-4xl font-black text-amber-400">{formatPrice(price)}</p>
            {product.promo_price && (
              <p className="text-lg text-slate-500 line-through">{formatPrice(product.price)}</p>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">Prix TTC — FCFA (XOF)</p>

          {product.description && (
            <p className="mt-5 leading-relaxed text-slate-300">{product.description}</p>
          )}

          {/* Compatibilités */}
          {product.compatibilities && product.compatibilities.length > 0 && (
            <div className="mt-6">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-300">
                <Package className="h-4 w-4 text-amber-500" aria-hidden />
                Compatibilité véhicules
              </h2>
              <ul className="mt-2 flex flex-wrap gap-2">
                {product.compatibilities.map((c) => (
                  <li key={c.id} className="rounded-full border border-slate-700 bg-slate-800/60 px-3 py-1 text-xs text-slate-200">
                    {c.label}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Stock par agence */}
          {product.branches && product.branches.length > 0 && (
            <div className="mt-6">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-300">
                <MapPin className="h-4 w-4 text-amber-500" aria-hidden />
                Disponibilité par agence
              </h2>
              <ul className="mt-2 space-y-1.5">
                {product.branches.map((b) => (
                  <li key={b.branch_id} className="flex items-center justify-between rounded-md bg-slate-800/50 px-3 py-2 text-sm">
                    <span className="text-slate-200">{b.branch_name}</span>
                    <span className={b.quantity > 0 ? "text-emerald-400" : "text-red-400"}>
                      {b.quantity > 0 ? `${b.quantity} en stock` : "Rupture"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Specs */}
          {product.specifications && Object.keys(product.specifications).length > 0 && (
            <div className="mt-6">
              <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-300">
                <FileText className="h-4 w-4 text-amber-500" aria-hidden />
                Caractéristiques
              </h2>
              <dl className="mt-2 divide-y divide-slate-800 rounded-md border border-slate-800">
                {Object.entries(product.specifications).map(([k, v]) => (
                  <div key={k} className="flex justify-between px-3 py-2 text-sm">
                    <dt className="text-slate-400">{k}</dt>
                    <dd className="font-medium text-slate-200">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}

          <div className="mt-8">
            <AddToCartButton product={product} />
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Besoin de plusieurs pièces ou d&apos;un volume ?{" "}
            <Link href={`/devis?product=${product.id}`} className="font-semibold text-amber-400 hover:text-amber-300">
              Demandez un devis groupé
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
