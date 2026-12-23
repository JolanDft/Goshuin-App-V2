# GoshuinDex V2 — consignes pour Claude Code

Je suis Jolan (GitHub **JolanDft**). Réponds-moi toujours **en français**, court et clair.

## Après chaque modification
1. Incrémenter `VERSION` dans `sw.js` (`'gv2-NN'` → `'gv2-NN+1'`) et monter `APP_VERSION` (`js/app.js`, affiché en bas des Paramètres) : numéro simple (2.41, 2.5, 2.6…), jamais le numéro du cache. Me donner `APP_VERSION` à la fin du message.
2. Commit puis push sur `main` (GitHub Pages publie tout seul).
3. Me dire de **fermer puis rouvrir l'app deux fois** sur l'iPhone.

## Règles
- Mobile d'abord (je teste sur iPhone, app ajoutée à l'écran d'accueil ; un ami sur Android).
- Pas de textes explicatifs dans l'app, pas de doublons, rien de coupé ni de « … ».
- Pas de lettres à macron (ō, ū…) : noms de temples en romaji simple, sans « Temple / Shrine » (ex. « Kofuku-ji »). L'outil anti-macron retire aussi le û : écrire « aout ».
- Descriptions et conditions de déblocage des styles : jamais de kanjis, toujours en romaji ou en français, 19 caractères au plus (coupées sinon sur un petit écran).
- Animations et dessins : riches et soignés, mode ponytail coupé (il ne vaut que pour le code).
- Tout nouveau texte affiché va dans `js/i18n.js`, dictionnaires `D` (anglais) **et** `SL` (slovène).
- **Sécurité** : le dépôt est public. Aucun secret dedans. Ne jamais me demander la clé `service_role` Supabase, le secret Google, le mot de passe Gmail, celui de la base ni la clé VAPID privée.
- **CSP** dans `index.html` : pas de script ni d'`onclick` dans le HTML ; toute nouvelle adresse appelée par `fetch` s'ajoute à `connect-src`, sinon elle est bloquée en silence.
- **Ne jamais vider le téléphone** : se déconnecter, changer de compte ou perdre la session ne retire rien de la collection locale. Seul le bouton « Tout effacer », confirmé, efface.
- Ne jamais toucher aux données du cloud de façon destructive (« Tout effacer » et « Importer » restent locaux ; garde-fou contre les suppressions de masse).

## Technique
- PWA en JavaScript vanilla (ES modules), sans framework ni build. Tester en local : `npx -y http-server -p 8000 -c-1` puis http://localhost:8000.
- `js/app.js` : toute l'interface. `js/cloud.js` : Supabase. `js/db.js` : IndexedDB. `js/seasons.js` : moteur des fonds animés (canvas), visiteurs, scène Fujidana ; `js/scenes.js` : saisons, Sumi-e, Hotaru, Ajisai, Tanabata, Yozakura, Matsuri, Neo Tokyo, Fuji-san, Okinawa ; `js/scenes2.js` : Yuyake, Koi, Pachinko, Arashiyama, Iya, Sakurajima ; `js/paliers.js` : Kinpaku, Toro, Kitsune ; `js/regions.js` : autres régions et Kintsugi. `js/boot.js` : couleur de fond avant le premier affichage. `js/i18n.js` : langues. `css/style.css` : thèmes et animations.
- Ajouter, renommer ou retirer un style (thème) : suivre le skill `nouveau-style`, il liste tous les endroits à toucher.
- Styles à débloquer (`UNLOCK`) : Collection = paliers de goshuins (Sumi-e 0 … Kitsune 150), Saisons = goshuin daté de la saison, Régions = goshuin ou goshuincho dans une préfecture de la région, Spéciaux = Pachinko à 100 000 ¥ et Kintsugi avec les 47 préfectures. Mode développeur (compte @decoullanges) : tout ouvert.
- Supabase (région Europe) : projet `vukcaoziasebbkbyntdz`, clé publique dans `js/cloud.js`. Edge Function `push` pour les notifications (pas encore testée en vrai).
