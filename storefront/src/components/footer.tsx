import Link from "next/link";
import { MapPin, Phone, Mail, Clock, MessageCircle } from "lucide-react";

const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "+22890000001";
const whatsappLink = `https://wa.me/${WHATSAPP.replace(/\D/g, "")}`;

export function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-slate-950">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-lg font-bold text-white">
            CHIMACO<span className="text-amber-500">.</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-slate-400">
            Import-export et distribution de pièces détachées camions, bus et engins
            de chantier. Depuis Lomé, pour toute l&apos;Afrique de l&apos;Ouest.
          </p>
          <a
            href={whatsappLink}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            WhatsApp
          </a>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
            Navigation
          </h2>
          <ul className="mt-4 space-y-2 text-sm text-slate-400">
            {[
              ["/", "Accueil"],
              ["/produits", "Catalogue produits"],
              ["/services", "Nos services"],
              ["/agences", "Nos agences"],
              ["/devis", "Demander un devis"],
              ["/contact", "Contact"],
              ["/compte", "Mon compte"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="transition-colors hover:text-amber-400">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
            Agences
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
              <span>
                <strong className="text-slate-200">Lomé Centre</strong> — Rue de la
                Paix, Lomé
              </span>
            </li>
            <li className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
              <span>
                <strong className="text-slate-200">Lomé Port</strong> — Zone
                Portuaire, Quai 4
              </span>
            </li>
            <li className="flex gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
              <span>
                <strong className="text-slate-200">Kpalimé</strong> — Route de
                Kloto, Zone Industrielle
              </span>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-300">
            Contact
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-400">
            <li className="flex gap-2">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
              <a href="tel:+22822214567" className="transition-colors hover:text-amber-400">
                +228 22 21 45 67
              </a>
            </li>
            <li className="flex gap-2">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
              <a href="mailto:contact@chimaco.tg" className="transition-colors hover:text-amber-400">
                contact@chimaco.tg
              </a>
            </li>
            <li className="flex gap-2">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
              <span>Lun–Sam : 07:00 – 19:00</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} CHIMACO HOLDING — Lomé, Togo. Tous droits
        réservés.
      </div>
    </footer>
  );
}
