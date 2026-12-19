#!/bin/sh
set -e

cd /var/www/html

# Install composer deps if vendor/ is missing or composer.json/lock changed.
# On Windows bind mounts mtimes are unreliable, so a content stamp is used
# instead of `-nt` comparisons (which would rerun composer on every boot).
DEPS_STAMP="vendor/.deps-stamp"
DEPS_HASH=$(md5sum composer.json composer.lock 2>/dev/null | md5sum | cut -d' ' -f1)
if [ ! -d vendor ] || [ ! -f "$DEPS_STAMP" ] || [ "$DEPS_HASH" != "$(cat $DEPS_STAMP 2>/dev/null)" ]; then
    echo "[entrypoint] composer install..."
    composer install --no-interaction --prefer-dist --no-progress
    mkdir -p vendor && echo "$DEPS_HASH" > "$DEPS_STAMP"
fi

# Laravel bootstrap (safe no-op if already bootstrapped)
if [ -f artisan ]; then
    php artisan storage:link --force 2>/dev/null || true

    if [ "${RUN_MIGRATIONS:-false}" = "true" ]; then
        echo "[entrypoint] running migrations..."
        php artisan migrate --force
        if [ "${RUN_SEED:-false}" = "true" ]; then
            echo "[entrypoint] running seeders..."
            php artisan db:seed --force
        fi
    fi
fi

exec "$@"
