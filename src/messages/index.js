// ---------- Page text ----------
// Every message has an id and lives in STRINGS. English is the complete table and the fallback for any missing string.
// {name} = placeholder. An object value picks a plural form (Intl.PluralRules) and must contain "other".
// A list param (array) is joined with "and"; {unit:[...]} is joined like a plain list ("a, b, c").
// Per language table (optional): _listLocale (locale for list joining), _dir:'rtl' (wraps values in bidi isolates).
import en from './en.js';
import nl from './nl.js';
import de from './de.js';
import es from './es.js';
import fr from './fr.js';
import pt from './pt.js';

export const STRINGS = { en, nl, de, es, fr, pt };

// The language used when t() is called without one. The web page sets it from the page-language dropdown.
let pageLang = 'en';
export const getMessageLanguage = () => pageLang;
export function setMessageLanguage(code){ pageLang = code; }

export class MsgError extends Error { constructor(id, params){ super(id); this.id = id; this.params = params || {}; } }
export const fail = (id, params) => { throw new MsgError(id, params); };

export function t(id, params = {}, lang = pageLang){
  const tl = STRINGS[lang] && STRINGS[lang][id] !== undefined ? lang : 'en', tbl = STRINGS[tl];
  let v = tbl[id];
  if (v === undefined) return '['+id+']'; // visible, and caught by the tests
  if (typeof v === 'object') v = v[new Intl.PluralRules(tl).select(params.n)] || v.other;
  const loc = tbl._listLocale || tl, iso = s => tbl._dir === 'rtl' ? '\u2068'+s+'\u2069' : s;
  return v.replace(/\{(\w+)\}/g, (m, k) => {
    const x = params[k];
    if (x === undefined) return m;
    if (Array.isArray(x)) return iso(new Intl.ListFormat(loc, {type:'conjunction'}).format(x.map(String)));
    if (x && x.unit) return iso(new Intl.ListFormat(loc, {type:'unit'}).format(x.unit));
    return iso(String(x));
  });
}
