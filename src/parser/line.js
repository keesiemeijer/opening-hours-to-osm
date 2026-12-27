import { fail } from '../messages/index.js';
import { scanDays, splitAllDay, takeClosed, dropDashSeparator, dropListSeparator, readDayList, allDays } from './days.js';
import { readSpans } from './times.js';

// One line -> {osm, used, spill, notes, spans}. The days are read before the times, so the leftmost problem is reported first.
export function parseLine(raw, ctx){
  // rewrite rules first (e.g. Portuguese "2ª" -> "segunda"), so that digits in day names don't look like the start of the times
  const line = ctx.rewrite.reduce((s, [re, to]) => s.replace(re, to), ctx.n(raw.replace(/[\u00a0\t]+/g,' '))), notes = [];
  const {allday, work} = splitAllDay(line, ctx);
  const first = allday ? -1 : line.search(/\d/);
  const toks = scanDays(first < 0 ? work : line.slice(0, first), ctx);
  // a word like "from" / "ab" right before the times marks an open-ended time ("from 18:00"); it is not a day
  const openStart = toks.length > 0 && toks[toks.length - 1].t === 'openstart';
  for (let i = toks.length - 1; i >= 0; i--) if (toks[i].t === 'openstart') toks.splice(i, 1);
  const closed = takeClosed(toks);
  dropDashSeparator(toks, notes);
  if (first >= 0 || allday) dropListSeparator(toks); // "Segunda a sexta, das 9h às 18h" / "Todos os dias, 24 horas"

  let spans = null; // null = closed
  if (allday){
    if (closed) fail('closed_and_allday');
    spans = ['00:00-24:00'];
    notes.push({k:'note', id:'allday_read', params:{phrase: ctx.alldayLabel.get(allday) || allday}});
    if (allday === '24/7' && !toks.length) toks.push(...allDays());
  } else if (first < 0){
    if (!closed) fail('no_times_no_closed');
  } else if (closed) fail('closed_and_times');

  const {items, used, ph} = readDayList(toks, ctx, notes);
  if (!allday && first >= 0) spans = readSpans(line.slice(first), ctx, notes, openStart);
  // an open end ("18:00+") may run past midnight too: opening_hours.js treats it like a wrapping time
  const wraps = !!spans && items.length > 0 && spans.some(s => s.endsWith('+') || (([a,b]) => b < a)(s.split('-')));
  // the weekday part and, separately, the public holiday part: "Sonn- und Feiertage: 12-17" -> "Su 12:00-17:00" + "PH 12:00-17:00"
  const days = items.length ? items.join(',')+' '+(spans ? spans.join(',') : 'off') : '';
  const phText = ph ? 'PH '+(spans ? spans.join(',') : 'off') : '';
  return {osm: days, used, spill: wraps ? [...new Set(used)].map(k => (k+1)%7) : [], notes, spans: spans || [],
          ph: ph ? {spans} : null, text: [days, phText].filter(Boolean).join('; ')};
}

