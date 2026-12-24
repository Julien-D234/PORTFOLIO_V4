# Étape 8 : production

Branche : `vibe/deploiement` (basée sur `vibe/gel-mini-jeux`, remplace `vibe/etape-8-prod`) · plan validé par Julien.

- [x] Redémarrage automatique, rotation des logs, limites mémoire (le VPS héberge aussi un serveur de jeu)
- [x] `.env` généré sur le VPS (`scripts/init-env.sh`), port 3000 jamais exposé
- [x] `/api/health` teste la base (503 si coupée) ; une coupure de Postgres ne fait plus planter l'app
- [x] HSTS limité au site
- [x] CI : pile de production complète en HTTPS (`scripts/ci-stack.sh`)
- [x] `DEPLOIEMENT.md` réécrit : compte admin, mises à jour avec migrations, retour arrière
- [x] Better Auth 1.7.32 (faille GHSA-q747-mqgr-4gh7, fonction non utilisée ici, mais bloquante en CI)
- [ ] Merge de la PR unique `vibe/deploiement`, puis exécution sur le VPS étape par étape avec Julien

---

# Gel des mini-jeux

Branche : `vibe/gel-mini-jeux` (basée sur `vibe/fix-styles`, à merger après elle) · validé par Julien.

- [x] Interrupteur `GAMES_ENABLED = false` : pages, API v1 (OPTIONS compris) et API admin des jeux en 404
- [x] Lien « Jeux » et stats du profil masqués ; code, tables et migration `0003` conservés
- [x] Test structurel : chaque point d'entrée passe par l'interrupteur avant la base, après l'authentification côté admin
- [x] Points à régler avant la reprise notés dans `ROADMAP.md`

---

# Correctif en cours — styles et déconnexion

Branche : `vibe/fix-styles` · validé par Julien (« go styles »), PR à ouvrir.

- [x] Tailwind activé (`@tailwindcss/turbopack` dans `next.config.ts`) : aucun utilitaire n'était généré auparavant
- [x] Tailles `text-13px` → `text-[13px]`, suppression de tous les `style=` inline (bloqués par la CSP)
- [x] Bouton de déconnexion affiché (admin + profil) et réparé (415 sans corps JSON), erreur visible en cas d'échec
- [x] Page d'invitation : avertissement si une session est déjà ouverte
- [x] 404 maison traduite (celle de Next violait la CSP)
- [x] Build standalone allégé (sources et docs n'y sont plus copiées)
- [x] Navigation partagée admin + profil (`AppNav`), page active, version réduite pour un utilisateur simple
- [x] Actions utilisateur en 4 blocs : rôle à enregistrer, bannissement confirmé, zone de danger ; lien d'invitation régénéré affiché ; retour à la liste après suppression ; erreurs Better Auth traduites
- [x] Tests structurels + `npm run check:css` en CI après le build

Suite : correction de la doc de déploiement (plan à valider).

---

# Étape 7 : mini-jeux — ⏸️ reportée par Julien, code gelé (historique)

État : ✅ livrée (en attente de merge) · 🟡 · Branche : `vibe/etape-7-jeux` · Base : `main` (`4903192`, étapes 5+6 mergées via PR #14/#15)

## Objectif de l'étape 7 (plan validé par Julien)

Mini-jeux **ajoutés au fil du temps par l'admin** (table `game`, aucun jeu en dur dans le code). La page
`/{lang}/games/[slug]` (connexion requise) crée une `game_session` et remet au jeu un **ticket JWT HS256 de 10 min**
par `postMessage` (jamais dans l'URL) — le ticket ne sert **qu'à remonter les stats** (`stats`) et à se renouveler
(`refresh`) tant que la session est ouverte ; il n'ouvre aucune page. Plafonds de vraisemblance par jeu, rate-limit,
clé API du jeu (`x-api-key`, hash SHA-256, affichée une seule fois) pour `start` machine-to-machine. Section stats
du profil branchée sur `game_stat`.

## Checklist

- [x] i18n `games.*`, `admin.games.*`, `profile.stats.*` fr/en + nav admin
- [x] Schéma + migration `0003` : `game`, `game_session`, `game_stat`
- [x] `src/lib/game-schema.ts` (Zod : jeu, limites, stats)
- [x] Ports : `src/server/games/jwt.ts` (issue/verify HS256, node:crypto, secret dérivé) + `api-keys.ts` + tests (tamper, expiry)
- [x] `src/server/games/{queries,mutations}.ts` : CRUD admin, startSession, refreshSession, recordStat (plafonds + rate-limit + session ouverte) + tests PGlite
- [x] API v1 100 % POST : `start` (x-api-key), `refresh` (Bearer), `stats` (Bearer + plafonds) + test structurel api/v1 (auth avant BDD, POST only)
- [x] Admin `/admin/games`, `/new`, `/[id]` + éditeur (champs, limites, clé API régénérable affichée une fois, publish/unpublish, delete par slug)
- [x] Pages publiques `/[lang]/games` + `/[lang]/games/[slug]` (iframe sandbox + postMessage, ou module interne)
- [x] Profil : section stats par jeu réelle (`game_stat`)
- [x] `npm run check` (**68 tests**) + `build` verts + smoke one-shot **19/19 OK** (mauvaise clé → 401, start OK → 201 + ACAO, OPTIONS 204, stats sans/invalide → 401, valide → 201, plafond → 422, refresh → 200, 6e stat/min → 429, profil affiche best 80)
- [x] Commits → push → PR draft → CI verte → merge sur « go merge »

## Blocages / erreurs signalées (corrigées)

- `max(created_at)` en SQL brut renvoie une string (pas un Date) sur PGlite → conversion `new Date(...)` dans `getUserGameStats` (sinon 500 sur le profil).
- `summary`/`title` du schéma de jeu rendus optionnels (`.default({})`) : la création sans résumé échouait en 400.

## Prochaine étape (à valider avant code)

Étape 8 — Production VPS Debian 12 : provisionnement + durcissement (SSH clé seule, UFW 22/80/443 tcp+udp,
`unattended-upgrades`, pas de fail2ban), Docker repo officiel, build sur le VPS, migrations au démarrage, Caddy,
cron (prune + check `/api/health`). Liste précise des actions serveur soumise à Julien avant exécution.
