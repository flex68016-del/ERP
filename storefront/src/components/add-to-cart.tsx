"use client";

import { useState } from "react";
import { ShoppingCart, Check } from "lucide-react";
import { useCart } from "@/lib/cart";
import type { Product } from "@/lib/types";

export function AddToCartButton({ product }: { product: Product }) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const out = product.stock_status === "out_of_stock";

  const handleAdd = () => {
    addItem(
      {
        product_id: product.id,
        slug: product.slug,
        name: product.name,
        reference: product.reference,
        price: product.promo_price ?? product.price,
        image_url: product.images[0]?.url ?? null,
        branch_id: null,
      },
      quantity
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  if (out) {
    return (
      <a
        href={`/devis?product=${product.id}`}
        className="block w-full rounded-md border border-amber-500/50 bg-transparent px-4 py-3 text-center text-sm font-bold text-amber-400 transition-colors hover:bg-amber-500/10"
      >
        Rupture de stock — Demander une commande spéciale
      </a>
    );
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="flex items-center rounded-md bg-slate-800">
        <button
          type="button"
          className="px-4 py-3 text-slate-300 hover:text-white disabled:opacity-40"
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          disabled={quantity <= 1}
          aria-label="Diminuer la quantité"
        >
          −
        </button>
        <span className="w-12 text-center font-semibold" aria-live="polite">
          {quantity}
        </span>
        <button
          type="button"
          className="px-4 py-3 text-slate-300 hover:text-white"
          onClick={() => setQuantity((q) => q + 1)}
          aria-label="Augmenter la quantité"
        >
          +
        </button>
      </div>
      <button
        type="button"
        onClick={handleAdd}
        className="flex flex-1 items-center justify-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
      >
        {added ? (
          <>
            <Check className="h-4 w-4" aria-hidden /> Ajouté au panier
          </>
        ) : (
          <>
            <ShoppingCart className="h-4 w-4" aria-hidden /> Ajouter au panier
          </>
        )}
      </button>
    </div>
  );
}
