# Une seule image pour api, worker et migrations (infra/compose.yml change la commande).

# --- Dépendances PHP, sans les outils de dev
FROM composer:2.11.3@sha256:5b2137f112f939a92788ceb5e55f54859d9dbf467a44037cf7760bdda949f365 AS vendor
WORKDIR /app
COPY composer.json composer.lock symfony.lock ./
# ext-amqp est installée dans l'image finale, pas dans celle de composer.
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction --no-progress --ignore-platform-req=ext-amqp
COPY . .
RUN composer dump-autoload --no-dev --classmap-authoritative

# --- Image finale : Apache + PHP 8.4, non-root, système de fichiers en lecture seule
FROM php:8.4.28-apache-bookworm@sha256:4920870fe522bc33b79781364545992d5a2c7f2a80ae06ff3ac657c486f2b8fb

RUN apt-get update \
 && apt-get install -y --no-install-recommends $PHPIZE_DEPS libpq5 libpq-dev librabbitmq4 librabbitmq-dev \
 && docker-php-ext-install -j"$(nproc)" pdo_pgsql opcache \
 && pecl install amqp-2.2.0 \
 && docker-php-ext-enable amqp \
 && rm -rf /tmp/pear \
 && apt-get purge -y $PHPIZE_DEPS libpq-dev librabbitmq-dev \
 && apt-get autoremove -y \
 && rm -rf /var/lib/apt/lists/*

RUN cp "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini" \
 && sed -i 's/^expose_php = .*/expose_php = Off/' "$PHP_INI_DIR/php.ini" \
 && echo 'opcache.validate_timestamps=0' > "$PHP_INI_DIR/conf.d/zz-modulasso.ini" \
 && echo 'Listen 8080' > /etc/apache2/ports.conf \
 && sed -i 's/^ServerTokens .*/ServerTokens Prod/; s/^ServerSignature .*/ServerSignature Off/' /etc/apache2/conf-available/security.conf

# Le conteneur est en lecture seule : le cache compilé reste dans l'image (APP_BUILD_DIR),
# les caches écrits à l'exécution et Apache vont dans /tmp (tmpfs du compose).
ENV APP_ENV=prod \
    APP_DEBUG=0 \
    DEFAULT_URI=http://api:8080 \
    APP_BUILD_DIR=/var/www/html/var/build \
    APP_CACHE_DIR=/tmp/symfony/cache \
    APP_LOG_DIR=/tmp/symfony/log \
    APACHE_RUN_DIR=/tmp/apache2 \
    APACHE_LOCK_DIR=/tmp/apache2 \
    APACHE_PID_FILE=/tmp/apache2/apache2.pid

WORKDIR /var/www/html
COPY docker/apache.conf /etc/apache2/sites-available/000-default.conf
COPY --from=vendor /app ./

# .env vide : Symfony l'exige, les vraies valeurs viennent de l'environnement et de /run/secrets.
# Le warmup résout la config Doctrine et Messenger : valeurs factices, sans secret, limitées à cette commande.
RUN touch .env /tmp/vide \
 && DATABASE_HOST=db DATABASE_PORT=5432 DATABASE_NAME=modulasso DATABASE_USER=modulasso_app \
    DATABASE_PASSWORD_FILE=/tmp/vide APP_SECRET_FILE=/tmp/vide \
    RABBITMQ_HOST=rabbitmq RABBITMQ_PORT=5672 RABBITMQ_VHOST=modulasso RABBITMQ_USER=modulasso \
    RABBITMQ_PASSWORD_FILE=/tmp/vide \
    php bin/console cache:warmup \
 && rm -rf /tmp/symfony /tmp/vide

USER www-data
EXPOSE 8080
