# CHIMACO BUSINESS MANAGER — Règles du projet

Projet de gestion multi-agences pour CHIMACO HOLDING (Lomé, Togo) : pièces détachées camions/poids lourds, import-export.

## Stack

- **Backend API** : Laravel 13 (PHP 8.4+), PostgreSQL, Redis, Sanctum, queues
- **Storefront** : Next.js (App Router, TypeScript, Tailwind, shadcn/ui)
- **Admin PWA** : React + Vite + TypeScript + Tailwind + shadcn/ui, installable PWA
- **Infra** : Docker Compose (nginx, api, queue, scheduler, postgres, redis, storefront, admin-pwa)

## Structure du monorepo

```
backend/      API Laravel 13 (routes/api.php, app/Modules ou app/Http/Controllers/Api)
storefront/   Site public + e-commerce Next.js
admin-pwa/    Application de gestion interne (PWA)
docker/       Dockerfiles + configs nginx
infra/        docker-compose.yml, .env.example
docs/         Architecture, plan, specs
```

## Conventions

- Commits : Conventional Commits (`feat:`, `fix:`, `chore:`...), **sans** co-auteur ni signature.
- Backend : API REST versionnée `/api/v1`, réponses JSON enveloppées `{data, message, errors?}`, Form Requests pour validation, Policies pour autorisation, Services pour la logique métier.
- Pas de secrets dans le code : tout passe par `.env` (jamais commité). `.env.example` documenté.
- Requêtes DB : Eloquent/query builder uniquement — jamais de SQL concaténé.
- Tests : Pest ou PHPUnit, AAA, couverture cible ≥ 80% sur la logique métier.
- Frontend : TypeScript strict, composants shadcn/ui, pas de `any` non justifié.
- Montants : `decimal(15,2)` en base, jamais de float pour l'argent.
- Inventaire : toute mutation de stock passe par un `StockMovement` tracé (user, branche, motif, timestamp).
- Audit : toute opération sensible écrit dans `audit_logs` (user, branche, type, avant/après).

## Commandes

- Dev backend : `docker compose up api` puis `php artisan` via le conteneur
- Tests backend : `docker compose exec api php artisan test`
- Storefront : `cd storefront && npm run dev`
- Admin : `cd admin-pwa && npm run dev`
- Lint : `npm run lint` (frontends), `vendor/bin/pint` (backend)
