import { fail } from '../messages/index.js';
import { OSM_DAYS } from './language.js';

// Separators between the days of a rule. A slash is NOT one of them: "Ma/Vr" can mean "and" or "to".
export const DAY_SEPARATORS = [',', '&', ';', '+'];

// Day part: scan by longest vocabulary match (no splitting on spaces, so it also works for hyphenated or unspaced words)
export function scanDays(str, ctx){
  const spaced = ctx.L.spaced !== false, letter = c => c !== undefined && /\p{L}/u.test(c), toks = [];
  let i = 0;
  while (i < str.length){
    const ch = str[i];
    if (/[\s:]/.test(ch)){ i++; continue; }
    if (DAY_SEPARATORS.includes(ch)){ toks.push({t:'list', sym:true, ch}); i++; continue; }
    if (ch === '/' && toks.length && toks[toks.length-1].t === 'day'){
      // "Ma/Vr" could mean "and" or "to": don't guess, explain
      const nx = (str.slice(i+1).match(/^\s*(\p{L}+)/u) || [])[1];
      const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
      const a = cap(toks[toks.length-1].src), b = cap(nx || ctx.info[4].abbr[0] || ctx.info[4].long);
      fail('slash_between_days', {a, b});
    }
    const hit = ctx.vocab.find(v => str.startsWith(v.w, i) &&
      (!spaced || v.sym || (!letter(str[i-1]) && !letter(str[i+v.w.length]))));
    if (!hit){
      let j = i + 1; if (spaced) while (j < str.length && !/[\s:]/.test(str[j]) && !DAY_SEPARATORS.includes(str[j])) j++;
      fail('unknown_word', {word: str.slice(i,j)});
    }
    toks.push({...hit, src: str.slice(i, i+hit.w.length)}); i += hit.w.length;
  }
  // "Zon- en feestdagen", "Sonn- und Feiertage": a dash right before a list word is an elided compound, not a range
  for (let k = toks.length - 2; k >= 0; k--) if (toks[k].t === 'range' && toks[k].sym && toks[k+1].t === 'list') toks.splice(k, 1);
  // "daily" / "every day" stand in for Mo-Su
  return toks.filter(t => t.t !== 'filler').flatMap(t => t.t === 'span'
    ? [{t:'day',d:t.a,w:'--'},{t:'range',w:'-'},{t:'day',d:t.b,w:'--'}] : [t]);
}

export const allDays = () => [{t:'day',d:0,w:'--'},{t:'range',w:'-'},{t:'day',d:6,w:'--'}];

// "24/7", "open all day", "24 uur" replace the time part, unless the rest of the line has other digits
export function splitAllDay(line, ctx){
  const hit = ctx.allday.find(p => line.endsWith(p) && !/\d/.test(line.slice(0, line.length - p.length)) &&
    (ctx.L.spaced === false || !/[\p{L}\d]$/u.test(line.slice(0, line.length - p.length))));
  return hit ? {allday: hit, work: line.slice(0, line.length - hit.length)} : {allday: null, work: line};
}

// A "closed" word must come last in the day part. Removes it and reports whether it was there.
export function takeClosed(toks){
  if (!toks.some(t => t.t === 'closed')) return false;
  if (toks[toks.length-1].t !== 'closed') fail('closed_not_last');
  toks.pop();
  return true;
}

// A comma or semicolon right after the last day, before the times, separates the days from the times:
// "Segunda a sexta, das 9h às 18h". A separator between days has to be followed by another day, so it cannot mean anything else.
export function dropListSeparator(toks){
  const last = toks[toks.length - 1];
  if (toks.length > 1 && last.t === 'list' && (last.ch === ',' || last.ch === ';')) toks.pop();
}

// A dash after the last day can only be a separator ("Monday – 09:00"), since a range needs an end day
export function dropDashSeparator(toks, notes){
  const last = toks[toks.length-1];
  if (toks.length > 1 && last.t === 'range' && last.sym){
    toks.pop();
    notes.push({k:'note', id:'dash_separator'});
  }
}

// Day tokens -> OSM day items: day [range day] {list day [range day]}
export function readDayList(toks, ctx, notes){
  if (!toks.length) fail('no_weekday');
  // Single-letter day names (e.g. Spanish L-V) are easy to hit by accident, so show how they were read
  const single = [...new Map(toks.filter(t => t.t === 'day' && t.w.length === 1).map(t => [t.src.toUpperCase(), ctx.info[t.d].long])).entries()];
  if (single.length) notes.push({k:'note', id:'single_letter', params:{pairs: {unit: single.map(([s,l]) => s+' = '+l)}}});
  const items = [], used = []; let i = 0, ph = false; // ph: a public holiday word is part of the list
  const dayAt = (k, prev) => {
    const t = toks[k];
    if (!t){
      if (prev && prev.t === 'range'){
        if (ctx.until.has(prev.w)) fail('closing_only', {word: prev.src || prev.w}); // "until 18:00": only a closing time
        fail('day_after_range', {word: prev.src || prev.w});
      }
      fail('days_end');
    }
    if (t.t !== 'day'){
      if (t.t === 'list') fail('expected_weekday_sep');
      fail('expected_weekday', {found: t.src || t.w});
    }
    return t.d;
  };
  while (i < toks.length){
    if (toks[i].t === 'ph'){ ph = true; i++; }
    else {
      const a = dayAt(i++);
      if (toks[i] && toks[i].t === 'range'){
        const b = dayAt(i+1, toks[i]); i += 2;
        items.push(a === b ? OSM_DAYS[a] : OSM_DAYS[a]+'-'+OSM_DAYS[b]);
        for (let k = a; ; k = (k+1)%7){ used.push(k); if (k === b) break; }
      } else { items.push(OSM_DAYS[a]); used.push(a); }
    }
    if (i < toks.length){
      if (toks[i].t !== 'list') fail('separator_between_days');
      i++;
      if (i >= toks.length) fail('separator_dangling');
    }
  }
  return {items, used, ph};
}

