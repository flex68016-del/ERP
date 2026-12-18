import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CartProvider } from "@/lib/cart";
import { CartDrawer } from "@/components/cart-drawer";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "CHIMACO — Pièces détachées camions & poids lourds à Lomé",
    template: "%s | CHIMACO",
  },
  description:
    "CHIMACO HOLDING : import-export et distribution de pièces détachées camions, bus et engins de chantier. 3 agences à Lomé et Kpalimé. Catalogue en ligne, devis rapide, retrait ou livraison.",
  keywords: [
    "pièces détachées",
    "camion",
    "poids lourds",
    "Lomé",
    "Togo",
    "CHIMACO",
    "filtres",
    "freinage",
  ],
  openGraph: {
    type: "website",
    locale: "fr_TG",
    siteName: "CHIMACO",
    title: "CHIMACO — Pièces détachées camions & poids lourds",
    description:
      "Import-export et distribution de pièces détachées poids lourds. Catalogue en ligne, 3 agences au Togo.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="flex min-h-screen flex-col bg-slate-950 text-slate-100 antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "CHIMACO HOLDING",
              url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
              logo: "/images/product-default.svg",
              address: {
                "@type": "PostalAddress",
                streetAddress: "Rue de la Paix",
                addressLocality: "Lomé",
                addressCountry: "TG",
              },
              telephone: "+22822214567",
              email: "contact@chimaco.tg",
            }),
          }}
        />
        <CartProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </body>
    </html>
  );
}
