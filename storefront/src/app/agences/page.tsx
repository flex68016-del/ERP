import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock, MessageCircle, Navigation } from "lucide-react";
import { fetchBranches } from "@/lib/api";

export const metadata: Metadata = {
  title: "Nos agences",
  description:
    "CHIMACO : 3 agences au Togo — Lomé Centre, Lomé Port et Kpalimé. Horaires, contacts et localisation.",
};

export default async function AgenciesPage() {
  const branches = await fetchBranches().catch(() => []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <h1 className="text-3xl font-black text-white">Nos agences</h1>
        <p className="mt-2 max-w-2xl text-slate-400">
          Trois points de vente au Togo : deux à Lomé (centre et zone portuaire)
          et un à Kpalimé pour la région des Plateaux.
        </p>
      </header>

      {branches.length === 0 && (
        <p className="rounded-xl border border-slate-800 bg-slate-900 p-8 text-center text-slate-400">
          Les informations des agences seront bientôt disponibles.
        </p>
      )}

      <div className="space-y-8">
        {branches.map((b, i) => (
          <article
            key={b.id}
            className="grid overflow-hidden rounded-xl border border-slate-800 bg-slate-900 lg:grid-cols-2"
          >
            {/* Carte OSM */}
            <div className="relative min-h-64 bg-slate-800">
              {b.latitude && b.longitude ? (
                <iframe
                  title={`Carte — ${b.name}`}
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${b.longitude - 0.01},${b.latitude - 0.008},${b.longitude + 0.01},${b.latitude + 0.008}&layer=mapnik&marker=${b.latitude},${b.longitude}`}
                  className="absolute inset-0 h-full w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-slate-500">
                  <MapPin className="h-8 w-8" aria-hidden />
                </div>
              )}
              {b.latitude && b.longitude && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${b.latitude}&mlon=${b.longitude}#map=16/${b.latitude}/${b.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-md bg-slate-950/80 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur hover:text-amber-400"
                >
                  <Navigation className="h-3.5 w-3.5" aria-hidden /> Ouvrir dans OSM
                </a>
              )}
            </div>

            {/* Infos */}
            <div className="flex flex-col justify-center gap-4 p-6 sm:p-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-amber-500">
                  Agence {String(i + 1).padStart(2, "0")}
                </p>
                <h2 className="mt-1 text-2xl font-bold text-white">{b.name}</h2>
                <p className="mt-1 flex items-start gap-2 text-sm text-slate-400">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                  {b.address}, {b.city}
                </p>
              </div>

              <ul className="space-y-2 text-sm text-slate-300">
                {b.phone && (
                  <li className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-amber-500" aria-hidden />
                    <a href={`tel:${b.phone.replace(/\s/g, "")}`} className="hover:text-amber-400">
                      {b.phone}
                    </a>
                  </li>
                )}
                {b.email && (
                  <li className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-amber-500" aria-hidden />
                    <a href={`mailto:${b.email}`} className="hover:text-amber-400">
                      {b.email}
                    </a>
                  </li>
                )}
                {b.whatsapp && (
                  <li className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-emerald-500" aria-hidden />
                    <a
                      href={`https://wa.me/${b.whatsapp.replace(/\D/g, "")}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-emerald-400"
                    >
                      WhatsApp {b.whatsapp}
                    </a>
                  </li>
                )}
              </ul>

              {b.opening_hours && (
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-4">
                  <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    <Clock className="h-4 w-4 text-amber-500" aria-hidden /> Horaires
                  </p>
                  <ul className="space-y-1 text-sm text-slate-300">
                    {Object.entries(b.opening_hours).map(([day, hours]) => (
                      <li key={day} className="flex justify-between gap-4 capitalize">
                        <span className="text-slate-400">{day.replace(/_/g, " ")}</span>
                        <span>{hours}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
