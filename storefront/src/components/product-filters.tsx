"use client";

import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { useCallback } from "react";
import type { Branch, Category, Product } from "@/lib/types";

interface Props {
  categories: Category[];
  brands: { slug: string; name: string }[];
  branches: Branch[];
  compatibilities: string[];
  total: number;
}

function Select({
  label,
  name,
  value,
  onChange,
  children,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (v: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </span>
      <select
        name={name}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-amber-500"
      >
        {children}
      </select>
    </label>
  );
}

export function ProductFilters({ categories, brands, branches, compatibilities, total }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const setParam = useCallback(
    (key: string, value: string) => {
      const sp = new URLSearchParams(params.toString());
      if (value) sp.set(key, value);
      else sp.delete(key);
      sp.delete("page");
      router.push(`${pathname}?${sp.toString()}`);
    },
    [params, pathname, router]
  );

  const val = (k: string) => params.get(k) ?? "";

  return (
    <form
      className="rounded-xl border border-slate-800 bg-slate-900 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const sp = new URLSearchParams();
        fd.forEach((v, k) => {
          if (typeof v === "string" && v) sp.set(k, v);
        });
        router.push(`${pathname}?${sp.toString()}`);
      }}
    >
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {total} produit{total > 1 ? "s" : ""}
      </p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block sm:col-span-2 lg:col-span-1">
          <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-400">
            Recherche
          </span>
          <input
            type="search"
            name="q"
            defaultValue={val("q")}
            placeholder="Référence, nom, marque…"
            className="w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-500"
          />
        </label>

        <Select label="Catégorie" name="category" value={val("category")} onChange={(v) => setParam("category", v)}>
          <option value="">Toutes</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>{c.name}</option>
          ))}
        </Select>

        <Select label="Marque" name="brand" value={val("brand")} onChange={(v) => setParam("brand", v)}>
          <option value="">Toutes</option>
          {brands.map((b) => (
            <option key={b.slug} value={b.slug}>{b.name}</option>
          ))}
        </Select>

        <Select label="Compatibilité" name="vehicle" value={val("vehicle")} onChange={(v) => setParam("vehicle", v)}>
          <option value="">Tous véhicules</option>
          {compatibilities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </Select>

        <Select label="Agence" name="branch" value={val("branch")} onChange={(v) => setParam("branch", v)}>
          <option value="">Toutes agences</option>
          {branches.map((b) => (
            <option key={b.id} value={b.slug}>{b.name}</option>
          ))}
        </Select>

        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-300">
          <input
            type="checkbox"
            name="in_stock"
            value="1"
            defaultChecked={val("in_stock") === "1"}
            className="h-4 w-4 rounded border-slate-600 bg-slate-800 accent-amber-500"
          />
          En stock uniquement
        </label>

        <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
          <button
            type="submit"
            className="flex-1 rounded-md bg-amber-500 px-4 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Appliquer les filtres
          </button>
          <a
            href={pathname}
            className="rounded-md border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            Réinitialiser
          </a>
        </div>
      </div>
    </form>
  );
}
