import { fail } from '../messages/index.js';
import { esc, pad } from './text.js';

// Separators between the time intervals of one rule (a slash is fine here: it can only mean "and")
export const TIME_SEPARATORS = [',', '&', ';', '/', '+'];

const alt = words => words.length ? words.map(esc).join('|') : '(?!)'; // alternation of escaped words; matches nothing when empty

// The regular expressions for the time part of a line.
function timePatterns(ctx){
  const L = ctx.L;
  const rangeAlt = [...ctx.range.map(esc), ...ctx.timeRange.map(esc), '[-–—]'].join('|');
  const listAlt = [...ctx.list.map(esc), '['+TIME_SEPARATORS.map(esc).join('')+']'].join('|');
  const fillerWords = '(?:(?:'+alt(ctx.filler)+')(?!\\p{L})\\s*)*'; // ignored words: "hasta las 17:00", "alle ore 18"
  // One time: 17:00, 17.00, 17h30, 9h30min, 5 pm, 17 uur. The last group marks a time that came from a noon / midnight word.
  const T = '(\\d{1,2})(?:[:.'+(L.msep||'')+'](\\d{2})(?:\\s*(?:'+alt(ctx.minWords)+')(?!\\p{L}))?)?(?:\\s*('+ctx.apAlt+')(?!\\p{L}))?(?:\\s*('+alt(ctx.unit)+')(?!\\p{L}))?(\\u2060)?';
  return {
    // a range: 9:00 – 17:00 (the second time may follow an ignored word)
    spanRe: new RegExp('^'+T+'\\s*(?:'+rangeAlt+')\\s*'+fillerWords+T+'(?:\\s*(?:'+alt(ctx.trail)+')(?!\\p{L}))?\\s*','u'),
    // between two intervals: separator, ignored words, optionally an open-start word ("and from 14:00")
    sepRe: new RegExp('^\\s*(?:'+listAlt+')\\s*'+fillerWords.replace(/\*$/,'?')+'(?:('+alt(ctx.openStart)+')(?!\\p{L})\\s*)?(?=\\d)','u'),
    // a single time, open-ended: "from 18:00", "18:00 onwards", "18:00+"
    loneRe: new RegExp('^'+T+'(?:\\s*(?:(\\+)(?!\\s*\\d)|(?:[-–—]\\s*)?('+alt(ctx.openEnd)+')(?!\\p{L})))?\\s*','u'),
  };
}

// Reading one time from its regex groups [hour, minutes, am/pm, time word, neutral]
function timeReader(ctx){
  const u0 = ctx.unit[0];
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
  return {show, bare, conv, example: '17:00 – 01:00, 5 PM – 1 AM'+(u0 ? ', 17 '+u0+' – 01 '+u0 : '')};
}

// "9:00 – 17:00" -> "09:00-17:00"
function rangeSpan(m, R, notes, count){
  const A = [m[1],m[2],m[3],m[4],m[5]], B = [m[6],m[7],m[8],m[9],m[10]];
  // Shared time word within one range: "9 – 17 uur" -> both times get "uur"
  if (!A[3] && B[3] && R.bare(A)){ A[3] = B[3]; notes.push({k:'note', id:'unit_shared', params:{a: R.show(A), b: R.show(B)}}); }
  else if (A[3] && !B[3] && R.bare(B)){ B[3] = A[3]; notes.push({k:'note', id:'unit_shared', params:{a: R.show(A), b: R.show(B)}}); }
  const a = R.conv(A), b = R.conv(B);
  count(a); count(b);
  return a.t+'-'+b.t;
}

// "from 18:00" -> "18:00+". A single time is only accepted as open-ended: a word before it, a word after it, or a "+".
function openSpan(m, R, notes, count, marked, from){
  const x = [m[1],m[2],m[3],m[4],m[5]];
  if (!(marked || m[6] || m[7])) fail('time_alone', {shown: R.show(x), from});
  const a = R.conv(x);
  count(a);
  notes.push({k:'note', id:'open_end', params:{time: a.t}});
  return a.t+'+';
}

// Time part -> list of "HH:MM-HH:MM" spans. Throws a specific error when something can't be read.
export function readSpans(rest, ctx, notes, openStart = false){
  const {spanRe, sepRe, loneRe} = timePatterns(ctx), R = timeReader(ctx);
  const spans = [], n = {ap: 0, plain: 0};
  const count = t => { if (!t.neutral) t.ap ? n.ap++ : n.plain++; };
  let first = true, marked = openStart; // marked: an open-start word came right before this time
  while (true){
    if (!first){ const s = rest.match(sepRe); if (!s) break; rest = rest.slice(s[0].length); marked = !!s[1]; }
    const range = rest.match(spanRe), single = range ? null : rest.match(loneRe);
    if (!range && !single) break;
    spans.push(range ? rangeSpan(range, R, notes, count) : openSpan(single, R, notes, count, marked, ctx.openStartWord));
    rest = rest.slice((range || single)[0].length); first = false; marked = false;
  }
  if (n.ap && n.plain) fail('time_mixed');
  const left = rest.trim();
  if (left){
    if (/^\d/.test(left)) fail('time_unreadable', {text: left, example: R.example});
    fail('text_after_times', {text: left});
  }
  // Overnight span that starts in the morning is suspicious (e.g. 09:00-05:00 when 5 PM was meant)
  if (!n.ap) spans.forEach(s => { const [a,b] = s.split('-');
    if (b < a && a < '12:00') notes.push({k:'warn', id:'overnight_suspicious', params:{start: a, end: b}}); });
  return spans;
}
