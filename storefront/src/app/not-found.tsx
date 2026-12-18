import Link from "next/link";
import { PackageX } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <PackageX className="h-14 w-14 text-slate-600" aria-hidden />
      <h1 className="mt-4 text-3xl font-black text-white">Page introuvable</h1>
      <p className="mt-2 text-slate-400">
        La page que vous cherchez n&apos;existe pas ou a été déplacée.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
      >
        Retour à l&apos;accueil
      </Link>
    </div>
  );
}
