"use client";

import Image from "next/image";
import Link from "next/link";
import { X, Minus, Plus, Trash2, ShoppingCart } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/utils";

export function CartDrawer() {
  const { items, subtotal, isOpen, setIsOpen, updateQuantity, removeItem } = useCart();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Panier">
      <button
        type="button"
        className="absolute inset-0 bg-black/60"
        onClick={() => setIsOpen(false)}
        aria-label="Fermer le panier"
      />
      <aside className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <ShoppingCart className="h-5 w-5 text-amber-500" aria-hidden />
            Votre panier
          </h2>
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-slate-400">
              <ShoppingCart className="h-10 w-10 text-slate-600" aria-hidden />
              <p>Votre panier est vide.</p>
              <Link
                href="/produits"
                onClick={() => setIsOpen(false)}
                className="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
              >
                Parcourir le catalogue
              </Link>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li key={item.product_id} className="flex gap-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-slate-800">
                    {item.image_url && (
                      <Image src={item.image_url} alt={item.name} fill className="object-cover" />
                    )}
                  </div>
                  <div className="flex-1">
                    <Link
                      href={`/produits/${item.slug}`}
                      onClick={() => setIsOpen(false)}
                      className="line-clamp-2 text-sm font-medium text-white hover:text-amber-400"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500">{item.reference}</p>
                    <div className="mt-1 flex items-center justify-between">
                      <div className="flex items-center gap-1 rounded-md bg-slate-800">
                        <button
                          type="button"
                          className="p-1.5 text-slate-300 hover:text-white"
                          onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                          aria-label="Réduire la quantité"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          className="p-1.5 text-slate-300 hover:text-white"
                          onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                          aria-label="Augmenter la quantité"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-sm font-bold text-amber-400">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.product_id)}
                    className="self-start rounded p-1 text-slate-500 hover:text-red-400"
                    aria-label={`Retirer ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-slate-800 px-5 py-4">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="text-slate-400">Sous-total</span>
              <span className="text-lg font-bold text-white">{formatPrice(subtotal)}</span>
            </div>
            <Link
              href="/panier"
              onClick={() => setIsOpen(false)}
              className="block w-full rounded-md bg-amber-500 px-4 py-3 text-center text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
            >
              Voir le panier et commander
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
