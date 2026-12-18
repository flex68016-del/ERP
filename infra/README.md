# CHIMACO — Infra Docker

Infrastructure Docker Compose du monorepo CHIMACO BUSINESS MANAGER.

## Arborescence

```
infra/
  docker-compose.yml   # postgres, redis, api, queue, scheduler, nginx, storefront, admin-pwa
  .env.example         # template — copier en .env (jamais commité)
  README.md
docker/
  php/
    Dockerfile         # php:8.4-fpm-alpine + pgsql/redis/gd/zip/bcmath/intl/opcache/imagick
    php.ini            # config prod-safe
    entrypoint.sh      # composer install si besoin, migrations optionnelles, exec "$@"
  nginx/
    default.conf       # :80 API Laravel, :8080 storefront, :8081 admin-pwa
  README.md
storefront/Dockerfile  # Next.js multi-stage node:22-alpine
admin-pwa/Dockerfile   # Vite build + nginx:alpine (SPA fallback)
```

## Démarrage rapide

```bash
cd infra
cp .env.example .env
# Éditer .env : DB_PASSWORD obligatoire

docker compose up -d --build
```

## Ordre de démarrage

Géré par `depends_on` + healthchecks :

1. `postgres` + `redis` (healthchecks `pg_isready` / `redis-cli ping`)
2. `api` (PHP-FPM, attend postgres+redis healthy)
3. `queue`, `scheduler` (même image que api)
4. `storefront`, `admin-pwa` (builds Node)
5. `nginx` (reverse proxy, en dernier)

## Migrations & seed

Le code Laravel est **monté** depuis `../backend` (bind mount) — pas besoin de rebuild pour du code PHP.

```bash
# Option A : via variables d'env dans infra/.env puis restart
docker compose up -d api        # RUN_MIGRATIONS=true RUN_SEED=true dans .env

# Option B : manuel (recommandé)
docker compose exec api php artisan migrate --force
docker compose exec api php artisan db:seed --force

# Autres commandes
docker compose exec api php artisan tinker
docker compose exec api php artisan queue:work   # debug queue en foreground
```

Le conteneur `api` exécute `composer install` automatiquement au boot si `vendor/` est absent ou si `composer.json`/`composer.lock` ont changé (il écrit dans `backend/vendor/` sur l'hôte).

## Accès

| Service   | URL                     | Détail |
|-----------|-------------------------|--------|
| API       | http://localhost        | Laravel (`/api/v1`, `/up`, etc.) |
| Storefront| http://localhost:8080   | Next.js via nginx proxy |
| Admin PWA | http://localhost:8081   | SPA statique via nginx proxy |
| Postgres  | 127.0.0.1:5432          | localhost uniquement (optionnel) |
| Redis     | 127.0.0.1:6379          | localhost uniquement (optionnel) |

Accès direct aux frontends (bypass nginx) : `docker compose port storefront 3000`, `docker compose port admin-pwa 80`.

## HTTPS (production)

1. Monter les certificats : ajouter dans le service `nginx` :
   ```yaml
   - ./certs:/etc/nginx/certs:ro
   ```
2. Décommenter `"443:443"` dans les ports.
3. Ajouter un `server` block TLS dans `docker/nginx/default.conf` (ou remplacer le `listen 80` par `listen 443 ssl` + certificats).
4. Mettre `APP_URL=https://...` et `NEXT_PUBLIC_API_URL=https://.../api/v1` dans `.env`, rebuild les frontends.

## Debug

```bash
docker compose ps                    # état + healthchecks
docker compose logs -f api           # logs PHP-FPM
docker compose logs -f queue         # logs worker
docker compose logs -f scheduler     # logs cron
docker compose exec api sh           # shell dans le conteneur PHP
docker compose exec postgres psql -U chimaco -d chimaco
docker compose exec redis redis-cli
docker compose restart api           # après modif .env
docker compose build api && docker compose up -d api   # après modif Dockerfile PHP
```

## Points d'attention

- **`NEXT_PUBLIC_API_URL`** est inlinée dans le bundle Next.js **au build** : changer l'URL ⇒ `docker compose build storefront` (pas juste restart).
- **Volumes** : `pgdata`, `redisdata`, `storage` (uploads dans `backend/storage/app`). Le code `backend/` est un bind mount — les modifs PHP sont prises en compte sans rebuild.
- **Postgres/Redis** ne sont exposés que sur `127.0.0.1` — jamais sur `0.0.0.0`.
- **Secrets** : uniquement via `infra/.env` (gitignoré) — aucun secret dans le code.
- **Windows** : bind mounts `../backend` fonctionnent ; si des soucis de permissions surviennent sur `storage/`, `chmod -R 777 backend/storage` côté hôte ou ajuster les droits du volume nommé.
- `admin-pwa` nécessite `npm run build` produisant `dist/` ; `storefront` nécessite un `package-lock.json` (`npm install` une fois) pour `npm ci`.
