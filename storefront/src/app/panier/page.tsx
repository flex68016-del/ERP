"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingCart, ArrowRight } from "lucide-react";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();

  if (items.length === 0) {
    return (
      <div className="mx-auto flex max-w-7xl flex-col items-center px-4 py-24 text-center sm:px-6">
        <ShoppingCart className="h-14 w-14 text-slate-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-white">Votre panier est vide</h1>
        <p className="mt-2 text-slate-400">
          Parcourez le catalogue pour trouver les pièces de votre véhicule.
        </p>
        <Link
          href="/produits"
          className="mt-6 inline-flex items-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          Voir le catalogue <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black text-white">Panier</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <ul className="space-y-4 lg:col-span-2">
          {items.map((item) => (
            <li
              key={item.product_id}
              className="flex gap-4 rounded-xl border border-slate-800 bg-slate-900 p-4"
            >
              <Link href={`/produits/${item.slug}`} className="relative h-24 w-24 shrink-0 overflow-hidden rounded-md bg-slate-800">
                {item.image_url && (
                  <Image src={item.image_url} alt={item.name} fill className="object-cover" />
                )}
              </Link>
              <div className="flex flex-1 flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link href={`/produits/${item.slug}`} className="font-semibold text-white hover:text-amber-400">
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500">Réf. {item.reference}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(item.product_id)}
                    className="rounded p-1.5 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                    aria-label={`Retirer ${item.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <div className="flex items-center rounded-md bg-slate-800">
                    <button
                      type="button"
                      className="p-2 text-slate-300 hover:text-white disabled:opacity-40"
                      onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                      disabled={item.quantity <= 1}
                      aria-label="Diminuer"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-10 text-center text-sm font-semibold">{item.quantity}</span>
                    <button
                      type="button"
                      className="p-2 text-slate-300 hover:text-white"
                      onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                      aria-label="Augmenter"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="font-bold text-amber-400">
                    {formatPrice(item.price * item.quantity)}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Récap */}
        <aside className="h-fit rounded-xl border border-slate-800 bg-slate-900 p-6 lg:sticky lg:top-24">
          <h2 className="font-bold text-white">Récapitulatif</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-400">Sous-total</dt>
              <dd className="font-semibold text-white">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Livraison</dt>
              <dd className="text-slate-400">Calculée à la commande</dd>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-3 text-base">
              <dt className="font-semibold text-white">Total estimé</dt>
              <dd className="font-black text-amber-400">{formatPrice(subtotal)}</dd>
            </div>
          </dl>
          <Link
            href="/commande"
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-4 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
          >
            Passer commande <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link
            href="/produits"
            className="mt-2 block text-center text-sm font-medium text-slate-400 hover:text-amber-400"
          >
            Continuer mes achats
          </Link>
        </aside>
      </div>
    </div>
  );
}
