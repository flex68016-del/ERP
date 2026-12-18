"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState, type FormEvent } from "react";
import { FileText, Plus, Trash2, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { useCart } from "@/lib/cart";
import { createQuote, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { Quote } from "@/lib/types";

const inputCls =
  "w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-500";
const labelCls = "mb-1 block text-sm font-medium text-slate-300";

interface QuoteLine {
  product_id: number | null;
  name: string;
  quantity: number;
}

function QuoteForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { items } = useCart();
  const [lines, setLines] = useState<QuoteLine[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Quote | null>(null);

  // Pré-remplit depuis le panier ou ?product=ID
  useEffect(() => {
    const pid = searchParams.get("product");
    if (pid) {
      const id = Number(pid);
      setLines([{ product_id: id, name: `Produit #${id} — complétez la référence`, quantity: 1 }]);
    } else if (items.length > 0) {
      setLines(items.map((i) => ({ product_id: i.product_id, name: i.name, quantity: i.quantity })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const valid =
    name.trim().length >= 2 &&
    /\S+@\S+\.\S+/.test(email) &&
    lines.some((l) => l.name.trim().length >= 2 && l.quantity > 0);

  function updateLine(idx: number, patch: Partial<QuoteLine>) {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const quote = await createQuote({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        company: company.trim() || undefined,
        message: message.trim() || undefined,
        items: lines
          .filter((l) => l.name.trim().length >= 2)
          .map((l) => ({
            product_id: l.product_id,
            name: l.name.trim(),
            quantity: Math.max(1, l.quantity),
          })),
      });
      setDone(quote);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Erreur lors de l'envoi du devis.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center sm:px-6">
        <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" aria-hidden />
        <h1 className="mt-5 text-2xl font-bold text-white">Devis demandé !</h1>
        <p className="mt-2 text-slate-400">
          Référence : <span className="font-mono font-bold text-amber-400">{done.reference}</span>
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Notre équipe vous répond avec une offre sous 24-48h ouvrées.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link href="/produits" className="rounded-md bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-400">
            Continuer mes achats
          </Link>
          <Link href="/contact" className="rounded-md border border-slate-600 px-5 py-2.5 text-sm font-semibold text-white hover:border-amber-500 hover:text-amber-400">
            Contacter l'équipe
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <header className="mb-8">
        <h1 className="flex items-center gap-3 text-3xl font-black text-white">
          <FileText className="h-8 w-8 text-amber-500" aria-hidden /> Demander un devis
        </h1>
        <p className="mt-2 text-slate-400">
          Pièce rare, volume important ou référence introuvable — listez vos
          besoins, nous tarifions sous 24-48h.
        </p>
      </header>

      <form onSubmit={onSubmit} className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <fieldset className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <legend className="px-2 font-bold text-white">Articles demandés</legend>
            <div className="space-y-3">
              {lines.map((l, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-lg border border-slate-800 p-3 sm:flex-row sm:items-center">
                  <input
                    className={cn(inputCls, "flex-1")}
                    placeholder="Référence ou désignation de la pièce"
                    value={l.name}
                    onChange={(e) => updateLine(i, { name: e.target.value })}
                    aria-label={`Pièce ${i + 1}`}
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      className={cn(inputCls, "w-20")}
                      value={l.quantity}
                      onChange={(e) => updateLine(i, { quantity: Number(e.target.value) })}
                      aria-label={`Quantité pièce ${i + 1}`}
                    />
                    <button
                      type="button"
                      onClick={() => setLines((prev) => prev.filter((_, j) => j !== i))}
                      className="rounded-md p-2 text-slate-500 hover:bg-slate-800 hover:text-red-400"
                      aria-label="Retirer la ligne"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setLines((prev) => [...prev, { product_id: null, name: "", quantity: 1 }])}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 hover:border-amber-500 hover:text-amber-400"
            >
              <Plus className="h-4 w-4" aria-hidden /> Ajouter une pièce
            </button>
          </fieldset>

          <fieldset className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <legend className="px-2 font-bold text-white">Vos coordonnées</legend>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="q-name" className={labelCls}>Nom / Société *</label>
                <input id="q-name" required value={name} onChange={(e) => setName(e.target.value)} className={inputCls} placeholder="Nom ou raison sociale" />
              </div>
              <div>
                <label htmlFor="q-email" className={labelCls}>Email *</label>
                <input id="q-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} placeholder="vous@exemple.com" />
              </div>
              <div>
                <label htmlFor="q-phone" className={labelCls}>Téléphone / WhatsApp</label>
                <input id="q-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} placeholder="+228 90 00 00 00" />
              </div>
              <div>
                <label htmlFor="q-company" className={labelCls}>Entreprise</label>
                <input id="q-company" value={company} onChange={(e) => setCompany(e.target.value)} className={inputCls} placeholder="Raison sociale" />
              </div>
            </div>
            <div className="mt-4">
              <label htmlFor="q-msg" className={labelCls}>Message (optionnel)</label>
              <textarea id="q-msg" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className={inputCls}
                placeholder="Véhicule, contraintes, délai souhaité…" />
            </div>
          </fieldset>

          {error && (
            <p className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!valid || submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-6 py-3.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50 sm:w-auto"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            Envoyer ma demande de devis
          </button>
        </div>

        <aside className="h-fit rounded-xl border border-slate-800 bg-slate-900 p-6 lg:sticky lg:top-24">
          <h2 className="font-bold text-white">Récapitulatif</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {lines.filter((l) => l.name.trim()).length === 0 ? (
              <li className="text-slate-500">Aucune pièce listée.</li>
            ) : (
              lines.filter((l) => l.name.trim()).map((l, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="text-slate-300">{l.name}</span>
                  <span className="shrink-0 text-slate-500">×{l.quantity}</span>
                </li>
              ))
            )}
          </ul>
          <p className="mt-4 border-t border-slate-800 pt-4 text-xs text-slate-500">
            Les prix ne sont pas affichés ici : nous vous adressons une offre
            personnalisée avec disponibilité et délais.
          </p>
        </aside>
      </form>
    </div>
  );
}

export default function QuotePage() {
  return (
    <Suspense>
      <QuoteForm />
    </Suspense>
  );
}
