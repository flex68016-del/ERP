"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Package } from "lucide-react";
import { fetchMyOrder } from "@/lib/api";
import { formatPrice, formatDateTime, cn } from "@/lib/utils";
import { OrderStatusBadge } from "@/components/badges";
import type { Order, OrderStatus } from "@/lib/types";

const timeline: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "Commande reçue" },
  { status: "confirmed", label: "Confirmée" },
  { status: "processing", label: "En préparation" },
  { status: "ready", label: "Prête" },
  { status: "out_for_delivery", label: "En livraison" },
  { status: "delivered", label: "Livrée" },
];

const paymentLabel: Record<string, string> = {
  cash_on_delivery: "Espèces à la livraison / retrait",
  tmoney: "TMoney",
  flooz: "Flooz",
  bank_transfer: "Virement bancaire",
};

const statusRank: Record<OrderStatus, number> = {
  pending: 0, confirmed: 1, processing: 2, ready: 3,
  out_for_delivery: 4, delivered: 5, cancelled: -1,
};

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);

  useEffect(() => {
    fetchMyOrder(Number(params.id))
      .then(setOrder)
      .catch(() => setOrder(null));
  }, [params.id]);

  if (order === undefined) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" aria-label="Chargement" />
      </div>
    );
  }

  if (order === null) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <Package className="mx-auto h-12 w-12 text-slate-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-white">Commande introuvable</h1>
        <p className="mt-2 text-slate-400">
          Connectez-vous à votre compte ou vérifiez le numéro de commande.
        </p>
        <Link href="/compte" className="mt-5 inline-block rounded-md bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400">
          Mon compte
        </Link>
      </div>
    );
  }

  const currentRank = statusRank[order.status] ?? 0;
  const steps = order.status === "cancelled" ? [] : timeline;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Link href="/compte" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-amber-400">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Retour à mes commandes
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-mono text-2xl font-black text-amber-400">{order.reference}</h1>
          <p className="text-sm text-slate-500">Passée le {formatDateTime(order.created_at)}</p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      {/* Timeline */}
      {steps.length > 0 && (
        <ol className="mt-8 flex items-center">
          {steps.map((s, i) => {
            const done = i <= currentRank;
            const active = i === currentRank;
            return (
              <li key={s.status} className="flex flex-1 flex-col items-center">
                <div className="flex w-full items-center">
                  <span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : done ? "bg-amber-500" : "bg-slate-800")} />
                  <span
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                      done ? "border-amber-500 bg-amber-500 text-slate-950" : "border-slate-700 bg-slate-900 text-slate-500",
                      active && "ring-4 ring-amber-500/20"
                    )}
                    aria-current={active ? "step" : undefined}
                  >
                    {done ? "✓" : i + 1}
                  </span>
                  <span className={cn("h-0.5 flex-1", i === steps.length - 1 ? "bg-transparent" : done ? "bg-amber-500" : "bg-slate-800")} />
                </div>
                <span className={cn("mt-2 text-center text-[11px] leading-tight", done ? "text-slate-200" : "text-slate-500")}>
                  {s.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 lg:col-span-2">
          <h2 className="font-bold text-white">Articles</h2>
          <ul className="mt-4 divide-y divide-slate-800">
            {order.items.map((item) => (
              <li key={item.product_id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-white">{item.name}</p>
                  <p className="text-xs text-slate-500">{item.reference} · {item.quantity} × {formatPrice(item.unit_price)}</p>
                </div>
                <span className="font-semibold text-slate-200">{formatPrice(item.total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-slate-400">Sous-total</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-400">Livraison</dt><dd>{order.delivery_fee > 0 ? formatPrice(order.delivery_fee) : "Gratuite"}</dd></div>
            <div className="flex justify-between text-base"><dt className="font-bold text-white">Total</dt><dd className="font-black text-amber-400">{formatPrice(order.total)}</dd></div>
          </dl>
        </div>

        <div className="space-y-6">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="font-bold text-white">Détails</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-400">Paiement</dt><dd className="text-slate-200">{paymentLabel[order.payment_method] ?? order.payment_method}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Statut paiement</dt><dd className="capitalize text-slate-200">{order.payment_status}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-400">Mode</dt><dd className="text-slate-200">{order.fulfillment === "pickup" ? "Retrait agence" : "Livraison"}</dd></div>
              {order.branch && (
                <div className="flex justify-between"><dt className="text-slate-400">Agence</dt><dd className="text-right text-slate-200">{order.branch.name}</dd></div>
              )}
            </dl>
          </div>
          <Link href="/contact" className="block rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-center text-sm font-semibold text-amber-400 hover:bg-amber-500/10">
            Une question sur cette commande ?
          </Link>
        </div>
      </div>
    </div>
  );
}
