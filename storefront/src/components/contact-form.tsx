"use client";

import { useState, type FormEvent } from "react";
import { Send, CheckCircle2, AlertCircle } from "lucide-react";
import { submitContact, ApiError } from "@/lib/api";

const inputCls =
  "w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-500";
const labelCls = "mb-1 block text-sm font-medium text-slate-300";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setStatus("sending");
    setError(null);
    setFieldErrors({});

    const fd = new FormData(e.currentTarget);
    try {
      await submitContact({
        name: String(fd.get("name") ?? ""),
        email: String(fd.get("email") ?? ""),
        phone: String(fd.get("phone") ?? "") || undefined,
        subject: String(fd.get("subject") ?? ""),
        message: String(fd.get("message") ?? ""),
      });
      setStatus("success");
      e.currentTarget.reset();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        const flat: Record<string, string> = {};
        for (const [k, msgs] of Object.entries(err.errors ?? {})) flat[k] = msgs[0];
        setFieldErrors(flat);
      } else {
        setError("Une erreur est survenue. Réessayez ou contactez-nous par téléphone.");
      }
      setStatus("error");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" aria-hidden />
        <h2 className="mt-3 text-lg font-bold text-white">Message envoyé !</h2>
        <p className="mt-1 text-sm text-slate-400">
          Notre équipe vous répondra sous 24h ouvrées.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 rounded-md border border-slate-600 px-4 py-2 text-sm font-medium text-white hover:border-amber-500 hover:text-amber-400"
        >
          Envoyer un autre message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={labelCls}>Nom complet *</label>
          <input id="name" name="name" required minLength={2} className={inputCls} placeholder="Votre nom" />
          {fieldErrors.name && <p className="mt-1 text-xs text-red-400">{fieldErrors.name}</p>}
        </div>
        <div>
          <label htmlFor="email" className={labelCls}>Email *</label>
          <input id="email" name="email" type="email" required className={inputCls} placeholder="vous@exemple.com" />
          {fieldErrors.email && <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p>}
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="phone" className={labelCls}>Téléphone</label>
          <input id="phone" name="phone" type="tel" className={inputCls} placeholder="+228 90 00 00 00" />
          {fieldErrors.phone && <p className="mt-1 text-xs text-red-400">{fieldErrors.phone}</p>}
        </div>
        <div>
          <label htmlFor="subject" className={labelCls}>Sujet *</label>
          <input id="subject" name="subject" required minLength={3} className={inputCls} placeholder="Ex : devis pièces Actros" />
          {fieldErrors.subject && <p className="mt-1 text-xs text-red-400">{fieldErrors.subject}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="message" className={labelCls}>Message *</label>
        <textarea
          id="message"
          name="message"
          required
          minLength={10}
          rows={6}
          className={inputCls}
          placeholder="Décrivez votre besoin : véhicule, référence, quantité…"
        />
        {fieldErrors.message && <p className="mt-1 text-xs text-red-400">{fieldErrors.message}</p>}
      </div>

      {status === "error" && error && (
        <p className="flex items-center gap-2 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-sm text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === "sending"}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-50 sm:w-auto"
      >
        <Send className="h-4 w-4" aria-hidden />
        {status === "sending" ? "Envoi…" : "Envoyer le message"}
      </button>
    </form>
  );
}
