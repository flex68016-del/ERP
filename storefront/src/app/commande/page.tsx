"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  Truck,
  Wallet,
} from "lucide-react";
import { useCart } from "@/lib/cart";
import { createOrder, ApiError } from "@/lib/api";
import { fetchBranches } from "@/lib/api";
import { formatPrice, cn } from "@/lib/utils";
import type { Branch, PaymentMethod } from "@/lib/types";

const inputCls =
  "w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-500";
const labelCls = "mb-1 block text-sm font-medium text-slate-300";

type Step = 1 | 2 | 3;

const paymentMethods: { value: PaymentMethod; label: string; hint: string }[] = [
  { value: "cash_on_delivery", label: "Espèces à la livraison / retrait", hint: "Payez en espèces à la réception de votre commande." },
  { value: "tmoney", label: "TMoney", hint: "Envoyez le montant au +228 90 00 00 00 — référence : votre n° de commande. Instructions affichées après validation." },
  { value: "flooz", label: "Flooz", hint: "Envoyez le montant au +228 90 00 00 00 — référence : votre n° de commande. Instructions affichées après validation." },
  { value: "bank_transfer", label: "Virement bancaire", hint: "Coordonnées bancaires communiquées après validation de la commande." },
];

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, clear } = useCart();
  const [step, setStep] = useState<Step>(1);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", company: "" });
  const [fulfillment, setFulfillment] = useState<"pickup" | "delivery">("pickup");
  const [branchId, setBranchId] = useState<number | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("cash_on_delivery");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    fetchBranches()
      .then((b) => {
        setBranches(b);
        if (b.length > 0) setBranchId((id) => id ?? b[0].id);
      })
      .catch(() => setBranches([]));
  }, []);

  const deliveryFee = fulfillment === "delivery" ? 5000 : 0;
  const total = subtotal + deliveryFee;

  const step1Valid = customer.name.trim().length >= 2 && /\S+@\S+\.\S+/.test(customer.email) && customer.phone.trim().length >= 8;
  const step2Valid = fulfillment === "pickup" ? branchId !== null : deliveryAddress.trim().length >= 10;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!step2Valid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const order = await createOrder({
        customer: {
          name: customer.name.trim(),
          email: customer.email.trim(),
          phone: customer.phone.trim(),
          company: customer.company.trim() || undefined,
        },
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
          unit_price: i.price,
        })),
        fulfillment,
        branch_id: fulfillment === "pickup" ? branchId : null,
        delivery_address: fulfillment === "delivery" ? deliveryAddress.trim() : null,
        payment_method: payment,
        notes: notes.trim() || undefined,
      });
      clear();
      sessionStorage.setItem(
        "chimaco_last_order",
        JSON.stringify({ reference: order.reference, total: order.total, payment_method: order.payment_method })
      );
      router.push(`/commande/confirmation?ref=${encodeURIComponent(order.reference)}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de la commande. Réessayez.");
      setSubmitting(false);
    }
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
        <Package className="mx-auto h-12 w-12 text-slate-600" aria-hidden />
        <h1 className="mt-4 text-2xl font-bold text-white">Aucun article dans le panier</h1>
        <Link href="/produits" className="mt-5 inline-block rounded-md bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400">
          Parcourir le catalogue
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-black text-white">Passer commande</h1>

      {/* Stepper */}
      <ol className="mt-6 flex items-center gap-2 text-sm" aria-label="Étapes de commande">
        {[
          { n: 1, label: "Vos informations" },
          { n: 2, label: "Retrait ou livraison" },
          { n: 3, label: "Paiement" },
        ].map((s, i) => (
          <li key={s.n} className="flex items-center gap-2">
            {i > 0 && <span className="h-px w-6 bg-slate-700 sm:w-10" aria-hidden />}
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold",
                step > s.n
                  ? "bg-emerald-500 text-white"
                  : step === s.n
                    ? "bg-amber-500 text-slate-950"
                    : "bg-slate-800 text-slate-400"
              )}
              aria-current={step === s.n ? "step" : undefined}
            >
              {step > s.n ? <CheckCircle2 className="h-4 w-4" /> : s.n}
            </span>
            <span className={cn("hidden sm:inline", step === s.n ? "font-semibold text-white" : "text-slate-400")}>
              {s.label}
            </span>
          </li>
        ))}
      </ol>

      <form onSubmit={onSubmit} className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {/* ÉTAPE 1 */}
          {step === 1 && (
            <fieldset className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <legend className="px-2 text-lg font-bold text-white">Vos informations</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className={labelCls}>Nom complet *</label>
                  <input id="c-name" required minLength={2} className={inputCls}
                    value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                    placeholder="Votre nom" />
                </div>
                <div>
                  <label htmlFor="c-phone" className={labelCls}>Téléphone / WhatsApp *</label>
                  <input id="c-phone" required className={inputCls}
                    value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                    placeholder="+228 90 00 00 00" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="c-email" className={labelCls}>Email *</label>
                  <input id="c-email" type="email" required className={inputCls}
                    value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                    placeholder="vous@exemple.com" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="c-company" className={labelCls}>Entreprise (optionnel)</label>
                  <input id="c-company" className={inputCls}
                    value={customer.company} onChange={(e) => setCustomer({ ...customer, company: e.target.value })}
                    placeholder="Raison sociale" />
                </div>
              </div>
              <button
                type="button"
                disabled={!step1Valid}
                onClick={() => setStep(2)}
                className="mt-6 inline-flex items-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
              >
                Continuer <ArrowRight className="h-4 w-4" aria-hidden />
              </button>
            </fieldset>
          )}

          {/* ÉTAPE 2 */}
          {step === 2 && (
            <fieldset className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <legend className="px-2 text-lg font-bold text-white">Retrait ou livraison</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setFulfillment("pickup")}
                  className={cn(
                    "flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                    fulfillment === "pickup" ? "border-amber-500 bg-amber-500/10" : "border-slate-700 hover:border-slate-500"
                  )}
                  aria-pressed={fulfillment === "pickup"}
                >
                  <Package className="mt-0.5 h-5 w-5 text-amber-500" aria-hidden />
                  <span>
                    <span className="block font-semibold text-white">Retrait en agence</span>
                    <span className="block text-xs text-slate-400">Gratuit — prêt sous 24-48h</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillment("delivery")}
                  className={cn(
                    "flex items-start gap-3 rounded-lg border p-4 text-left transition-colors",
                    fulfillment === "delivery" ? "border-amber-500 bg-amber-500/10" : "border-slate-700 hover:border-slate-500"
                  )}
                  aria-pressed={fulfillment === "delivery"}
                >
                  <Truck className="mt-0.5 h-5 w-5 text-amber-500" aria-hidden />
                  <span>
                    <span className="block font-semibold text-white">Livraison</span>
                    <span className="block text-xs text-slate-400">5 000 FCFA — Lomé & environs</span>
                  </span>
                </button>
              </div>

              {fulfillment === "pickup" ? (
                <div className="mt-5">
                  <label htmlFor="branch" className={labelCls}>Agence de retrait *</label>
                  <select id="branch" className={inputCls} value={branchId ?? ""}
                    onChange={(e) => setBranchId(Number(e.target.value))}>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name} — {b.city}</option>
                    ))}
                  </select>
                  {branches.length === 0 && (
                    <p className="mt-2 text-xs text-slate-500">Chargement des agences…</p>
                  )}
                </div>
              ) : (
                <div className="mt-5">
                  <label htmlFor="addr" className={labelCls}>Adresse de livraison *</label>
                  <textarea id="addr" rows={3} required className={inputCls}
                    value={deliveryAddress} onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Quartier, rue, point de repère, Lomé" />
                </div>
              )}

              <div className="mt-4">
                <label htmlFor="notes" className={labelCls}>Notes (optionnel)</label>
                <input id="notes" className={inputCls} value={notes}
                  onChange={(e) => setNotes(e.target.value)} placeholder="Instructions particulières" />
              </div>

              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-600 px-5 py-3 text-sm font-semibold text-white hover:border-slate-400">
                  <ArrowLeft className="h-4 w-4" aria-hidden /> Retour
                </button>
                <button type="button" disabled={!step2Valid} onClick={() => setStep(3)}
                  className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40">
                  Continuer <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </fieldset>
          )}

          {/* ÉTAPE 3 */}
          {step === 3 && (
            <fieldset className="rounded-xl border border-slate-800 bg-slate-900 p-6">
              <legend className="px-2 text-lg font-bold text-white">Mode de paiement</legend>
              <div className="space-y-3" role="radiogroup" aria-label="Mode de paiement">
                {paymentMethods.map((m) => (
                  <label
                    key={m.value}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition-colors",
                      payment === m.value ? "border-amber-500 bg-amber-500/10" : "border-slate-700 hover:border-slate-500"
                    )}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={m.value}
                      checked={payment === m.value}
                      onChange={() => setPayment(m.value)}
                      className="mt-1 h-4 w-4 accent-amber-500"
                    />
                    <span>
                      <span className="flex items-center gap-2 font-semibold text-white">
                        <Wallet className="h-4 w-4 text-amber-500" aria-hidden /> {m.label}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-400">{m.hint}</span>
                    </span>
                  </label>
                ))}
              </div>

              {error && (
                <p className="mt-4 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  {error}
                </p>
              )}

              <div className="mt-6 flex gap-3">
                <button type="button" onClick={() => setStep(2)}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-600 px-5 py-3 text-sm font-semibold text-white hover:border-slate-400">
                  <ArrowLeft className="h-4 w-4" aria-hidden /> Retour
                </button>
                <button type="submit" disabled={submitting}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50">
                  {submitting ? (
                    <><Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Envoi en cours…</>
                  ) : (
                    <>Confirmer la commande — {formatPrice(total)}</>
                  )}
                </button>
              </div>
            </fieldset>
          )}
        </div>

        {/* Récap articles */}
        <aside className="h-fit rounded-xl border border-slate-800 bg-slate-900 p-6 lg:sticky lg:top-24">
          <h2 className="font-bold text-white">Votre commande</h2>
          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto">
            {items.map((i) => (
              <li key={i.product_id} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-slate-300">
                  <span className="font-semibold text-white">{i.quantity}×</span> {i.name}
                </span>
                <span className="shrink-0 font-medium text-slate-200">{formatPrice(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-slate-800 pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-400">Sous-total</dt>
              <dd className="text-slate-200">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-400">Livraison</dt>
              <dd className="text-slate-200">{deliveryFee > 0 ? formatPrice(deliveryFee) : "Gratuite"}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-3 text-base">
              <dt className="font-bold text-white">Total</dt>
              <dd className="font-black text-amber-400">{formatPrice(total)}</dd>
            </div>
          </dl>
          {fulfillment === "pickup" && branchId && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5" aria-hidden />
              Retrait : {branches.find((b) => b.id === branchId)?.name}
            </p>
          )}
        </aside>
      </form>
    </div>
  );
}
