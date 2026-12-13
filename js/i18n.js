/* Langue de l'app. L'app est écrite en français ; en anglais, chaque texte affiché
   est traduit au moment où il apparaît à l'écran (textes, placeholder, aria-label, title).
   shortcut: traduction par dictionnaire des textes affichés ; un texte nouveau non listé reste en français, l'ajouter ici. */
export const LANG = localStorage.getItem('lang') === 'en' ? 'en' : 'fr';
export const LOC = LANG === 'en' ? 'en-GB' : 'fr-FR';

const D = {
  // navigation, titres
  'Explorer': 'Explore', 'Carnets': 'Notebooks', 'Profil': 'Profile', 'Paramètres': 'Settings', 'Carte': 'Map', 'Ajouter': 'Add',
  'Afficher la liste': 'Show list', 'Afficher la carte': 'Show map', 'Filtres': 'Filters', 'Fermer': 'Close', 'Rechercher': 'Search',
  'Retour': 'Back', 'Tout': 'All', 'Écrits': 'Written', 'Imprimés': 'Printed', 'Voir tout': 'See all', 'Tout afficher': 'Show all', 'Voir': 'See',
  'Rechercher un lieu': 'Search for a place', 'Temple, ville, préfecture': 'Temple, city, prefecture', 'Temple ou sanctuaire': 'Temple or shrine',
  // tris
  'Date décroissante': 'Newest first', 'Date croissante': 'Oldest first', 'Note décroissante': 'Highest rated', 'Note croissante': 'Lowest rated',
  'Prix décroissant': 'Most expensive', 'Prix croissant': 'Cheapest', 'Nom (A → Z)': 'Name (A → Z)', 'Préfecture (nord → sud)': 'Prefecture (north → south)',
  // lieux, achats
  'Temple bouddhiste': 'Buddhist temple', 'Sanctuaire shinto': 'Shinto shrine', 'Autre lieu château…': 'Other place, castle…',
  'Temple': 'Temple', 'Sanctuaire': 'Shrine', 'Autre lieu': 'Other place', 'bouddhiste': 'Buddhist', 'shinto': 'Shinto', 'château…': 'castle…', 'Autre': 'Other',
  'Goshuin écrit': 'Written goshuin', 'Goshuin imprimé': 'Printed goshuin', 'Goshuincho (carnet)': 'Goshuincho (notebook)', 'Écrit': 'Written', 'Imprimé': 'Printed', 'Carnet': 'Notebook',
  'Nouveau lieu': 'New place', 'Modifier': 'Edit', 'Nom': 'Name', 'Nom japonais': 'Japanese name', 'Note': 'Rating', 'Lieu': 'Place', 'Ville': 'City', 'Préfecture': 'Prefecture',
  'Date': 'Date', 'Prix': 'Price', 'Type': 'Type', 'Commentaire': 'Comment', 'Année': 'Year', 'Précision': 'Accuracy', 'Non placé': 'Not on the map', 'Placé sur la carte': 'On the map',
  'Placer le lieu': 'Place it on the map', 'Supprimer ce lieu': 'Delete this place', 'Supprimer': 'Delete', 'Enregistrer': 'Save', 'Annuler': 'Cancel', 'Valider': 'Confirm',
  'Retirer': 'Remove', 'Changer': 'Change', 'Recadrer': 'Crop', 'Effacer': 'Clear', 'Réessayer': 'Try again', 'Suivant': 'Next', 'Aperçu': 'Preview', 'Photo entière': 'Whole photo',
  '↻ Pivoter': '↻ Rotate', '‹ Recadrer': '‹ Crop', 'Photo…': 'Photo…', '＋ Photo': '＋ Photo', '＋ Encore un': '＋ One more', 'Choisir…': 'Choose…', 'Date inconnue': 'Unknown date',
  'Couleur, motif du carnet…': 'Notebook colour, pattern…', 'Omamori, ema…': 'Omamori, ema…', 'Ranger dans': 'Put in', 'Ouvrir le carnet': 'Open notebook', 'Organiser': 'Arrange',
  'Déjà visités': 'Already visited', 'Au Japon': 'In Japan', 'Créer sans recherche': 'Create without searching', 'Aucun résultat.': 'No results.', 'Recherche…': 'Searching…',
  'La recherche ne répond pas, réessaie.': 'Search is not responding, try again.', 'Rien ne correspond.': 'Nothing matches.', 'Hors connexion.': 'Offline.', 'Recherche impossible hors connexion.': 'Search unavailable offline.',
  'Choisis le temple que ce TOAT remplace': 'Pick the temple this TOAT replaces', 'À la place de': 'Instead of', 'Il manque le nom': 'Name is missing',
  'Ce lieu n\'existe plus.': 'This place no longer exists.', 'Ce carnet n\'existe plus.': 'This notebook no longer exists.', 'Dos': 'Back cover',
  'Aucun carnet.': 'No notebooks.', 'Aucun carnet': 'No notebook', 'Aucun goshuin.': 'No goshuin.', 'Aucun goshuin pour l\'instant.': 'No goshuin yet.', 'Ta carte est vide.': 'Your map is empty.',
  'La carte a besoin d\'internet pour se charger la première fois.': 'The map needs internet to load the first time.', 'La carte n\'est pas disponible hors connexion.': 'The map is not available offline.',
  'Enregistré': 'Saved', 'Lieu supprimé': 'Place deleted', 'Achat supprimé': 'Purchase deleted', 'Supprimer cet achat ?': 'Delete this purchase?', 'Ordre enregistré': 'Order saved',
  'Impossible de lire une photo': 'Could not read a photo', 'Recadrage impossible pour cette photo': 'This photo cannot be cropped', 'Retiré du carnet': 'Removed from notebook',
  'Préfectures visitées': 'Prefectures visited', 'Temple of all time': 'Temple of all time', 'auteur inconnu': 'unknown author',
  // profil, stats
  'dépensés': 'spent', 'lieux': 'places', 'lieu': 'place', 'goshuins': 'goshuins', 'carnets': 'notebooks', 'goshuins écrits': 'written goshuins', 'goshuins imprimés': 'printed goshuins',
  'préf. en commun': 'prefectures in common', 'lieux en commun': 'places in common', 'Retirer des amis': 'Remove friend', 'Retirer cet ami ?': 'Remove this friend?',
  'Amis': 'Friends', 'Ajouter un ami': 'Add a friend', 'Ami ajouté': 'Friend added', 'Demande envoyée': 'Request sent', 'Lien copié': 'Link copied', 'Pseudo copié': 'Username copied',
  '· en attente': '· pending', 'à l\'instant': 'just now', 'Envoi impossible': 'Could not send', 'Ajouter à ma collection': 'Add to my collection',
  // compte
  'Connexion': 'Sign in', 'Se connecter': 'Sign in', 'Se déconnecter': 'Sign out', 'Se déconnecter ?': 'Sign out?', 'Ta collection reste sur ce téléphone.': 'Your collection stays on this phone.',
  'Continuer avec Google': 'Continue with Google', 'ou': 'or', 'Recevoir un code': 'Get a code', 'Changer d\'e-mail': 'Change e-mail', 'E-mail': 'E-mail', 'Code': 'Code',
  'Code incorrect ou expiré': 'Wrong or expired code', 'Connexion Google impossible': 'Google sign-in failed', 'Trop d\'essais, réessaie dans un moment': 'Too many attempts, try again later',
  'Modifier mon profil': 'Edit my profile', 'Modifier le profil': 'Edit profile', 'Bienvenue': 'Welcome', 'Prénom affiché': 'Display name', 'Prénom': 'First name', 'Pseudo': 'Username', 'pseudo': 'username',
  'Thème du profil': 'Profile theme', 'Ce pseudo est déjà pris': 'This username is taken', '3 à 20 caractères : lettres, chiffres, _ ou .': '3 to 20 characters: letters, numbers, _ or .',
  '3 car. min.': '3 char. min.', '✓ libre': '✓ available', '✕ pris': '✕ taken', 'Changer de compte': 'Switch account', 'Compte': 'Account',
  'Prénom non enregistré : il manque la ligne SQL dans Supabase': 'Name not saved: the SQL line is missing in Supabase', 'est toi !': 'is you!',
  'Synchronisé': 'Synced', 'Synchronisation…': 'Syncing…', 'Hors ligne': 'Offline', 'Erreur de synchronisation': 'Sync error', 'Collection sauvegardée en ligne ✓': 'Collection saved online ✓',
  // paramètres
  'Style': 'Style', 'Animations': 'Animations', 'Langue': 'Language', 'Train': 'Train', 'Molette': 'Dial', 'Sauvegarde': 'Backup', 'Données': 'Data', 'Exporter': 'Export', 'Importer': 'Import',
  'Tout effacer': 'Erase everything', 'Tout effacer ?': 'Erase everything?', 'Tous les lieux, goshuins et photos seront supprimés de ce téléphone.': 'All places, goshuins and photos will be deleted from this phone.',
  'Collection effacée': 'Collection erased', 'Jamais sauvegardé': 'Never backed up', 'Sauvegardé aujourd\'hui': 'Backed up today', 'Préparation de la sauvegarde…': 'Preparing backup…',
  'Sauvegarde exportée': 'Backup exported', 'Importer la sauvegarde': 'Import backup', 'Import en cours…': 'Importing…', 'Import terminé': 'Import complete', 'Erreur de sauvegarde': 'Backup error',
  'Remplacer toute ma collection': 'Replace my whole collection', 'Ce fichier n\'est pas une sauvegarde Goshuin': 'This file is not a Goshuin backup', 'Ce fichier n\'est pas une sauvegarde valide': 'This file is not a valid backup',
  // styles
  'Printemps': 'Spring', 'Été': 'Summer', 'Automne': 'Autumn', 'Hiver': 'Winter', 'Cerisiers en fleurs': 'Cherry blossoms', 'Plaine verdoyante': 'Green meadow', 'Érables rouges': 'Red maples',
  'Neige & tsubaki': 'Snow & camellias', 'Mer turquoise': 'Turquoise sea', 'Fuji au matin': 'Fuji at dawn', 'Encre & bambou': 'Ink & bamboo', 'Pluie de juin': 'June rain', 'Lucioles': 'Fireflies',
  'Néons sous la pluie': 'Neon in the rain', 'Lune & lapin': 'Moon & rabbit', 'Voie lactée': 'Milky Way', 'Coucher de soleil': 'Sunset', 'Bassin de carpes': 'Koi pond', 'Billes & néons': 'Balls & neon',
  'Fête & feux d\'artifice': 'Festival & fireworks', 'Descendre ici': 'Get off here',
};
const NUM = (n, one, many) => `${n} ${+n > 1 ? many : one}`;
const R = [
  [/^(\d+) pages?$/, (_, n) => NUM(n, 'page', 'pages')],
  [/^(\d+) lieux?$/, (_, n) => NUM(n, 'place', 'places')],
  [/^(\d+) achats?$/, (_, n) => NUM(n, 'purchase', 'purchases')],
  [/^(\d+) carnets?$/, (_, n) => NUM(n, 'notebook', 'notebooks')],
  [/^(\d+) étoiles?$/, (_, n) => NUM(n, 'star', 'stars')],
  [/^(\d+) sur 4$/, (_, n) => `${n} of 4`],
  [/^Voir (\d+) lieux?$/, (_, n) => `Show ${NUM(n, 'place', 'places')}`],
  [/^(\d+) sélectionnés?$/, (_, n) => `${n} selected`],
  [/^(\d+) goshuins? rangés?$/, (_, n) => `${NUM(n, 'goshuin', 'goshuins')} filed`],
  [/^(\d+) (lieux?|achats?|goshuins?|carnets?) supprimés?$/, (_, n, w) => `${n} ${tr(w)} deleted`],
  [/^Supprimer (\d+) (.+) \?$/, (_, n, w) => `Delete ${n} ${tr(w)}?`],
  [/^Supprimer (.+) \?$/, (_, w) => `Delete ${w}?`],
  [/^Avec ses (\d+) achats? et leurs photos\.$/, (_, n) => `With its ${NUM(n, 'purchase', 'purchases')} and their photos.`],
  [/^(.+) veut être ton ami$/, (_, w) => `${w} wants to be your friend`],
  [/^il y a (\d+) (min|h)$/, (_, n, u) => `${n} ${u} ago`],
  [/^il y a (\d+) j$/, (_, n) => `${n} d ago`],
  [/^Sauvegardé il y a (\d+) jours?$/, (_, n) => `Backed up ${NUM(n, 'day', 'days')} ago`],
  [/^([\d.]+) Mo$/, (_, n) => `${n} MB`],
  [/^Le fichier contient (\d+) temple\(s\), (\d+) achat\(s\) et (\d+) photo\(s\)(.*)$/, (_, a, b, c, rest) => `The file contains ${a} temple(s), ${b} purchase(s) and ${c} photo(s)${rest}`],
  [/^Import terminé\. Attention : (\d+) TOAT, le maximum est (\d+)\.$/, (_, a, b) => `Import complete. Warning: ${a} TOAT, the maximum is ${b}.`],
  [/^@(.+) n'existe pas$/, (_, u) => `@${u} doesn't exist`],
  [/^Déjà visité : (.+)$/, (_, w) => `Already visited: ${w}`],
  [/^Erreur : (.+)$/, (_, w) => `Error: ${w}`],
];
const SUBS = [['Prochain arrêt :', 'Next stop:'], ['Carnet ', 'Notebook ']];
export function tr(s) {
  if (LANG !== 'en' || !s) return s;
  const t = s.trim();
  if (!t) return s;
  let out = D[t];
  if (out == null) {
    if (t.includes('·')) out = t.replace(/[^·]+/g, seg => tr(seg));
    else for (const [re, f] of R) if (re.test(t)) { out = t.replace(re, f); break; }
  }
  if (out == null) { out = t; for (const [a, b] of SUBS) if (out.includes(a)) out = out.replace(a, b); }
  return out === t ? s : s.replace(t, out);
}

const ATTRS = ['placeholder', 'aria-label', 'title'];
function walk(root) {
  if (root.nodeType === 3) { const v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; return; }
  if (root.nodeType !== 1 || root.closest?.('script, style, svg, [data-notr]')) return;
  for (const a of ATTRS) if (root.hasAttribute(a)) { const v = root.getAttribute(a), w = tr(v); if (w !== v) root.setAttribute(a, w); }
  for (const c of root.childNodes) walk(c);
}
export function startI18n() {
  document.documentElement.lang = LANG;
  if (LANG !== 'en') return;
  walk(document.body);
  new MutationObserver(ms => {
    for (const m of ms) {
      if (m.type === 'characterData') walk(m.target);
      else if (m.type === 'attributes') walk(m.target);
      else m.addedNodes.forEach(walk);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
