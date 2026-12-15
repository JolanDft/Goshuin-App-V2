// Préfectures du Japon (ordre officiel, du nord au sud)
export const PREFECTURES = [
  ['Hokkaido', '北海道'], ['Aomori', '青森県'], ['Iwate', '岩手県'], ['Miyagi', '宮城県'], ['Akita', '秋田県'],
  ['Yamagata', '山形県'], ['Fukushima', '福島県'], ['Ibaraki', '茨城県'], ['Tochigi', '栃木県'], ['Gunma', '群馬県'],
  ['Saitama', '埼玉県'], ['Chiba', '千葉県'], ['Tokyo', '東京都'], ['Kanagawa', '神奈川県'], ['Niigata', '新潟県'],
  ['Toyama', '富山県'], ['Ishikawa', '石川県'], ['Fukui', '福井県'], ['Yamanashi', '山梨県'], ['Nagano', '長野県'],
  ['Gifu', '岐阜県'], ['Shizuoka', '静岡県'], ['Aichi', '愛知県'], ['Mie', '三重県'], ['Shiga', '滋賀県'],
  ['Kyoto', '京都府'], ['Osaka', '大阪府'], ['Hyogo', '兵庫県'], ['Nara', '奈良県'], ['Wakayama', '和歌山県'],
  ['Tottori', '鳥取県'], ['Shimane', '島根県'], ['Okayama', '岡山県'], ['Hiroshima', '広島県'], ['Yamaguchi', '山口県'],
  ['Tokushima', '徳島県'], ['Kagawa', '香川県'], ['Ehime', '愛媛県'], ['Kochi', '高知県'], ['Fukuoka', '福岡県'],
  ['Saga', '佐賀県'], ['Nagasaki', '長崎県'], ['Kumamoto', '熊本県'], ['Oita', '大分県'], ['Miyazaki', '宮崎県'],
  ['Kagoshima', '鹿児島県'], ['Okinawa', '沖縄県'],
].map(([fr, ja]) => ({ fr, ja }));

const plain = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/ou/g, 'o').replace(/oo/g, 'o');

// Retrouve la préfecture à partir d'un texte renvoyé par la recherche de lieu.
export function matchPrefecture(text) {
  if (!text) return '';
  for (const p of PREFECTURES) if (text.includes(p.ja) || text.includes(p.ja.replace(/[都府県]$/, ''))) return p.fr;
  const t = plain(text);
  for (const p of PREFECTURES) {
    const r = plain(p.fr);
    if (new RegExp(`(^|[^a-z])${r}([^a-z]|$)`).test(t)) return p.fr;
  }
  return '';
}

// Ce qu'on peut acheter dans un temple
export const ITEMS = {
  ecrit: { label: 'Goshuin écrit', short: 'Écrit', icon: '筆' },
  imprime: { label: 'Goshuin imprimé', short: 'Imprimé', icon: '印' },
  goshuincho: { label: 'Goshuincho (carnet)', short: 'Carnet', icon: '帳' },
  autre: { label: 'Autre', short: 'Autre', icon: '他' },
};

export const KINDS = {
  tera: { label: 'Temple', sub: 'bouddhiste', mark: '寺' },
  jinja: { label: 'Sanctuaire', sub: 'shinto', mark: '社' },
  autre: { label: 'Autre lieu', sub: 'château…', mark: '◎' },
};

export const TOAT_MAX = 5;


/* Nom d'un lieu en romaji simple, le même pour tout le monde : « Kofuku-ji », « Fushimi Inari-taisha ».
   On retire « Temple / Shrine / Sanctuaire / Château… », les accents et macrons ; le suffixe japonais
   (-ji, -jinja, -taisha…) est déduit du nom japonais quand il manque. Un nom descriptif en français
   (« Temple du Pavillon d'or ») est laissé tel quel : on ne peut pas le deviner. */
const SUFFIX = [['天満宮', ' Tenmangu'], ['八幡宮', ' Hachimangu'], ['神社', '-jinja'], ['神宮', '-jingu'], ['大社', '-taisha'], ['寺', '-ji'], ['院', '-in'], ['城', '-jo'], ['宮', '-gu']];
const HAS_SUFFIX = /[- ](ji|dera|tera|in|an|do|jinja|jingu|taisha|gu|jo|sha|tenmangu|hachimangu|inari)$/i;
const FR_WORDS = /\b(du|de|des|la|le|les|d'|l'|aux?)\b|\b[dl]'/i;
export function cleanName(name, nameJp = '') {
  let s = String(name ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').normalize('NFC').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
  if (!s) return s;
  let m, base = s, tail = '';
  const par = s.match(/^(.*?)(\s*\(.*\))$/);       // on garde la précision entre parenthèses
  if (par) { base = par[1]; tail = par[2]; }
  // « Temple Kinkaku-ji », « Sanctuaire Yasaka », « Château de Himeji »
  if ((m = base.match(/^(?:temple|sanctuaire|chateau|château)\s+(?:de\s+|d')?(.+)$/i)) && !FR_WORDS.test(m[1])) base = m[1];
  // « Kofuku-ji Temple », « Hokoku Shrine », « Meiji Grand Shrine », « Himeji Castle »
  else if ((m = base.match(/^(.+?)\s+(?:grand\s+)?(?:temple|shrine|castle)$/i))) base = m[1];
  else return deAccent(s);
  // « Jochi Ji » → « Jochi-ji »
  base = base.replace(/\s(Ji|Dera|Jinja|Jingu|Taisha)$/, (_, x) => '-' + x.toLowerCase());
  if (!HAS_SUFFIX.test(base)) {
    const jp = String(nameJp || '');
    const hit = SUFFIX.find(([k]) => jp.endsWith(k));
    if (hit) base += hit[1];
  }
  return base + tail;
}
const deAccent = s => s.replace(/\s(Ji|Dera|Jinja|Jingu|Taisha)$/, (_, x) => '-' + x.toLowerCase());
