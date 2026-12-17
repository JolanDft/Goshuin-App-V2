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
- Tout nouveau texte affiché va dans `js/i18n.js`, dictionnaires `D` (anglais) **et** `SL` (slovène).
- **Sécurité** : le dépôt est public. Aucun secret dedans. Ne jamais me demander la clé `service_role` Supabase, le secret Google, le mot de passe Gmail, celui de la base ni la clé VAPID privée.
- Ne jamais toucher aux données du cloud de façon destructive (« Tout effacer » et « Importer » restent locaux ; garde-fou contre les suppressions de masse).

## Technique
- PWA en JavaScript vanilla (ES modules), sans framework ni build. Tester en local : `python -m http.server 8000` puis http://localhost:8000.
- `js/app.js` : toute l'interface. `js/cloud.js` : Supabase. `js/db.js` : IndexedDB. `js/seasons.js` : fonds animés (canvas) ; `js/paliers.js` : scènes Kinpaku, Toro, Kitsune. `js/fx.js` : Matsuri. `js/i18n.js` : langues. `css/style.css` : thèmes et animations.
- Un style (thème) se déclare à plusieurs endroits : `THEMES`, `THEME_BG`, `MAP_PAL`, `UNLOCK`, `STYLE_CATS` dans `app.js` ; la couleur dans le script de tête de `index.html` ; le bloc `[data-theme="…"]` et `.theme-swatch.t-…` dans `style.css` ; la scène dans `seasons.js` ; le sous-titre dans `i18n.js`.
- Styles à débloquer (`UNLOCK`) : Collection = paliers de goshuins (Sumi-e 0 … Kitsune 150), Saisons = goshuin daté de la saison, Préfectures = goshuin ou goshuincho de la préfecture, Spéciaux = Pachinko à 100 000 ¥. Mode développeur (compte @decoullanges) : tout ouvert.
- Supabase (région Europe) : projet `vukcaoziasebbkbyntdz`, clé publique dans `js/cloud.js`. Edge Function `push` pour les notifications (pas encore testée en vrai).
