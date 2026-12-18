"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, Package, MessageCircle } from "lucide-react";
import { formatPrice } from "@/lib/utils";
import type { PaymentMethod } from "@/lib/types";

interface LastOrder {
  reference: string;
  total: number;
  payment_method: PaymentMethod;
}

const paymentLabel: Record<PaymentMethod, string> = {
  cash_on_delivery: "Espèces à la livraison / retrait",
  tmoney: "TMoney",
  flooz: "Flooz",
  bank_transfer: "Virement bancaire",
};

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "+22890000001";

function Confirmation() {
  const params = useSearchParams();
  const ref = params.get("ref") ?? "";
  const [order, setOrder] = useState<LastOrder | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("chimaco_last_order");
      if (raw) setOrder(JSON.parse(raw) as LastOrder);
    } catch {
      /* ignore */
    }
  }, []);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
      <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" aria-hidden />
      <h1 className="mt-6 text-3xl font-black text-white">Commande enregistrée !</h1>
      <p className="mt-2 text-slate-400">
        Merci pour votre confiance. Notre équipe vérifie la disponibilité et vous
        confirme la commande sous 24h ouvrées.
      </p>

      <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 p-6 text-left">
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-slate-400">Numéro de commande</dt>
            <dd className="font-mono font-bold text-amber-400">{ref || order?.reference || "—"}</dd>
          </div>
          {order && (
            <>
              <div className="flex justify-between">
                <dt className="text-slate-400">Total</dt>
                <dd className="font-bold text-white">{formatPrice(order.total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Paiement</dt>
                <dd className="text-slate-200">{paymentLabel[order.payment_method]}</dd>
              </div>
            </>
          )}
        </dl>

        {order && order.payment_method !== "cash_on_delivery" && (
          <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-sm text-slate-300">
            <p className="font-semibold text-amber-400">Instructions de paiement</p>
            <p className="mt-1">
              {order.payment_method === "bank_transfer"
                ? "Nos coordonnées bancaires vous seront communiquées par WhatsApp sous peu."
                : `Envoyez ${formatPrice(order.total)} au +228 90 00 00 00 en précisant la référence ${order.reference}.`}
            </p>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Link href="/compte" className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400">
          <Package className="h-4 w-4" aria-hidden /> Suivre ma commande
        </Link>
        <a
          href={`https://wa.me/${WHATSAPP.replace(/\D/g, "")}?text=${encodeURIComponent(`Bonjour, je confirme ma commande ${ref}`)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-md border border-emerald-600 px-6 py-3 text-sm font-bold text-emerald-400 hover:bg-emerald-500/10"
        >
          <MessageCircle className="h-4 w-4" aria-hidden /> Confirmer sur WhatsApp
        </a>
      </div>
    </div>
  );
}

export default function ConfirmationPage() {
  return (
    <Suspense>
      <Confirmation />
    </Suspense>
  );
}
