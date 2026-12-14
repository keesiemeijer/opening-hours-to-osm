import { fail } from '../messages/index.js';
import { esc, pad } from './text.js';

// Separators between the time intervals of one rule (a slash is fine here: it can only mean "and")
export const TIME_SEPARATORS = [',', '&', ';', '/', '+'];

// Time part -> list of "HH:MM-HH:MM" spans. Throws a specific error when something can't be read.
export function readSpans(rest, ctx, notes, openStart = false){
  const L = ctx.L, spans = [];
  const rangeAlt = [...ctx.range.map(esc), ...ctx.timeRange.map(esc), '[-–—]'].join('|');
  const listAlt = [...ctx.list.map(esc), '['+TIME_SEPARATORS.map(esc).join('')+']'].join('|');
  const units = ctx.unit.length ? ctx.unit.map(esc).join('|') : '(?!)';
  const trail = ctx.trail.length ? ctx.trail.map(esc).join('|') : '(?!)';
  const minAlt = ctx.minWords.length ? ctx.minWords.map(esc).join('|') : '(?!)'; // "9h30min": a short word right after the minutes
  const T = '(\\d{1,2})(?:[:.'+(L.msep||'')+'](\\d{2})(?:\\s*(?:'+minAlt+')(?!\\p{L}))?)?(?:\\s*('+ctx.apAlt+')(?!\\p{L}))?(?:\\s*('+units+')(?!\\p{L}))?(\\u2060)?';
  const spanRe = new RegExp('^'+T+'\\s*(?:'+rangeAlt+')\\s*'+T+'(?:\\s*(?:'+trail+')(?!\\p{L}))?\\s*','u');
  const fillerAlt = ctx.filler.length ? ctx.filler.map(esc).join('|') : '(?!)';
  const openStartAlt = ctx.openStart.length ? ctx.openStart.map(esc).join('|') : '(?!)';
  const openEndAlt = ctx.openEnd.length ? ctx.openEnd.map(esc).join('|') : '(?!)';
  const sepRe = new RegExp('^\\s*(?:'+listAlt+')\\s*(?:(?:'+fillerAlt+')(?!\\p{L})\\s*)?(?:('+openStartAlt+')(?!\\p{L})\\s*)?(?=\\d)','u');
  // a single time, open-ended: "from 18:00", "18:00 onwards", "18:00+"
  const loneRe = new RegExp('^'+T+'(?:\\s*(?:(\\+)(?!\\s*\\d)|(?:[-–—]\\s*)?('+openEndAlt+')(?!\\p{L})))?\\s*','u');
  const u0 = ctx.unit[0];
  const ex = '17:00 – 01:00, 5 PM – 1 AM'+(u0 ? ', 17 '+u0+' – 01 '+u0 : '');
  const show = x => x[0]+(x[1] ? ':'+x[1] : '')+(x[2] ? ' '+x[2].toUpperCase() : '')+(x[3] ? ' '+x[3] : '');
  const bare = x => x[1] === undefined && !x[2] && !x[3];
  const conv = x => {
    const ap = x[2] ? (ctx.pm.has(x[2]) ? 'pm' : 'am') : null;
    let hh = +x[0]; const mm = x[1] === undefined ? 0 : +x[1];
    if (bare(x)){ if (u0) fail('time_unclear_unit', {shown: show(x), unit: u0}); fail('time_unclear', {shown: show(x)}); }
    if (mm > 59) fail('time_minutes', {shown: show(x)});
    if (ap){
      if (hh < 1 || hh > 12) fail('time_ampm_hour', {shown: show(x), hour: hh});
      hh = (hh % 12) + (ap === 'pm' ? 12 : 0);
    } else if (hh > 24 || (hh === 24 && mm > 0)) fail('time_24h_invalid', {shown: show(x)});
    return {t: pad(hh)+':'+pad(mm), ap: !!ap, neutral: !!x[4]}; // neutral: from a noon / midnight word
  };
  let firstSpan = true, apCount = 0, plainCount = 0, prefix = openStart; // prefix: an open-start word came right before this time
  while (true){
    if (!firstSpan){ const s = rest.match(sepRe); if (!s) break; rest = rest.slice(s[0].length); prefix = !!s[1]; }
    const m = rest.match(spanRe);
    if (!m){
      // a single time is only accepted as open-ended: a word before it, a word after it, or a "+"
      const lone = rest.match(loneRe);
      if (!lone) break;
      const x = [lone[1], lone[2], lone[3], lone[4], lone[5]];
      if (!(prefix || lone[6] || lone[7])) fail('time_alone', {shown: show(x), from: ctx.openStartWord});
      const a = conv(x);
      if (!a.neutral) a.ap ? apCount++ : plainCount++;
      spans.push(a.t+'+');
      notes.push({k:'note', id:'open_end', params:{time: a.t}});
      rest = rest.slice(lone[0].length); firstSpan = false; prefix = false;
      continue;
    }
    const A = [m[1],m[2],m[3],m[4],m[5]], B = [m[6],m[7],m[8],m[9],m[10]];
    // Shared time word within one range: "9 – 17 uur" -> both times get "uur"
    if (!A[3] && B[3] && bare(A)){ A[3] = B[3]; notes.push({k:'note', id:'unit_shared', params:{a: show(A), b: show(B)}}); }
    else if (A[3] && !B[3] && bare(B)){ B[3] = A[3]; notes.push({k:'note', id:'unit_shared', params:{a: show(A), b: show(B)}}); }
    const a = conv(A), b = conv(B);
    [a,b].forEach(t => { if (!t.neutral) t.ap ? apCount++ : plainCount++; });
    spans.push(a.t+'-'+b.t);
    rest = rest.slice(m[0].length); firstSpan = false;
  }
  if (apCount && plainCount) fail('time_mixed');
  const left = rest.trim();
  if (left){
    if (/^\d/.test(left)) fail('time_unreadable', {text: left, example: ex});
    fail('text_after_times', {text: left});
  }
  // Overnight span that starts in the morning is suspicious (e.g. 09:00-05:00 when 5 PM was meant)
  if (!apCount) spans.forEach(s => { const [a,b] = s.split('-');
    if (b < a && a < '12:00') notes.push({k:'warn', id:'overnight_suspicious', params:{start: a, end: b}}); });
  return spans;
}

