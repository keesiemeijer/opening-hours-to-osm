import { MsgError } from '../messages/index.js';
import { parseLine } from './line.js';

// Weekday rules in the order of the text: "," (additional rule) when an earlier rule's overnight hours run into a day this rule covers;
// "off" rules always use ";". Public holiday rules (PH) always come last, so that they replace the weekday hours on those days.
export function joinRules(rules, phLines = []){
  const kept = rules.filter(r => !r.skip);
  let out = ''; const spillSoFar = new Set();
  kept.forEach((r, i) => {
    if (i === 0) out = r.osm;
    else out += (!r.osm.endsWith(' off') && r.used.some(k => spillSoFar.has(k)) ? ', ' : '; ') + r.osm;
    r.spill.forEach(k => spillSoFar.add(k));
  });
  const anySpill = kept.some(r => r.spill.length);
  phLines.forEach(({rule}) => {
    // "PH off" alone would also close the morning hours that belong to the night before, so limit it to the opening hours
    const part = rule.ph.spans ? 'PH ' + rule.ph.spans.join(',')
      : (anySpill ? 'PH ' + [...new Set(kept.flatMap(r => r.spans))].join(',') + ' off' : 'PH off');
    out += (out ? '; ' : '') + part;
  });
  return out;
}

// Days that appear on more than one line: the later line replaces the earlier one, which may not be intended
export function overlapWarnings(seen, ctx){
  const groups = {};
  Object.keys(seen).forEach(k => { const u = [...new Set(seen[k])]; if (u.length > 1) (groups[u.join(',')] = groups[u.join(',')] || []).push(ctx.info[k].long); });
  return Object.entries(groups).map(([ls, days]) => ({id:'overlap', params:{n: days.length, days, lines: ls.split(',').map(Number)}}));
}

// All lines -> everything the page shows. No DOM access, so it can be tested directly.
export function analyze(text, ctx){
  const lines = [], rules = [], phLines = [], seen = {}, spillAll = new Set(), usedAll = new Set();
  text.split(/\r?\n/).forEach((raw, idx) => {
    if (!raw.trim()) return;
    try {
      const r = parseLine(raw, ctx);
      if (r.osm){
        // A closed day right after an overnight rule: "off" would also close the spill-over hours, and unmentioned days are closed anyway
        if (r.osm.endsWith(' off') && r.used.some(k => spillAll.has(k)) && !r.used.some(k => usedAll.has(k))){
          r.skip = true;
          r.notes.push({k:'note', id:'off_left_out'});
        }
        r.used.forEach(k => usedAll.add(k)); r.spill.forEach(k => spillAll.add(k));
        rules.push(r);
        r.used.forEach(k => { (seen[k] = seen[k] || []).push(idx+1); });
      }
      const line = {n: idx+1, raw, rule: r};
      lines.push(line);
      if (r.ph) phLines.push(line);
    } catch (e) {
      lines.push({n: idx+1, raw, error: e instanceof MsgError ? {id: e.id, params: e.params}
        : {id:'internal_error', params:{detail: String(e && e.message || e)}}});
    }
  });
  // notes that need the whole text
  const lastWeekdayLine = Math.max(0, ...lines.filter(l => l.rule && l.rule.osm).map(l => l.n));
  const overnightBefore = rules.some(r => !r.skip && r.spill.length);
  phLines.forEach(l => {
    l.rule.notes.push({k:'note', id:'ph_found'});
    if (l.n < lastWeekdayLine) l.rule.notes.push({k:'note', id:'ph_reordered'});
    if (overnightBefore) l.rule.notes.push({k:'note', id: l.rule.ph.spans ? 'ph_overnight' : 'ph_note_overnight'});
  });
  const overlaps = overlapWarnings(seen, ctx);
  if (phLines.length > 1) overlaps.push({id:'overlap_ph', params:{lines: phLines.map(l => l.n)}});
  return {lines, out: joinRules(rules, phLines), errors: lines.filter(l => l.error).length, overlaps, hasPh: phLines.length > 0};
}
