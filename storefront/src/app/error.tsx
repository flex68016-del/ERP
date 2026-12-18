"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <AlertTriangle className="h-14 w-14 text-amber-500" aria-hidden />
      <h1 className="mt-4 text-3xl font-black text-white">Une erreur est survenue</h1>
      <p className="mt-2 text-slate-400">
        Le service est momentanément indisponible. Réessayez dans quelques instants.
      </p>
      <div className="mt-6 flex gap-4">
        <button
          type="button"
          onClick={reset}
          className="rounded-md bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400"
        >
          Réessayer
        </button>
        <Link
          href="/contact"
          className="rounded-md border border-slate-600 px-6 py-3 text-sm font-bold text-white hover:border-amber-500 hover:text-amber-400"
        >
          Contacter le support
        </Link>
      </div>
    </div>
  );
}
