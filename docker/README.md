# docker/ — Dockerfiles & configs

| Fichier | Rôle |
|---|---|
| `php/Dockerfile` | Image PHP 8.4-FPM (alpine) : pgsql, pdo_pgsql, redis, gd, imagick, zip, bcmath, intl, opcache + Composer |
| `php/php.ini` | Config PHP prod-safe (memory_limit 512M, uploads 32M, OPcache) |
| `php/entrypoint.sh` | `composer install` si nécessaire, `migrate --force` si `RUN_MIGRATIONS=true`, `db:seed` si `RUN_SEED=true`, puis `exec "$@"` |
| `nginx/default.conf` | Reverse proxy : `:80` → API Laravel (php-fpm `api:9000`), `:8080` → storefront (`storefront:3000`), `:8081` → admin-pwa (`admin-pwa:80`) |

Les Dockerfiles des frontends sont dans `storefront/Dockerfile` et `admin-pwa/Dockerfile` (contextes de build séparés).

Voir `infra/README.md` pour le démarrage complet (`docker compose up -d --build`).
