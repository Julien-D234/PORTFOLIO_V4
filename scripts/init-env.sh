#!/bin/sh
# Crée le .env de production avec des secrets aléatoires, sans jamais les afficher.
# Usage : sh scripts/init-env.sh mondomaine.fr
set -eu

domain="${1:-}"
case "$domain" in
  "" | *[!a-z0-9.-]*)
    echo "Usage : sh scripts/init-env.sh mondomaine.fr (sans https:// ni www)" >&2
    exit 1
    ;;
esac
if [ -e .env ]; then
  echo ".env existe déjà : rien n'a été modifié." >&2
  exit 1
fi

umask 077
# Hexadécimal : aucun caractère à échapper dans DATABASE_URL.
db_password="$(openssl rand -hex 32)"
auth_secret="$(openssl rand -hex 32)"

cat > .env <<EOF
COMPOSE_FILE=docker-compose.yml:docker/docker-compose.prod.yml
SITE_DOMAIN=$domain
BETTER_AUTH_URL=https://$domain
BETTER_AUTH_SECRET=$auth_secret
POSTGRES_USER=postgres
POSTGRES_PASSWORD=$db_password
POSTGRES_DB=portfolio
DATABASE_URL=postgres://postgres:$db_password@db:5432/portfolio
DB_POOL_MAX=10
NODE_ENV=production
EOF
echo ".env créé pour $domain (lisible par toi seul)."
