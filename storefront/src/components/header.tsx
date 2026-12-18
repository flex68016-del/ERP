"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, ShoppingCart, X, User, MessageCircle } from "lucide-react";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/", label: "Accueil" },
  { href: "/produits", label: "Produits" },
  { href: "/services", label: "Services" },
  { href: "/agences", label: "Agences" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { count, setIsOpen } = useCart();
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b border-slate-800 bg-slate-950/90 backdrop-blur transition-shadow",
        scrolled && "shadow-lg shadow-black/40"
      )}
    >
      {/* Bandeau safety */}
      <div className="h-1 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500" aria-hidden />

      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="CHIMACO — Accueil">
          <span className="flex h-9 w-9 items-center justify-center rounded bg-amber-500 font-black text-slate-950">
            C
          </span>
          <span className="text-lg font-bold tracking-tight text-white">
            CHIMACO
            <span className="hidden text-xs font-medium text-slate-400 sm:inline">
              {" "}
              · POIDS LOURDS
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium transition-colors",
                pathname === item.href
                  ? "bg-slate-800 text-amber-400"
                  : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/devis"
            className="hidden items-center gap-1.5 rounded-md bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 md:inline-flex"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            Devis
          </Link>

          <Link
            href="/compte"
            className="rounded-md p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Mon compte"
          >
            <User className="h-5 w-5" aria-hidden />
          </Link>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative rounded-md p-2 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label={`Panier, ${count} article${count > 1 ? "s" : ""}`}
          >
            <ShoppingCart className="h-5 w-5" aria-hidden />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-bold text-slate-950">
                {count > 99 ? "99+" : count}
              </span>
            )}
          </button>

          <button
            type="button"
            className="rounded-md p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          className="border-t border-slate-800 bg-slate-950 px-4 py-3 lg:hidden"
          aria-label="Navigation mobile"
        >
          <ul className="space-y-1">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "block rounded-md px-3 py-2.5 text-base font-medium",
                    pathname === item.href
                      ? "bg-slate-800 text-amber-400"
                      : "text-slate-200 hover:bg-slate-800/60"
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/devis"
                className="block rounded-md bg-amber-500 px-3 py-2.5 text-center text-base font-semibold text-slate-950"
              >
                Demander un devis
              </Link>
            </li>
            <li>
              <Link
                href="/panier"
                className="block rounded-md px-3 py-2.5 text-base font-medium text-slate-200 hover:bg-slate-800/60"
              >
                Panier ({count})
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
