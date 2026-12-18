"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { User, LogIn, UserPlus, Package, LogOut, Loader2, AlertCircle } from "lucide-react";
import { loginCustomer, registerCustomer, fetchMyOrders, setToken, getToken } from "@/lib/api";
import { formatPrice, formatDate, cn } from "@/lib/utils";
import { OrderStatusBadge } from "@/components/badges";
import type { Customer, Order } from "@/lib/types";

const inputCls =
  "w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-500";
const labelCls = "mb-1 block text-sm font-medium text-slate-300";

export default function AccountPage() {
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);

  const loadOrders = useCallback(async () => {
    try {
      setOrders(await fetchMyOrders());
    } catch {
      setOrders([]);
    }
  }, []);

  useEffect(() => {
    // En mode démo on tente quand même de charger ; sans token l'API renverra 401 → liste vide.
    if (getToken() || process.env.NEXT_PUBLIC_DEMO_DATA === "true") {
      loadOrders().finally(() => setChecked(true));
    } else {
      setChecked(true);
    }
  }, [loadOrders]);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    const payload = {
      name: String(fd.get("name") ?? ""),
      email: String(fd.get("email") ?? ""),
      phone: String(fd.get("phone") ?? "") || undefined,
      password: String(fd.get("password") ?? ""),
    };
    try {
      if (mode === "register") {
        const c = await registerCustomer({
          ...payload,
          password_confirmation: String(fd.get("password_confirmation") ?? ""),
        });
        setCustomer(c);
      } else {
        const c = await loginCustomer({ email: payload.email, password: payload.password });
        setCustomer(c);
      }
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    setToken(null);
    setCustomer(null);
    setOrders(null);
  }

  if (!checked) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-amber-500" aria-label="Chargement" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="flex items-center gap-3 text-3xl font-black text-white">
        <User className="h-8 w-8 text-amber-500" aria-hidden /> Mon compte
      </h1>

      {!customer ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-2">
          {/* Login */}
          <div className={cn("rounded-xl border bg-slate-900 p-6", mode === "login" ? "border-amber-500/50" : "border-slate-800")}>
            <div className="mb-4 flex gap-2">
              <button type="button" onClick={() => { setMode("login"); setError(null); }}
                className={cn("flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors",
                  mode === "login" ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700")}>
                <LogIn className="h-4 w-4" aria-hidden /> Connexion
              </button>
              <button type="button" onClick={() => { setMode("register"); setError(null); }}
                className={cn("flex flex-1 items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors",
                  mode === "register" ? "bg-amber-500 text-slate-950" : "bg-slate-800 text-slate-300 hover:bg-slate-700")}>
                <UserPlus className="h-4 w-4" aria-hidden /> Créer un compte
              </button>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              {mode === "register" && (
                <div>
                  <label htmlFor="name" className={labelCls}>Nom complet *</label>
                  <input id="name" name="name" required minLength={2} className={inputCls} placeholder="Votre nom" />
                </div>
              )}
              <div>
                <label htmlFor="email" className={labelCls}>Email *</label>
                <input id="email" name="email" type="email" required className={inputCls} placeholder="vous@exemple.com" />
              </div>
              <div>
                <label htmlFor="phone" className={labelCls}>Téléphone</label>
                <input id="phone" name="phone" type="tel" className={inputCls} placeholder="+228 90 00 00 00" />
              </div>
              <div>
                <label htmlFor="password" className={labelCls}>Mot de passe *</label>
                <input id="password" name="password" type="password" required minLength={8} className={inputCls} />
              </div>
              {mode === "register" && (
                <div>
                  <label htmlFor="password_confirmation" className={labelCls}>Confirmer le mot de passe *</label>
                  <input id="password_confirmation" name="password_confirmation" type="password" required minLength={8} className={inputCls} />
                </div>
              )}
              {error && (
                <p className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {error}
                </p>
              )}
              <button type="submit" disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50">
                {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                {mode === "login" ? "Se connecter" : "Créer mon compte"}
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="font-bold text-white">Avantages du compte</h2>
            <ul className="mt-3 space-y-3 text-sm text-slate-400">
              {[
                "Suivi de vos commandes en temps réel",
                "Historique d'achats et relance rapide",
                "Devis enregistrés pour vos besoins récurrents",
                "Tarifs contrat flotte sur demande",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <Package className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden /> {t}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-xs text-slate-500">
              Mode démo actif : les commandes passées sur cet appareil sont visibles ici.
            </p>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div>
              <p className="font-bold text-white">{customer.name}</p>
              <p className="text-sm text-slate-400">{customer.email}{customer.phone ? ` · ${customer.phone}` : ""}</p>
            </div>
            <button type="button" onClick={logout}
              className="inline-flex items-center gap-2 rounded-md border border-slate-600 px-4 py-2 text-sm font-medium text-slate-300 hover:border-red-500 hover:text-red-400">
              <LogOut className="h-4 w-4" aria-hidden /> Déconnexion
            </button>
          </div>

          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-white">
              <Package className="h-5 w-5 text-amber-500" aria-hidden /> Mes commandes
            </h2>
            {orders === null ? (
              <Loader2 className="h-6 w-6 animate-spin text-amber-500" aria-label="Chargement" />
            ) : orders.length === 0 ? (
              <p className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
                Aucune commande pour le moment.{" "}
                <Link href="/produits" className="font-semibold text-amber-400 hover:text-amber-300">
                  Commencer vos achats
                </Link>
              </p>
            ) : (
              <ul className="space-y-3">
                {orders.map((o) => (
                  <li key={o.id}>
                    <Link href={`/compte/commandes/${o.id}`}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-900 p-4 transition-colors hover:border-amber-500/50">
                      <div>
                        <p className="font-mono font-bold text-amber-400">{o.reference}</p>
                        <p className="text-xs text-slate-500">{formatDate(o.created_at)} · {o.items.length} article{o.items.length > 1 ? "s" : ""}</p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="font-bold text-white">{formatPrice(o.total)}</span>
                        <OrderStatusBadge status={o.status} />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
