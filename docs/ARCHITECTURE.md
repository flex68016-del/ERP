# CHIMACO BUSINESS MANAGER — Architecture

## Vue d'ensemble

Trois applications, une base de données :

| App | Stack | Rôle |
|---|---|---|
| `backend/` | Laravel 13 API + PostgreSQL + Redis | Source unique de vérité : auth, métier, compta OHADA, audit |
| `admin-pwa/` | React + Vite + TS + PWA | Outil interne : POS, inventaire, QR, finance, RH |
| `storefront/` | Next.js App Router | Site vitrine + catalogue + commandes en ligne |

## Modules backend (ordre d'implémentation)

1. **Auth & branches** — Sanctum (tokens par device), users + roles/permissions (Spatie), branches multi-sites.
2. **Catalogue produits** — SKU unique, catégories, marques, compatibilité véhicule, prix achat/vente/promo, statut.
3. **Inventaire & QR** — `stock_movements` immuable, stock par branche, comptage physique, QR par produit/unité.
4. **POS** — ventes en caisse, paiements multiples (cash, TMoney, Flooz, virement, carte), caisse (ouverture/clôture/écarts), tickets.
5. **Commandes en ligne** — cycle pending→confirmed→processing→ready→out_for_delivery→delivered/cancelled, réservation de stock.
6. **Clients & fournisseurs** — CRM léger, soldes, historique.
7. **Finance & compta** — trésorerie, créances/ dettes, journal, plan comptable OHADA, écritures auto depuis ventes/achats, grand livre, balance.
8. **Audit & notifications** — `audit_logs` protégé, alertes stock bas/rupture, nouvelles commandes.
9. **Rapports** — ventes par branche/employé, top produits, valorisation stock, marges, exports PDF/Excel.

## Règles métier critiques

- **Stock** : jamais de mutation directe ; toujours via `StockMovement` (in/out/transfer/adjust) en transaction DB avec verrou pessimiste (`lockForUpdate`).
- **Ventes** : validation serveur obligatoire ; idempotence via clé de transaction pour éviter les doublons POS.
- **Compta** : écritures validées jamais supprimées — correction par écriture de contre-passation.
- **Permissions** : middleware `can:` + policies par module ET par branche (`branch_id` scopé).
- **QR codes** : génération côté API (SVG/PNG), scan → lookup produit/unité.

## Sécurité

- Sanctum tokens + refresh, throttling login, validation FormRequest partout.
- HTTPS via nginx (Let's Encrypt en prod), CORS restreint aux domaines storefront/admin.
- Secrets en `.env`, jamais en repo. Postgres/Redis non exposés publiquement.
- Uploads : validation MIME/taille, stockage `storage/app/private`.

## Décisions

- **Spatie laravel-permission** pour rôles/permissions granulaires.
- **BaconQrCode** (ou simplesoftwareio) pour QR. **maatwebsite/excel** + **barryvdh/laravel-dompdf** pour exports.
- OHADA : plan comptable paramétrable en base (`accounts`), écritures via `journal_entries`/`journal_lines`.
- PWA admin : Workbox (vite-plugin-pwa), offline read-only pour consultation.
