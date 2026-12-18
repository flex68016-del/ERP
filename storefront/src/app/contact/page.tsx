import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock, MessageCircle } from "lucide-react";
import { ContactForm } from "@/components/contact-form";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contactez CHIMACO HOLDING : devis, pièces détachées, service après-vente. Lomé Centre, Lomé Port, Kpalimé.",
};

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "+22890000001";

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <h1 className="text-3xl font-black text-white">Contact</h1>
        <p className="mt-2 text-slate-400">
          Une question, un devis, une pièce introuvable ? Écrivez-nous.
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <a
            href={`https://wa.me/${WHATSAPP.replace(/\D/g, "")}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 transition-colors hover:bg-emerald-500/15"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <MessageCircle className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="font-bold text-white">WhatsApp</p>
              <p className="text-sm text-slate-400">Réponse rapide aux heures ouvrées</p>
            </div>
          </a>

          <div className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="font-bold text-white">Coordonnées</h2>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                <a href="tel:+22822214567" className="hover:text-amber-400">+228 22 21 45 67</a>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                <a href="mailto:contact@chimaco.tg" className="hover:text-amber-400">contact@chimaco.tg</a>
              </li>
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                <span>Lomé Centre · Lomé Port · Kpalimé</span>
              </li>
              <li className="flex gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                <span>Lun–Sam : 07:00 – 19:00 (dimanche fermé)</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-900 p-6 sm:p-8 lg:col-span-2">
          <h2 className="mb-6 text-xl font-bold text-white">Envoyez-nous un message</h2>
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
