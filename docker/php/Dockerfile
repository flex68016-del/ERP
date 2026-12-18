# syntax=docker/dockerfile:1
# CHIMACO — API Laravel 13 (PHP 8.4 FPM)
FROM php:8.4-fpm-alpine

# --- System deps for PHP extensions ---
RUN apk add --no-cache \
        bash \
        git \
        unzip \
        libzip-dev \
        icu-dev \
        libpng-dev \
        libjpeg-turbo-dev \
        freetype-dev \
        oniguruma-dev \
        postgresql-dev \
        imagemagick-dev \
        imagemagick \
        $PHPIZE_DEPS

# --- PHP extensions ---
RUN docker-php-ext-configure gd --with-freetype --with-jpeg \
 && docker-php-ext-install -j"$(nproc)" \
        pdo_pgsql \
        pgsql \
        gd \
        zip \
        bcmath \
        intl \
        opcache

# --- PECL extensions ---
RUN pecl install redis imagick \
 && docker-php-ext-enable redis imagick

# --- Composer ---
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# --- PHP config (prod-safe) ---
COPY php/php.ini /usr/local/etc/php/conf.d/zz-chimaco.ini
COPY php/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

WORKDIR /var/www/html

# Entrypoint handles: composer install if needed, optional migrations, then exec "$@"
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["php-fpm"]
