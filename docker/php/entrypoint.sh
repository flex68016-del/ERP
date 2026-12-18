#!/bin/sh
set -e

cd /var/www/html

# Install composer deps if vendor/ is missing or composer.json/lock changed
if [ ! -d vendor ] || [ composer.json -nt vendor/autoload.php ] || [ composer.lock -nt vendor/autoload.php ]; then
    echo "[entrypoint] composer install..."
    composer install --no-interaction --prefer-dist --no-progress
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
