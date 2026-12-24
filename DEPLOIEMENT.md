# Déploiement — VPS Debian 12

Site : `https://giant-rhetoric-94.fr` (`www` redirigé). Le VPS héberge aussi un serveur de jeu, à ne pas perturber.

Règles : chaque étape est lancée par Julien, une à la fois, après accord. Ne jamais afficher ni copier le contenu de `.env`.
Les PR doivent être mergées dans `main` avant de commencer : le VPS récupère `main`.

## 0. Avant de commencer

- Sauvegarder le monde du serveur de jeu, et copier la sauvegarde hors du VPS.
- Choisir un moment sans joueur connecté : la construction utilise beaucoup de processeur et de mémoire.
- Vérifier que les ports sont libres (aucune ligne attendue) : `sudo ss -tulpn | grep -E ':(80|443)\b'`

## 1. Pare-feu

Ajoute des règles sans toucher à celles de SSH et du jeu.

```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw status
```

Docker contourne UFW pour les ports qu'il publie : seul Caddy doit en publier (80 et 443).

## 2. Docker (dépôt officiel)

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl git openssl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/debian/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/debian $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo docker run --rm hello-world
```

Les commandes gardent `sudo` : ajouter un compte au groupe `docker` revient à lui donner les droits root.

## 3. Code et secrets

```bash
sudo install -d -o "$USER" -g "$USER" /opt/portfolio
git clone https://github.com/Julien-D234/PORTFOLIO_V4.git /opt/portfolio
cd /opt/portfolio
sh scripts/init-env.sh giant-rhetoric-94.fr
```

Le script génère les secrets sans les afficher et refuse d'écraser un `.env` existant. `COMPOSE_FILE` y est défini :
toutes les commandes `docker compose` lancées dans `/opt/portfolio` utilisent donc la configuration de production.

## 4. Construction et démarrage

```bash
cd /opt/portfolio
sudo docker compose build
sudo docker compose up -d
sudo docker compose ps -a
```

Attendu : `app` et `db` « healthy », `caddy` « Up », `migrate` « Exited (0) » (il applique les migrations puis s'arrête).

## 5. Compte administrateur

```bash
sudo docker compose run --rm migrate npm run create-admin -- --email ADRESSE --name "Julien"
```

Le mot de passe (12 caractères minimum) est demandé dans le terminal.

## 6. Vérifications

```bash
curl -fsS https://giant-rhetoric-94.fr/api/health; echo
curl -sI https://www.giant-rhetoric-94.fr | grep -iE '^(HTTP|location)'
curl -sI https://giant-rhetoric-94.fr/fr/admin | grep -iE '^(HTTP|location|strict)'
sudo docker compose logs --tail=50 app caddy
sudo ss -tulpn | grep ':3000' || echo "port 3000 non exposé"
free -h
```

Attendu : `{"status":"ok"}`, redirection de `www`, `/fr/admin` renvoyé vers la connexion. Puis dans le navigateur :
connexion, projet avec image, déconnexion. Vérifier aussi que le serveur de jeu répond toujours.

## 7. Tâches planifiées

```bash
sudo tee /etc/cron.d/portfolio > /dev/null <<'EOF'
SHELL=/bin/sh
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
*/5 * * * * root curl -fsS -m 10 https://giant-rhetoric-94.fr/api/health > /dev/null 2>&1 || logger -t portfolio "sante KO"
0 4 * * 0 root docker image prune -f > /dev/null 2>&1; docker builder prune -f --filter until=168h > /dev/null 2>&1
EOF
```

Voir les alertes : `sudo journalctl -t portfolio`. Le nettoyage ne touche ni aux conteneurs ni aux volumes.

## Mise à jour

```bash
cd /opt/portfolio
git log -1 --format=%h        # à noter pour un retour arrière
git pull --ff-only
sudo docker compose build     # toutes les images, y compris celle des migrations
sudo docker compose up -d
curl -fsS https://giant-rhetoric-94.fr/api/health; echo
```

## Retour arrière

```bash
cd /opt/portfolio
git switch --detach ANCIEN_COMMIT
sudo docker compose build && sudo docker compose up -d
```

Les migrations ne sont pas annulées : si la version en cause en contenait une, préférer un correctif. Pour revenir ensuite
à la version courante : `git switch main`.

## À ne jamais lancer

- `docker compose down -v` : efface la base et les images envoyées.
- `docker system prune --volumes` : même risque.

Pas de sauvegarde pour l'instant (décision de Julien, risque noté dans `SECURITY.md`).
