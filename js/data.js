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
   (« Temple du Pavillon d'or ») est laissé tel quel ici : app.js va chercher la lecture japonaise en ligne (isForeign, romajiOf). */
const SUFFIX = [['天満宮', ' Tenmangu'], ['八幡宮', ' Hachimangu'], ['神社', '-jinja'], ['神宮', '-jingu'], ['大社', '-taisha'], ['寺', '-ji'], ['院', '-in'], ['城', '-jo'], ['宮', '-gu']];
const HAS_SUFFIX = /[- ](ji|dera|tera|in|an|do|jinja|jingu|taisha|gu|jo|sha|tenmangu|hachimangu)$|(dera|jinja|jingu|taisha|tenmangu|hachimangu)$/i;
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
  else return hyphen(s, nameJp);
  base = hyphen(base, nameJp);
  if (!HAS_SUFFIX.test(base)) {
    const jp = String(nameJp || '');
    if (/(清水寺|長谷寺)$/.test(jp)) return base + '-dera' + tail;
    const hit = SUFFIX.find(([k]) => jp.endsWith(k));
    if (hit) base += hit[1];
  }
  return base + tail;
}
// « Jochi Ji » → « Jochi-ji », « Zojoji » (増上寺) → « Zojo-ji », « Kotokuin » (高徳院) → « Kotoku-in »
const hyphen = (s, nameJp) => {
  s = s.replace(/\s(ji|dera|jinja|jingu|taisha)$/i, (_, x) => '-' + x.toLowerCase());
  const end = /寺$/.test(nameJp || '') ? 'ji' : /院$/.test(nameJp || '') ? 'in' : '';
  return end && new RegExp(`[a-z]{2}${end}$`).test(s) ? s.slice(0, -2) + '-' + end : s;
};

// Nom traduit ou descriptif (« Pavillon de Benten », « Golden Pavilion »…), donc pas du romaji
const FOREIGN = /\b(temples?|sanctuaire|shrine|pavill?ion|pavillon|pagod[ea]|chateau|castle|palais|palace|hall|salle|grand|grande|great|main|golden|silver|inner|outer|bouddha|buddha|etang|pond|lac|lake|porte|gate|statue|jardin|garden|mont|mount|mausolee|mausoleum|monastere|monastery|batiment|building|tempelj|svetisce|paviljon|grad|the|of|and|du|de|des|la|le|les|et|aux?)\b|\b[dl]'/i;
const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;
export const isCJK = s => CJK.test(s || '');
export const isForeign = s => isCJK(s) || FOREIGN.test(cleanName(s));

const KANA = { あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko', が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo', た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to', だ: 'da', ぢ: 'ji', づ: 'zu', で: 'de', ど: 'do', な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo', ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo', ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', ゐ: 'i', ゑ: 'e', を: 'o', ん: 'n' };
const SMALL = { ゃ: 'ya', ゅ: 'yu', ょ: 'yo' };
// Voyelles longues écrites simplement, comme partout dans l'app : « Zoujouji » → « Zojoji »
const shortVowels = s => s.replace(/ou(?!e|n(?:-|ji|in|$))/g, 'o').replace(/oo/g, 'o').replace(/uu/g, 'u');
const KANA_END = [['てんまんぐう', ' Tenmangu'], ['はちまんぐう', ' Hachimangu'], ['じんじゃ', '-jinja'], ['じんぐう', '-jingu'], ['たいしゃ', '-taisha'], ['でら', '-dera'], ['じ', '-ji'], ['いん', '-in'], ['どう', '-do'], ['ぐう', '-gu']];
export function kanaToRomaji(kana, ends = true) {   // ends : reconnaît la fin (じ → -ji) ; non pour un début de nom
  let k = String(kana || '').replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60)).replace(/[\sー・]/g, '');
  if (!k || /[^\u3041-\u3096]/.test(k)) return '';
  const end = ends && KANA_END.find(([e]) => k.endsWith(e) && k.length > e.length + 1);
  if (end) k = k.slice(0, -end[0].length);
  let out = '';
  for (let i = 0; i < k.length; i++) {
    const c = k[i], y = SMALL[k[i + 1]];
    if (c === 'っ') { const n = KANA[k[i + 1]]; if (n) out += n[0] === 'c' ? 't' : n[0]; continue; }
    if (y) { const b = KANA[c].slice(0, -1); out += /(sh|ch|j)$/.test(b) ? b + y[1] : b + y; i++; continue; }
    if (!KANA[c]) return '';
    out += KANA[c];
    if (c === 'ん' && /^[あいうえおやゆよ]/.test(k[i + 1] || '')) out += "'";
  }
  out = shortVowels(out);
  return out && out[0].toUpperCase() + out.slice(1) + (end ? end[1] : '');
}
// Lecture japonaise : le premier nom qui est vraiment du romaji, sinon les kana
export function romajiOf(names, nameJp, kana) {
  for (const n of names) {
    const c = n && !isCJK(n) ? cleanName(n, nameJp) : '';
    // « Houkoku » → « Hokoku », mais « Hōun » (déjà en macrons) → « Houn »
    if (c && !isForeign(c)) { const s = c[0].toUpperCase() + c.slice(1); return /[ōūô]/i.test(n) ? s : shortVowels(s); }
  }
  return kanaToRomaji(kana);
}
// « Arrondissement de Taito » → « Taito »
export const cleanCity = s => String(s || '').replace(/^Arrondissement (?:de |d['’])/, '');

/* ---------- Doublons dans la recherche ---------- */
export const kmBetween = (a, b) => { const r = Math.PI / 180, x = (b.lng - a.lng) * r * Math.cos((a.lat + b.lat) / 2 * r), y = (b.lat - a.lat) * r; return 6371 * Math.hypot(x, y); };
const plainJp = s => String(s || '').replace(/[\s()（）「」・·,、\-]/g, '');
const plainLa = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
// Noms portés par des centaines de lieux (稲荷神社, 八幡宮, 地蔵堂…) : seul le même nom presque au même endroit est un doublon
const GENERIC = /^(稲荷|八幡|天満|天神|神明|熊野|白山|日枝|山王|諏訪|秋葉|金比羅|金刀比羅|琴平|愛宕|浅間|氷川|厳島|弁財天|弁天|地蔵|観音|薬師|不動|大日|阿弥陀|子安|水天|大黒|東照|八坂|春日|住吉|鹿島|香取|三島|貴船|八雲|須賀|天祖|御嶽|若宮|大神|稲荷大明|恵比寿|恵美須|庚申|道祖)(神社|社|宮|大神|大明神|堂|尊|院|寺|様)?$/;
// Ce qui peut s'ajouter au nom du même temple : un bâtiment, un numéro de pèlerinage, un nom de montagne, une province
const extraOk = (long, short) => {
  const i = long.indexOf(short), before = long.slice(0, i), after = long.slice(i + short.length);
  return /^((第?[0-9０-９一二三四五六七八九十百]+番(札所)?)|坂東|西国|秩父|四国|播州|[一-鿿]{1,3}山)*$/.test(before)
    && /^(本堂|本殿|拝殿|社務所|寺務所|山門|楼門|鐘楼|五重塔|三重塔|多宝塔|納経所|授与所|[a-z0-9]*)?$/i.test(after);
};
// Même lieu vu par deux sources, ou un bâtiment du temple (清水寺本堂 près de 清水寺).
// Deux temples du même nom dans deux villes différentes restent séparés.
export function samePlace(a, b) {
  if (a.wikidata && a.wikidata === b.wikidata) return true;
  if (a.kind && b.kind && a.kind !== b.kind) return false;
  const km = kmBetween(a, b);
  if (km > 1.5) return false;
  const ja = plainJp(a.nameJp), jb = plainJp(b.nameJp);
  if (ja && jb) {
    const [short, long] = ja.length <= jb.length ? [ja, jb] : [jb, ja];
    if (GENERIC.test(short) || short.length < 3) return short === long && km < 0.15;
    return short === long || (long.includes(short) && extraOk(long, short));
  }
  const la = plainLa(a.name), lb = plainLa(b.name);
  if (!la || !lb) return false;
  return la === lb && km < (ja || jb ? 0.5 : 1.5);
}
export function mergePlaces(list) {
  const out = [];
  for (const p of list) {
    const o = out.find(x => samePlace(x, p));
    if (!o) { out.push({ ...p, parts: new Set([p.part]) }); continue; }
    // on garde la fiche au nom japonais le plus court (le temple plutôt qu'un de ses bâtiments), complétée par l'autre
    const keep = p.nameJp && (!o.nameJp || p.nameJp.length < o.nameJp.length) ? p : o, other = keep === p ? o : p;
    const m = { ...keep };
    for (const k in other) if (m[k] == null || m[k] === '') m[k] = other[k];
    m.fame = Math.max(o.fame || 0, p.fame || 0);
    m.fromWd = o.fromWd && p.fromWd;
    m.parts = new Set([...o.parts, p.part]);
    Object.assign(o, m);
  }
  return out;
}

/* ---------- Lecture d'un nom en kanji ---------- */
// La fin du nom a une lecture fixe (寺 → -ji, 稲荷神社 → Inari-jinja) ; seul le début est lu par l'outil de lecture.
// [kanji, romaji, collé avec un tiret au début ?]
const JP_ENDS = [
  ['稲荷大社', 'Inari-taisha'], ['稲荷神社', 'Inari-jinja'], ['稲荷社', 'Inari-sha'], ['稲荷', 'Inari'],
  ['八幡神社', 'Hachiman-jinja'], ['八幡宮', 'Hachiman-gu'], ['八幡社', 'Hachiman-sha'],
  ['天満宮', 'Tenmangu'], ['天満神社', 'Tenman-jinja'], ['天神社', 'Tenjin-sha'], ['東照宮', 'Toshogu'],
  ['神明社', 'Shinmei-sha'], ['神明宮', 'Shinmei-gu'], ['大神宮', 'Daijingu'],
  ['観音堂', 'Kannon-do'], ['地蔵堂', 'Jizo-do'], ['薬師堂', 'Yakushi-do'], ['不動堂', 'Fudo-do'], ['大師堂', 'Daishi-do'], ['不動尊', 'Fudoson'],
  ['神宮', '-jingu', 1], ['神社', '-jinja', 1], ['大社', '-taisha', 1], ['寺', '-ji', 1], ['院', '-in', 1], ['堂', '-do', 1],
  ['宮', '-gu', 1], ['社', '-sha', 1], ['庵', '-an', 1], ['坊', '-bo', 1],
];
export function splitName(nameJp) {
  const s = String(nameJp || '').replace(/[()（）「」『』【】・·,、]/g, ' ').trim();
  const f = JP_ENDS.find(([k]) => s.endsWith(k));
  return f ? { stem: s.slice(0, -f[0].length).trim(), end: f[1], glue: !!f[2] } : { stem: s, end: '', glue: false };
}
const cap = w => w ? w[0].toUpperCase() + w.slice(1) : '';
// stemRomaji : lecture du début (« ryoren », « iwamoto ») ; renvoie « Ryoren-ji », « Iwamoto Inari-jinja », « Hachiman-gu »
export function joinReading(stemRomaji, { stem, end, glue }) {
  const st = String(stemRomaji || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z' -]/g, ' ').trim().split(/\s+/).filter(Boolean).map(w => cap(w.toLowerCase())).join(' ');
  if (stem && !st) return '';
  if (!st) return glue ? cap(end.slice(1)) : end;
  return glue ? st + end : end ? `${st} ${end}` : st;
}

// Lecture d'un nom en kanji sans romaji connu, kanji par kanji (tables de onyomi.js, sous forme de Map).
// Temples (寺, 院, 庵, 堂, 坊) et noms sans fin connue : lecture à la chinoise (常林寺 → Jorin-ji) ; sanctuaires :
// lecture japonaise des kanji courants (田中神社 → Tanaka-jinja). Un caractère inconnu : rien (on ne devine pas).
export function readName(nameJp, on, kun) {
  const sp = splitName(nameJp);
  // lecture japonaise seulement pour un sanctuaire (神社, 宮, 稲荷…) ; un temple ou un nom sans fin connue (聖護院門跡) : à la chinoise
  const shrine = !!sp.end && !/^-(ji|in|an|do|bo)$/.test(sp.end) && !/-do$|Fudoson/.test(sp.end);
  let prev = '';
  const word = w => [...w.matchAll(/[ぁ-ゖァ-ヺー]+|[A-Za-z0-9]+|./gu)].map(([x]) => {
    if (/^[ぁ-ゖァ-ヺー]+$/.test(x)) return prev = kanaToRomaji(x, false).toLowerCase();
    if (/^[A-Za-z0-9]+$/.test(x)) return prev = x.toLowerCase();
    if (x === '々') return prev;
    return prev = (shrine ? kun.get(x) || on.get(x) : on.get(x)) || '';
  });
  const words = sp.stem.split(/\s+/).filter(Boolean).map(word);
  if (words.some(w => w.some(x => !x))) return '';
  return joinReading(words.map(w => w.join('')).join(' '), sp);
}
