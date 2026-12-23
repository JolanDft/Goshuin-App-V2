/* Langue de l'app. L'app est écrite en français ; en anglais ou en slovène, chaque texte affiché
   est traduit au moment où il apparaît à l'écran (textes, placeholder, aria-label, title).
   shortcut: traduction par dictionnaire des textes affichés ; un texte nouveau non listé reste en français, l'ajouter ici. */
export let LANG = ['en', 'sl'].includes(localStorage.getItem('lang')) ? localStorage.getItem('lang') : 'fr';
const locOf = l => ({ en: 'en-GB', sl: 'sl-SI' }[l] || 'fr-FR');
export let LOC = locOf(LANG);

const D = {
  'Profil privé': 'Private profile', 'Anonyme': 'Anonymous',
  'Triple page': 'Triple page',
  'Notifications': 'Notifications', 'Demandes d\'ami': 'Friend requests', 'Activer': 'Turn on', 'Plus tard': 'Later',
  'veut être ton ami': 'wants to be your friend', 'a accepté ta demande d\'ami': 'accepted your friend request', 'Activer les notifications': 'Turn on notifications', 'Notifications activées': 'Notifications on', 'Notifications refusées': 'Notifications blocked', 'Notifications indisponibles pour l\'instant': 'Notifications unavailable for now', 'Ajoute d\'abord l\'app à l\'écran d\'accueil': 'First add the app to your Home Screen',
  'Social': 'Social', 'Préfectures': 'Prefectures', 'Goshuins': 'Goshuins',
  'Appareil photo': 'Camera', 'Galerie': 'Gallery',
  'Temples': 'Temples', 'Sanctuaires': 'Shrines', 'Tous': 'All', 'Toutes': 'All', 'Synchroniser': 'Sync', 'Utiliser': 'Use', 'Ranger': 'File', 'Erreur': 'Error',
  'Accepter': 'Accept', 'Refuser': 'Decline', 'Ajouter un achat': 'Add a purchase', 'C\'est toi !': 'That\'s you!', 'Déplacer': 'Move', 'Précédente': 'Previous', 'Suivante': 'Next',
  'Retirer du carnet': 'Remove from notebook', 'Zoom': 'Zoom', 'Pivoter': 'Rotate', 'Édition limitée, saisonnier…': 'Limited edition, seasonal…',
  // navigation, titres
  'Explorer': 'Explore', 'Carnets': 'Notebooks', 'Profil': 'Profile', 'Paramètres': 'Settings', 'Carte': 'Map', 'Ajouter': 'Add',
  'Afficher la liste': 'Show list', 'Afficher la carte': 'Show map', 'Filtres': 'Filters', 'Fermer': 'Close', 'Rechercher': 'Search', 'Trier': 'Sort',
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
  'Couleur, motif du carnet…': 'Notebook colour, pattern…', 'Omamori, ema…': 'Omamori, ema…', 'Ranger dans': 'Put in', 'Ouvrir le carnet': 'Open notebook', 'Réorganiser': 'Reorder',
  'Déjà visités': 'Already visited', 'Au Japon': 'In Japan', 'Autour de moi': 'Near me', 'Position indisponible.': 'Location unavailable.', 'Créer sans recherche': 'Create without searching', 'Aucun résultat.': 'No results.', 'Recherche…': 'Searching…',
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
  'Amis': 'Friends', 'En attente': 'Pending', 'Annuler la demande': 'Cancel request', 'Ajouter en ami': 'Add as a friend', 'Ajouter un ami': 'Add a friend', 'Ami ajouté': 'Friend added', 'Demande envoyée': 'Request sent', 'Lien copié': 'Link copied', 'Pseudo copié': 'Username copied',
  '· en attente': '· pending', 'à l\'instant': 'just now', 'Envoi impossible': 'Could not send', 'Ajouter à ma collection': 'Add to my collection',
  // compte
  'Supprimer mon compte': 'Delete my account', 'Supprimer mon compte ?': 'Delete my account?', 'Ton profil, tes amis et ta sauvegarde en ligne seront supprimés. Ta collection reste sur ce téléphone.': 'Your profile, friends and online backup will be deleted. Your collection stays on this phone.', 'Supprimer pour toujours': 'Delete forever', 'Supprimer pour toujours ?': 'Delete forever?', 'Impossible de revenir en arrière.': 'This cannot be undone.', 'Suppression en cours': 'Deleting', 'Compte supprimé': 'Account deleted', 'Suppression indisponible pour le moment': 'Deletion unavailable right now', 'Photos non supprimées, réessaie': 'Photos not deleted, try again', 'Pas de connexion': 'No connection',
  'Connexion': 'Sign in', 'Se connecter': 'Sign in', 'Se déconnecter': 'Sign out', 'Se déconnecter ?': 'Sign out?', 'Ta collection reste en ligne et quitte ce téléphone.': 'Your collection stays online and leaves this phone.', 'Ce qui était sur ce téléphone avant ce compte y reste.': 'What was on this phone before this account stays here.', 'Des ajouts ne sont pas encore sauvegardés en ligne : ils seront perdus.': 'Some additions are not saved online yet: they will be lost.', 'Sauvegarde en ligne impossible à vérifier : ce qui n\'y est pas sera perdu.': 'Online backup could not be checked: anything missing from it will be lost.',
  'Continuer avec Google': 'Continue with Google', 'ou': 'or', 'Recevoir un code': 'Get a code', 'Changer d\'e-mail': 'Change e-mail', 'E-mail': 'E-mail', 'Code': 'Code',
  'Code incorrect ou expiré': 'Wrong or expired code', 'Connexion Google impossible': 'Google sign-in failed', 'Trop d\'essais, réessaie dans un moment': 'Too many attempts, try again later',
  'Modifier mon profil': 'Edit my profile', 'Modifier le profil': 'Edit profile', 'Bienvenue': 'Welcome', 'Prénom affiché': 'Display name', 'Prénom': 'First name', 'Pseudo': 'Username', 'pseudo': 'username',
  'Thème du profil': 'Profile theme', 'Ce pseudo est déjà pris': 'This username is taken', '3 à 20 caractères : lettres, chiffres, _ ou .': '3 to 20 characters: letters, numbers, _ or .',
  '3 car. min.': '3 char. min.', '✓ libre': '✓ available', '✕ pris': '✕ taken', 'Changer de compte': 'Switch account', 'Compte': 'Account',
  'Prénom non enregistré : il manque la ligne SQL dans Supabase': 'Name not saved: the SQL line is missing in Supabase', 'est toi !': 'is you!',
  'Synchronisé': 'Synced', 'Synchronisation…': 'Syncing…', 'Hors ligne': 'Offline', 'Erreur de synchronisation': 'Sync error', 'Collection sauvegardée en ligne ✓': 'Collection saved online ✓',
  // paramètres
  'Saisons': 'Seasons', 'Régions': 'Regions', 'Japon réparé à l\'or': 'Mended in gold', 'Collines de neige': 'Snowy hills', 'Géants de givre': 'Frost giants', 'Forêt de bambous': 'Bamboo forest', 'Dunes au couchant': 'Dunes at sunset', 'Pont de lianes': 'Vine bridge', 'Volcan en éruption': 'Erupting volcano', 'Spéciaux': 'Specials', 'Collection': 'Collection', 'Paysages': 'Landscapes', 'Nuits': 'Nights', 'Fêtes': 'Festivals', 'actif': 'active',
  'Nouveau style': 'New style', 'Mode développeur': 'Developer mode', 'mars – mai': 'Mar – May', 'juin – aout': 'Jun – Aug', 'sept. – nov.': 'Sep – Nov', 'déc. – févr.': 'Dec – Feb',
  'Style': 'Style', 'Animations': 'Animations', 'Carnets en sens japonais': 'Japanese reading order', 'Langue': 'Language', 'Train': 'Train', 'Molette': 'Dial', 'Sauvegarde': 'Backup', 'Données': 'Data', 'Exporter': 'Export', 'Importer': 'Import',
  'Tout effacer': 'Erase everything', 'Tout effacer ?': 'Erase everything?', 'Tous les lieux, goshuins et photos seront supprimés de ce téléphone.': 'All places, goshuins and photos will be deleted from this phone.',
  'Collection effacée': 'Collection erased', 'Jamais sauvegardé': 'Never backed up', 'Sauvegardé aujourd\'hui': 'Backed up today', 'Préparation de la sauvegarde…': 'Preparing backup…',
  'Sauvegarde exportée': 'Backup exported', 'Importer la sauvegarde': 'Import backup', 'Import en cours…': 'Importing…', 'Import terminé': 'Import complete', 'Erreur de sauvegarde': 'Backup error',
  'Remplacer toute ma collection': 'Replace my whole collection', 'Ce fichier n\'est pas une sauvegarde Goshuin': 'This file is not a Goshuin backup', 'Ce fichier n\'est pas une sauvegarde valide': 'This file is not a valid backup',
  // styles
  'Printemps': 'Spring', 'Été': 'Summer', 'Automne': 'Autumn', 'Hiver': 'Winter', 'Pétales au vent': 'Petals in the wind', 'Rizières au soleil': 'Sunlit rice fields', 'Pagode et érables': 'Pagoda & maples',
  'Silence de neige': 'Snowy silence', 'Lagon de corail': 'Coral lagoon', 'Reflet du matin': 'Morning reflection', 'Encre et brume': 'Ink and mist', 'Paravent aux grues': 'Golden cranes', 'Nuit des lucioles': 'Firefly night',
  'Néons sous la pluie': 'Neon in the rain', 'Pluie de juin': 'June rain', 'Cerisiers de nuit': 'Blossoms by night', 'Lanternes sur l\'eau': 'Lanterns on water', 'Tunnel de glycines': 'Wisteria tunnel', 'Renard à 9 queues': 'Nine-tailed fox', 'Vœux aux étoiles': 'Star wishes', 'Dernier train': 'Last train', 'Bassin aux carpes': 'Koi pond', 'Billes et néons': 'Balls and neon',
  'Feux d\'artifice': 'Fireworks', 'Descendre ici': 'Get off here',
};
const NUM = (n, one, many) => `${n} ${+n === 1 ? one : many}`;
const R = [
  [/^(\d+) pages?$/, (_, n) => NUM(n, 'page', 'pages')],
  [/^(\d+) lieux?$/, (_, n) => NUM(n, 'place', 'places')],
  [/^(\d+) achats?$/, (_, n) => NUM(n, 'purchase', 'purchases')],
  [/^(\d+) photos?$/, (_, n) => NUM(n, 'photo', 'photos')],
  [/^(\d+) carnets?$/, (_, n) => NUM(n, 'notebook', 'notebooks')],
  [/^(\d+) étoiles?$/, (_, n) => NUM(n, 'star', 'stars')],
  [/^(\d+) sur 4$/, (_, n) => `${n} of 4`],
  [/^(\d+) \/ 47 préfectures$/, (_, n) => `${n} / 47 prefectures`],
  [/^Voir (\d+) lieux?$/, (_, n) => `Show ${NUM(n, 'place', 'places')}`],
  [/^(\d+) sélectionnés?$/, (_, n) => `${n} selected`],
  [/^(\d+) goshuins? rangés?$/, (_, n) => `${NUM(n, 'goshuin', 'goshuins')} filed`],
  [/^(\d+) \/ (\d+) goshuins$/, (_, a, b) => `${a} / ${b} goshuins`],
  [/^(\d+) (lieux?|achats?|goshuins?|carnets?) supprimés?$/, (_, n, w) => `${n} ${tr(w)} deleted`],
  [/^Supprimer (\d+) (.+) \?$/, (_, n, w) => `Delete ${n} ${tr(w)}?`],
  [/^Supprimer (.+) \?$/, (_, w) => `Delete ${w}?`],
  [/^Avec ses (\d+) achats? et leurs photos\.$/, (_, n) => `With its ${NUM(n, 'purchase', 'purchases')} and their photos.`],
  [/^(.+) veut être ton ami$/, (_, w) => `${w} wants to be your friend`],
  [/^(.+) a accepté ta demande$/, (_, w) => `${w} accepted your request`],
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
// Lieux écrits en français par OpenStreetMap : « Arrondissement de Taito », « Préfecture d'Osaka »…
const ARR = /Arrondissement (?:de |d['’])/g, DIS = /District (?:de |d['’])([^,·]+)/g, PRE = /Préfecture (?:de |d['’])([^,·]+)/g;
const SUBS = [['Prochain arrêt :', 'Next stop:'], ['Carnet ', 'Notebook '], [ARR, ''], [DIS, '$1 District'], [PRE, '$1 Prefecture'], [/, Japon$/, ', Japan'], [', exporté le ', ', exported on ']];

/* ---- slovène ---- */
// pluriel slovène : 1, 2 (duel), 3-4, 5 et plus
const SLN = (n, f) => { const m = n % 100; return `${n} ${m === 1 ? f[0] : m === 2 ? f[1] : m === 3 || m === 4 ? f[2] : f[3]}`; };
const SL = {
  'Profil privé': 'Zasebni profil', 'Anonyme': 'Anonimno',
  'Triple page': 'Trojna stran',
  'Notifications': 'Obvestila', 'Demandes d\'ami': 'Prošnje za prijateljstvo', 'Activer': 'Vklopi', 'Plus tard': 'Pozneje',
  'veut être ton ami': 'želi biti tvoj prijatelj', 'a accepté ta demande d\'ami': 'je sprejel(a) tvojo prošnjo', 'Activer les notifications': 'Vklopi obvestila', 'Notifications activées': 'Obvestila vklopljena', 'Notifications refusées': 'Obvestila zavrnjena', 'Notifications indisponibles pour l\'instant': 'Obvestila trenutno niso na voljo', 'Ajoute d\'abord l\'app à l\'écran d\'accueil': 'Najprej dodaj aplikacijo na začetni zaslon',
  'Social': 'Skupnost', 'Préfectures': 'Prefekture', 'Goshuins': 'Goshuini',
  'Appareil photo': 'Kamera', 'Galerie': 'Galerija',
  'Temples': 'Templji', 'Sanctuaires': 'Svetišča', 'Tous': 'Vsi', 'Toutes': 'Vse', 'Synchroniser': 'Sinhroniziraj', 'Utiliser': 'Uporabi', 'Ranger': 'Shrani', 'Erreur': 'Napaka',
  'Accepter': 'Sprejmi', 'Refuser': 'Zavrni', 'Ajouter un achat': 'Dodaj nakup', 'C\'est toi !': 'To si ti!', 'Déplacer': 'Premakni', 'Précédente': 'Prejšnja', 'Suivante': 'Naslednja',
  'Retirer du carnet': 'Odstrani iz zvezka', 'Zoom': 'Povečava', 'Pivoter': 'Zavrti', 'Édition limitée, saisonnier…': 'Omejena izdaja, sezonsko…',
  'Explorer': 'Razišči', 'Carnets': 'Zvezki', 'Profil': 'Profil', 'Paramètres': 'Nastavitve', 'Carte': 'Zemljevid', 'Ajouter': 'Dodaj',
  'Afficher la liste': 'Prikaži seznam', 'Afficher la carte': 'Prikaži zemljevid', 'Filtres': 'Filtri', 'Fermer': 'Zapri', 'Rechercher': 'Išči', 'Trier': 'Razvrsti',
  'Retour': 'Nazaj', 'Tout': 'Vse', 'Écrits': 'Pisani', 'Imprimés': 'Tiskani', 'Voir tout': 'Prikaži vse', 'Tout afficher': 'Prikaži vse', 'Voir': 'Poglej',
  'Rechercher un lieu': 'Poišči kraj', 'Temple, ville, préfecture': 'Tempelj, mesto, prefektura', 'Temple ou sanctuaire': 'Tempelj ali svetišče',
  'Date décroissante': 'Najnovejše najprej', 'Date croissante': 'Najstarejše najprej', 'Note décroissante': 'Najvišja ocena', 'Note croissante': 'Najnižja ocena',
  'Prix décroissant': 'Najdražje', 'Prix croissant': 'Najcenejše', 'Nom (A → Z)': 'Ime (A → Ž)', 'Préfecture (nord → sud)': 'Prefektura (sever → jug)',
  'Temple bouddhiste': 'Budistični tempelj', 'Sanctuaire shinto': 'Šintoistično svetišče', 'Autre lieu château…': 'Drug kraj, grad…',
  'Temple': 'Tempelj', 'Sanctuaire': 'Svetišče', 'Autre lieu': 'Drug kraj', 'bouddhiste': 'budistični', 'shinto': 'šintoistično', 'château…': 'grad…', 'Autre': 'Drugo',
  'Goshuin écrit': 'Pisani goshuin', 'Goshuin imprimé': 'Tiskani goshuin', 'Goshuincho (carnet)': 'Goshuincho (zvezek)', 'Écrit': 'Pisani', 'Imprimé': 'Tiskani', 'Carnet': 'Zvezek',
  'Nouveau lieu': 'Nov kraj', 'Modifier': 'Uredi', 'Nom': 'Ime', 'Nom japonais': 'Japonsko ime', 'Note': 'Ocena', 'Lieu': 'Kraj', 'Ville': 'Mesto', 'Préfecture': 'Prefektura',
  'Date': 'Datum', 'Prix': 'Cena', 'Type': 'Vrsta', 'Commentaire': 'Komentar', 'Année': 'Leto', 'Précision': 'Natančnost', 'Non placé': 'Ni na zemljevidu', 'Placé sur la carte': 'Na zemljevidu',
  'Placer le lieu': 'Postavi na zemljevid', 'Supprimer ce lieu': 'Izbriši ta kraj', 'Supprimer': 'Izbriši', 'Enregistrer': 'Shrani', 'Annuler': 'Prekliči', 'Valider': 'Potrdi',
  'Retirer': 'Odstrani', 'Changer': 'Spremeni', 'Recadrer': 'Obreži', 'Effacer': 'Počisti', 'Réessayer': 'Poskusi znova', 'Suivant': 'Naprej', 'Aperçu': 'Predogled', 'Photo entière': 'Cela fotografija',
  '↻ Pivoter': '↻ Zavrti', '‹ Recadrer': '‹ Obreži', 'Photo…': 'Fotografija…', '＋ Photo': '＋ Fotografija', '＋ Encore un': '＋ Še enega', 'Choisir…': 'Izberi…', 'Date inconnue': 'Neznan datum',
  'Couleur, motif du carnet…': 'Barva, vzorec zvezka…', 'Omamori, ema…': 'Omamori, ema…', 'Ranger dans': 'Shrani v', 'Ouvrir le carnet': 'Odpri zvezek', 'Réorganiser': 'Preuredi',
  'Déjà visités': 'Že obiskani', 'Au Japon': 'Na Japonskem', 'Autour de moi': 'V bližini', 'Position indisponible.': 'Lokacija ni na voljo.', 'Créer sans recherche': 'Ustvari brez iskanja', 'Aucun résultat.': 'Ni rezultatov.', 'Recherche…': 'Iščem…',
  'La recherche ne répond pas, réessaie.': 'Iskanje se ne odziva, poskusi znova.', 'Rien ne correspond.': 'Nič ne ustreza.', 'Hors connexion.': 'Brez povezave.', 'Recherche impossible hors connexion.': 'Brez povezave iskanje ni mogoče.',
  'Choisis le temple que ce TOAT remplace': 'Izberi tempelj, ki ga ta TOAT nadomesti', 'À la place de': 'Namesto', 'Il manque le nom': 'Manjka ime',
  'Ce lieu n\'existe plus.': 'Ta kraj ne obstaja več.', 'Ce carnet n\'existe plus.': 'Ta zvezek ne obstaja več.', 'Dos': 'Zadnja platnica',
  'Aucun carnet.': 'Ni zvezkov.', 'Aucun carnet': 'Brez zvezka', 'Aucun goshuin.': 'Ni goshuinov.', 'Aucun goshuin pour l\'instant.': 'Še ni goshuinov.', 'Ta carte est vide.': 'Tvoj zemljevid je prazen.',
  'La carte a besoin d\'internet pour se charger la première fois.': 'Zemljevid za prvo nalaganje potrebuje internet.', 'La carte n\'est pas disponible hors connexion.': 'Zemljevid brez povezave ni na voljo.',
  'Enregistré': 'Shranjeno', 'Lieu supprimé': 'Kraj izbrisan', 'Achat supprimé': 'Nakup izbrisan', 'Supprimer cet achat ?': 'Izbrišem ta nakup?', 'Ordre enregistré': 'Vrstni red shranjen',
  'Impossible de lire une photo': 'Fotografije ni mogoče prebrati', 'Recadrage impossible pour cette photo': 'Te fotografije ni mogoče obrezati', 'Retiré du carnet': 'Odstranjeno iz zvezka',
  'Préfectures visitées': 'Obiskane prefekture', 'Temple of all time': 'Temple of all time', 'auteur inconnu': 'neznan avtor',
  'dépensés': 'porabljeno', 'lieux': 'krajev', 'lieu': 'kraj', 'goshuins': 'goshuinov', 'carnets': 'zvezkov', 'goshuins écrits': 'pisanih goshuinov', 'goshuins imprimés': 'tiskanih goshuinov',
  'préf. en commun': 'skupnih prefektur', 'lieux en commun': 'skupnih krajev', 'Retirer des amis': 'Odstrani iz prijateljev', 'Retirer cet ami ?': 'Odstranim tega prijatelja?',
  'Amis': 'Prijatelji', 'En attente': 'Na čakanju', 'Annuler la demande': 'Prekliči prošnjo', 'Ajouter en ami': 'Dodaj med prijatelje', 'Ajouter un ami': 'Dodaj prijatelja', 'Ami ajouté': 'Prijatelj dodan', 'Demande envoyée': 'Prošnja poslana', 'Lien copié': 'Povezava kopirana', 'Pseudo copié': 'Uporabniško ime kopirano',
  '· en attente': '· na čakanju', 'à l\'instant': 'pravkar', 'Envoi impossible': 'Pošiljanje ni uspelo', 'Ajouter à ma collection': 'Dodaj v mojo zbirko',
  'Supprimer mon compte': 'Izbriši moj račun', 'Supprimer mon compte ?': 'Izbrišem moj račun?', 'Ton profil, tes amis et ta sauvegarde en ligne seront supprimés. Ta collection reste sur ce téléphone.': 'Tvoj profil, prijatelji in spletna varnostna kopija bodo izbrisani. Tvoja zbirka ostane na tem telefonu.', 'Supprimer pour toujours': 'Izbriši za vedno', 'Supprimer pour toujours ?': 'Izbrišem za vedno?', 'Impossible de revenir en arrière.': 'Tega ni mogoče razveljaviti.', 'Suppression en cours': 'Brisanje poteka', 'Compte supprimé': 'Račun izbrisan', 'Suppression indisponible pour le moment': 'Brisanje trenutno ni na voljo', 'Photos non supprimées, réessaie': 'Fotografije niso izbrisane, poskusi znova', 'Pas de connexion': 'Ni povezave',
  'Connexion': 'Prijava', 'Se connecter': 'Prijava', 'Se déconnecter': 'Odjava', 'Se déconnecter ?': 'Se odjavim?', 'Ta collection reste en ligne et quitte ce téléphone.': 'Tvoja zbirka ostane na spletu in zapusti ta telefon.', 'Ce qui était sur ce téléphone avant ce compte y reste.': 'Kar je bilo na telefonu pred tem računom, ostane.', 'Des ajouts ne sont pas encore sauvegardés en ligne : ils seront perdus.': 'Nekateri vnosi še niso shranjeni na spletu: izgubljeni bodo.', 'Sauvegarde en ligne impossible à vérifier : ce qui n\'y est pas sera perdu.': 'Spletne kopije ni mogoče preveriti: kar manjka, bo izgubljeno.',
  'Continuer avec Google': 'Nadaljuj z Googlom', 'ou': 'ali', 'Recevoir un code': 'Pošlji kodo', 'Changer d\'e-mail': 'Spremeni e-pošto', 'E-mail': 'E-pošta', 'Code': 'Koda',
  'Code incorrect ou expiré': 'Napačna ali potekla koda', 'Connexion Google impossible': 'Prijava z Googlom ni uspela', 'Trop d\'essais, réessaie dans un moment': 'Preveč poskusov, poskusi čez nekaj časa',
  'Modifier mon profil': 'Uredi moj profil', 'Modifier le profil': 'Uredi profil', 'Bienvenue': 'Dobrodošli', 'Prénom affiché': 'Prikazano ime', 'Prénom': 'Ime', 'Pseudo': 'Uporabniško ime', 'pseudo': 'uporabniško ime',
  'Thème du profil': 'Tema profila', 'Ce pseudo est déjà pris': 'To uporabniško ime je zasedeno', '3 à 20 caractères : lettres, chiffres, _ ou .': '3 do 20 znakov: črke, številke, _ ali .',
  '3 car. min.': 'najmanj 3 znaki', '✓ libre': '✓ prosto', '✕ pris': '✕ zasedeno', 'Changer de compte': 'Zamenjaj račun', 'Compte': 'Račun',
  'Prénom non enregistré : il manque la ligne SQL dans Supabase': 'Ime ni shranjeno: v Supabase manjka vrstica SQL', 'est toi !': 'si ti!',
  'Synchronisé': 'Sinhronizirano', 'Synchronisation…': 'Sinhronizacija…', 'Hors ligne': 'Brez povezave', 'Erreur de synchronisation': 'Napaka pri sinhronizaciji', 'Collection sauvegardée en ligne ✓': 'Zbirka shranjena na spletu ✓',
  'Saisons': 'Letni časi', 'Régions': 'Regije', 'Japon réparé à l\'or': 'Japonska v zlatu', 'Collines de neige': 'Zasneženi griči', 'Géants de givre': 'Ledeni velikani', 'Forêt de bambous': 'Bambusov gozd', 'Dunes au couchant': 'Sipine v mraku', 'Pont de lianes': 'Most iz trte', 'Volcan en éruption': 'Izbruh vulkana', 'Spéciaux': 'Posebni', 'Collection': 'Zbirka', 'Paysages': 'Pokrajine', 'Nuits': 'Noči', 'Fêtes': 'Praznovanja', 'actif': 'aktivno',
  'Nouveau style': 'Nov slog', 'Mode développeur': 'Razvijalski način', 'mars – mai': 'mar. – maj', 'juin – aout': 'jun. – avg.', 'sept. – nov.': 'sep. – nov.', 'déc. – févr.': 'dec. – feb.',
  'Style': 'Slog', 'Animations': 'Animacije', 'Carnets en sens japonais': 'Japonski vrstni red', 'Langue': 'Jezik', 'Train': 'Vlak', 'Molette': 'Kolo', 'Sauvegarde': 'Varnostna kopija', 'Données': 'Podatki', 'Exporter': 'Izvozi', 'Importer': 'Uvozi',
  'Tout effacer': 'Izbriši vse', 'Tout effacer ?': 'Izbrišem vse?', 'Tous les lieux, goshuins et photos seront supprimés de ce téléphone.': 'Vsi kraji, goshuini in fotografije bodo izbrisani s tega telefona.',
  'Collection effacée': 'Zbirka izbrisana', 'Jamais sauvegardé': 'Še nikoli shranjeno', 'Sauvegardé aujourd\'hui': 'Shranjeno danes', 'Préparation de la sauvegarde…': 'Pripravljam varnostno kopijo…',
  'Sauvegarde exportée': 'Varnostna kopija izvožena', 'Importer la sauvegarde': 'Uvozi varnostno kopijo', 'Import en cours…': 'Uvažam…', 'Import terminé': 'Uvoz končan', 'Erreur de sauvegarde': 'Napaka varnostne kopije',
  'Remplacer toute ma collection': 'Zamenjaj celotno zbirko', 'Ce fichier n\'est pas une sauvegarde Goshuin': 'Ta datoteka ni varnostna kopija Goshuin', 'Ce fichier n\'est pas une sauvegarde valide': 'Ta datoteka ni veljavna varnostna kopija',
  'Printemps': 'Pomlad', 'Été': 'Poletje', 'Automne': 'Jesen', 'Hiver': 'Zima', 'Pétales au vent': 'Lističi v vetru', 'Rizières au soleil': 'Sončna riževa polja', 'Pagode et érables': 'Pagoda in javorji',
  'Silence de neige': 'Snežna tišina', 'Lagon de corail': 'Koralna laguna', 'Reflet du matin': 'Jutranji odsev', 'Encre et brume': 'Črnilo in megla', 'Paravent aux grues': 'Žerjavi na zlatu', 'Nuit des lucioles': 'Noč kresnic',
  'Néons sous la pluie': 'Neon v dežju', 'Pluie de juin': 'Junijski dež', 'Cerisiers de nuit': 'Češnje ponoči', 'Lanternes sur l\'eau': 'Lučke na vodi', 'Tunnel de glycines': 'Tunel glicinij', 'Renard à 9 queues': 'Devetrepa lisica', 'Vœux aux étoiles': 'Želje zvezdam', 'Dernier train': 'Zadnji vlak', 'Bassin aux carpes': 'Ribnik s koiji', 'Billes et néons': 'Kroglice in neon',
  'Feux d\'artifice': 'Ognjemet', 'Descendre ici': 'Izstopi tukaj',
};
const SLR = [
  [/^(\d+) pages?$/, (_, n) => SLN(+n, ['stran', 'strani', 'strani', 'strani'])],
  [/^(\d+) lieux?$/, (_, n) => SLN(+n, ['kraj', 'kraja', 'kraji', 'krajev'])],
  [/^(\d+) achats?$/, (_, n) => SLN(+n, ['nakup', 'nakupa', 'nakupi', 'nakupov'])],
  [/^(\d+) photos?$/, (_, n) => SLN(+n, ['fotografija', 'fotografiji', 'fotografije', 'fotografij'])],
  [/^(\d+) carnets?$/, (_, n) => SLN(+n, ['zvezek', 'zvezka', 'zvezki', 'zvezkov'])],
  [/^(\d+) étoiles?$/, (_, n) => SLN(+n, ['zvezdica', 'zvezdici', 'zvezdice', 'zvezdic'])],
  [/^(\d+) sur 4$/, (_, n) => `${n} od 4`],
  [/^(\d+) \/ 47 préfectures$/, (_, n) => `${n} / 47 prefektur`],
  [/^Voir (\d+) lieux?$/, (_, n) => `Prikaži ${SLN(+n, ['kraj', 'kraja', 'kraje', 'krajev'])}`],
  [/^(\d+) sélectionnés?$/, (_, n) => `Izbrano: ${n}`],
  [/^(\d+) goshuins? rangés?$/, (_, n) => `V zvezku: ${n}`],
  [/^(\d+) \/ (\d+) goshuins$/, (_, a, b) => `${a}/${b} goshuinov`],
  [/^(\d+) (lieux?|achats?|goshuins?|carnets?) supprimés?$/, (_, n) => `Izbrisano: ${n}`],
  [/^Supprimer (\d+) (.+) \?$/, (_, n, w) => `Izbrišem ${n} ${tr(w)}?`],
  [/^Supprimer (.+) \?$/, (_, w) => `Izbrišem ${w}?`],
  [/^Avec ses (\d+) achats? et leurs photos\.$/, (_, n) => `Skupaj z nakupi (${n}) in njihovimi fotografijami.`],
  [/^(.+) veut être ton ami$/, (_, w) => `${w} želi biti tvoj prijatelj`],
  [/^(.+) a accepté ta demande$/, (_, w) => `${w} je sprejel(a) tvojo prošnjo`],
  [/^il y a (\d+) (min|h)$/, (_, n, u) => `pred ${n} ${u}`],
  [/^il y a (\d+) j$/, (_, n) => `pred ${n} d`],
  [/^Sauvegardé il y a (\d+) jours?$/, (_, n) => `Shranjeno pred ${n} d`],
  [/^([\d.]+) Mo$/, (_, n) => `${n} MB`],
  [/^Le fichier contient (\d+) temple\(s\), (\d+) achat\(s\) et (\d+) photo\(s\)(.*)$/, (_, a, b, c, rest) => `Datoteka vsebuje templjev: ${a}, nakupov: ${b}, fotografij: ${c}${rest}`],
  [/^Import terminé\. Attention : (\d+) TOAT, le maximum est (\d+)\.$/, (_, a, b) => `Uvoz končan. Pozor: ${a} TOAT, največ je ${b}.`],
  [/^@(.+) n'existe pas$/, (_, u) => `@${u} ne obstaja`],
  [/^Déjà visité : (.+)$/, (_, w) => `Že obiskano: ${w}`],
  [/^Erreur : (.+)$/, (_, w) => `Napaka: ${w}`],
];
const SLSUBS = [['Prochain arrêt :', 'Naslednja postaja:'], ['Carnet ', 'Zvezek '], [ARR, ''], [DIS, 'okrožje $1'], [PRE, 'prefektura $1'], [/, Japon$/, ', Japonska'], [', exporté le ', ', izvoženo ']];
const PACKS = { en: [D, R, SUBS], sl: [SL, SLR, SLSUBS] };
let PACK = PACKS[LANG];
export function tr(s) {
  if (!PACK || !s) return s;
  const [Dx, Rx, Sx] = PACK;
  const t = s.trim();
  if (!t) return s;
  let out = Dx[t];
  if (out == null) {
    if (t.includes('·')) out = t.replace(/[^·]+/g, seg => tr(seg));
    else for (const [re, f] of Rx) if (re.test(t)) { out = t.replace(re, f); break; }
  }
  if (out == null) out = t;
  for (const [a, b] of Sx) out = out.replace(a, b);
  return out === t ? s : s.replace(t, out);
}

const ATTRS = ['placeholder', 'aria-label', 'title'];
// Texte français d'origine de chaque élément traduit : permet de changer de langue sans recharger l'app
const SRC = new WeakMap();
function put(node, key, cur, set) {
  let m = SRC.get(node);
  if (!m) SRC.set(node, m = {});
  const src = m[key]?.[1] === cur ? m[key][0] : cur, out = tr(src);
  m[key] = [src, out];
  if (out !== cur) set(out);
}
function walk(root) {
  if (root.nodeType === 3) { put(root, 'text', root.nodeValue, v => { root.nodeValue = v; }); return; }
  if (root.nodeType !== 1 || root.closest?.('script, style, [data-notr]')) return;
  for (const a of ATTRS) if (root.hasAttribute(a)) put(root, a, root.getAttribute(a), v => root.setAttribute(a, v));
  if (root.closest('svg')) return;
  for (const c of root.childNodes) walk(c);
}
const obs = new MutationObserver(ms => {
  for (const m of ms) {
    if (m.type === 'childList') m.addedNodes.forEach(walk);
    else walk(m.target);
  }
});
export function setLang(l) {
  localStorage.setItem('lang', l);
  LANG = l; LOC = locOf(l); PACK = PACKS[l];
  walk(document.body);   // startI18n ne repasse pas sur la page en français : les textes d'origine sont remis ici
  startI18n();
}
export function startI18n() {
  document.documentElement.lang = LANG;
  obs.disconnect();
  if (!PACK) return;
  walk(document.body);
  obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
