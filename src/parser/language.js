import { LANGS } from '../languages/index.js';
import { norm, longest, esc } from './text.js';

export const OSM_DAYS = ['Mo','Tu','We','Th','Fr','Sa','Su'];

// Words for noon and midnight (settings `noon` and `midnight`) become rewrite rules.
// Midnight right after a range word or dash is the END of the day (24:00); anywhere else it is the start (00:00).
function namedTimeRules(L, n){
  const rules = [], words = a => longest(a.map(n)).map(esc).join('|');
  if (L.noon) rules.push([new RegExp('(?<!\\p{L})(?:'+words(L.noon)+')(?!\\p{L})', 'gu'), '12:00\u2060']);
  if (L.midnight){
    const mn = words(L.midnight), rg = words([...L.range, ...(L.timeRange || [])]), fl = words(L.filler || []) || '(?!)';
    rules.push([new RegExp('((?:(?<!\\p{L})(?:'+rg+')|[-–—])\\s*(?:(?:'+fl+')(?!\\p{L})\\s*)*)(?:'+mn+')(?!\\p{L})', 'gu'), (m, before) => before + '24:00\u2060']);
    rules.push([new RegExp('(?<!\\p{L})(?:'+mn+')(?!\\p{L})', 'gu'), '00:00\u2060']);
  }
  return rules;
}

export function buildLang(code){
  const L = LANGS[code], n = s => norm(s, L.digits), vocab = [], info = [];
  const add = (words, t, extra={}) => words.forEach(w => vocab.push({w:n(w), t, ...extra}));
  OSM_DAYS.forEach((osm,i)=>{
    const d = new Date(2024,0,1+i); // 2024-01-01 is a Monday
    const long = new Intl.DateTimeFormat(code,{weekday:'long'}).format(d);
    const short = new Intl.DateTimeFormat(code,{weekday:'short'}).format(d);
    const abbr = new Set([short, ...L.extra[i]].map(x=>x.replace(/\./g,'').trim()));
    abbr.delete(long);
    info.push({osm, long, abbr:[...abbr]});
    add([long, ...abbr], 'day', {d:i});
    add((L.daysuffix||[]).map(s => long+s), 'day', {d:i}); // montags, maandags, Mondays
  });
  add(L.range, 'range'); add(['-','–','—'], 'range', {sym:true});
  add(L.list, 'list'); add(L.closed, 'closed'); add(L.filler||[], 'filler'); add(L.openStart||[], 'openstart'); add(L.holidays||[], 'ph');
  add(L.everyday||[], 'span', {a:0,b:6}); add(L.weekend||[], 'span', {a:5,b:6}); add(L.weekdays||[], 'span', {a:0,b:4});
  const am = ['am', ...(L.am||[])].map(n), pm = ['pm', ...(L.pm||[])].map(n);
  return {L, n, info, vocab: vocab.sort((a,b)=>b.w.length-a.w.length),
    range: longest(L.range.map(n)), timeRange: longest((L.timeRange||[]).map(n)), openStart: longest((L.openStart||[]).map(n)), minWords: longest((L.minWords||[]).map(n)), openEnd: longest((L.openEnd||[]).map(n)), openStartWord: (L.openStart||[])[0] || '', until: new Set((L.until||[]).map(n)), rewrite: [...namedTimeRules(L, n), ...(L.rewrite || [])], list: longest(L.list.map(n)), unit: (L.unit||[]).map(n),
    trail: (L.trail||[]).map(n), filler: (L.filler||[]).map(n), allday: longest([...(L.allday||[]), '24/7'].map(n)), alldayLabel: new Map([...(L.allday||[]).map(w => [n(w), w]), ['24/7','24/7']]), pm: new Set(pm), apAlt: longest([...am,...pm]).map(esc).join('|')};
}

