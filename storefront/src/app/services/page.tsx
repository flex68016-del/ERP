import type { Metadata } from "next";
import Link from "next/link";
import { Ship, Globe2, Wrench, FileSpreadsheet, ArrowRight, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Nos services",
  description:
    "Import-export de pièces détachées, sourcing Asie/Europe, maintenance poids lourds et contrats flotte. CHIMACO HOLDING, Lomé.",
};

const services = [
  {
    icon: Ship,
    title: "Import-Export",
    text: "CHIMACO HOLDING gère l'import direct de pièces détachées depuis l'Asie et l'Europe : négociation fournisseurs, transport maritime/aérien, dédouanement et distribution régionale.",
    points: [
      "Conteneurs complets ou groupage",
      "Dédouanement géré par nos soins",
      "Livraison vers toute l'Afrique de l'Ouest",
    ],
  },
  {
    icon: Globe2,
    title: "Sourcing pièces Asie & Europe",
    text: "Nous sourcons les références introuvables localement : recherche OEM, équivalences certifiées, pièces d'occasion contrôlées et reconditionnées.",
    points: [
      "Recherche de références OEM",
      "Pièces reconditionnées garanties",
      "Devis sous 24-48h",
    ],
  },
  {
    icon: Wrench,
    title: "Maintenance poids lourds",
    text: "Atelier partenaire pour l'entretien courant et la réparation de camions, bus et engins : diagnostic, vidange, freinage, injection, électricité.",
    points: [
      "Diagnostic électronique",
      "Intervention sur site possible",
      "Pièces d'origine ou équivalentes",
    ],
  },
  {
    icon: FileSpreadsheet,
    title: "Contrats flotte",
    text: "Pour les transporteurs et entreprises : contrat cadre avec tarifs préférentiels, compte client, suivi des consommations et reporting mensuel.",
    points: [
      "Tarifs négociés par volume",
      "Compte client et délai de paiement",
      "Reporting conso & stock",
    ],
  },
];

export default function ServicesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <header className="mb-12 max-w-3xl">
        <h1 className="text-3xl font-black text-white sm:text-4xl">Nos services</h1>
        <p className="mt-3 text-lg text-slate-400">
          De la pièce détachée à la flotte complète, CHIMACO couvre toute la
          chaîne d&apos;approvisionnement et de maintenance des véhicules lourds.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {services.map(({ icon: Icon, title, text, points }) => (
          <article
            key={title}
            className="flex flex-col rounded-xl border border-slate-800 bg-slate-900 p-6 transition-shadow hover:shadow-lg hover:shadow-black/30"
          >
            <span className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
              <Icon className="h-6 w-6" aria-hidden />
            </span>
            <h2 className="text-xl font-bold text-white">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
            <ul className="mt-4 flex-1 space-y-2">
              {points.map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden />
                  {p}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <div className="mt-12 rounded-xl border border-amber-500/30 bg-amber-500/5 p-8 text-center">
        <h2 className="text-xl font-bold text-white">Un besoin spécifique ?</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
          Pièce rare, gros volume, contrat flotte : décrivez votre besoin et
          notre équipe vous répond sous 24h ouvrées.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-4">
          <Link
            href="/devis"
            className="inline-flex items-center gap-2 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Demander un devis <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-md border border-slate-600 px-6 py-3 text-sm font-bold text-white hover:border-amber-500 hover:text-amber-400"
          >
            Nous contacter
          </Link>
        </div>
      </div>
    </div>
  );
}
