import Image from "next/image";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import type { Product } from "@/lib/types";
import { formatPrice, cn } from "@/lib/utils";

const stockLabel: Record<Product["stock_status"], { text: string; className: string }> = {
  in_stock: { text: "En stock", className: "bg-emerald-500/15 text-emerald-400" },
  low_stock: { text: "Stock limité", className: "bg-amber-500/15 text-amber-400" },
  out_of_stock: { text: "Rupture", className: "bg-red-500/15 text-red-400" },
};

export function ProductCard({ product }: { product: Product }) {
  const stock = stockLabel[product.stock_status];
  const price = product.promo_price ?? product.price;
  const image = product.images[0]?.url ?? "/images/product-default.svg";

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition-shadow hover:shadow-lg hover:shadow-black/40">
      <Link href={`/produits/${product.slug}`} className="relative block aspect-[4/3] bg-slate-800">
        <Image
          src={image}
          alt={product.images[0]?.alt ?? product.name}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <span
          className={cn(
            "absolute left-3 top-3 rounded-full px-2.5 py-1 text-[11px] font-semibold",
            stock.className
          )}
        >
          {stock.text}
        </span>
        {product.promo_price && (
          <span className="absolute right-3 top-3 rounded-full bg-amber-500 px-2.5 py-1 text-[11px] font-bold text-slate-950">
            -{Math.round((1 - product.promo_price / product.price) * 100)}%
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-4">
        {product.brand && (
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            {product.brand.name}
          </p>
        )}
        <Link href={`/produits/${product.slug}`}>
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-white transition-colors hover:text-amber-400">
            {product.name}
          </h3>
        </Link>
        <p className="text-xs text-slate-500">Réf. {product.reference}</p>

        <div className="mt-auto flex items-end justify-between pt-2">
          <div>
            <p className="text-lg font-bold text-amber-400">
              {formatPrice(price, product.currency)}
            </p>
            {product.promo_price && (
              <p className="text-xs text-slate-500 line-through">
                {formatPrice(product.price, product.currency)}
              </p>
            )}
          </div>
          {product.stock_status !== "out_of_stock" ? (
            <Link
              href={`/produits/${product.slug}`}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-500 hover:text-slate-950"
            >
              <ShoppingCart className="h-3.5 w-3.5" aria-hidden />
              Ajouter
            </Link>
          ) : (
            <Link
              href="/devis"
              className="rounded-md bg-slate-800 px-3 py-2 text-xs font-semibold text-amber-400 transition-colors hover:bg-slate-700"
            >
              Demander
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
