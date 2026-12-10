import { MsgError } from '../messages/index.js';
import { parseLine } from './line.js';

// "," (additional rule) when an earlier rule's overnight hours run into a day this rule covers; "off" rules always use ";".
// Public holidays are chosen by the user (phMode), never read from the text.
export function joinRules(rules, phMode){
  const kept = rules.filter(r => !r.skip);
  let out = '', phNote = null; const spillSoFar = new Set();
  kept.forEach((r, i) => {
    if (i === 0) out = r.osm;
    else out += (!r.osm.endsWith(' off') && r.used.some(k => spillSoFar.has(k)) ? ', ' : '; ') + r.osm;
    r.spill.forEach(k => spillSoFar.add(k));
  });
  if (out && phMode === 'closed'){
    if (kept.some(r => r.spill.length)){
      // "PH off" alone would also close the morning hours that belong to the night before, so limit it to the opening hours
      out += '; PH '+[...new Set(kept.flatMap(r => r.spans))].join(',')+' off';
      phNote = {id:'ph_note_overnight'};
    } else out += '; PH off';
  }
  return {out, phNote};
}

// Days that appear on more than one line: the later line replaces the earlier one, which may not be intended
export function overlapWarnings(seen, ctx){
  const groups = {};
  Object.keys(seen).forEach(k => { const u = [...new Set(seen[k])]; if (u.length > 1) (groups[u.join(',')] = groups[u.join(',')] || []).push(ctx.info[k].long); });
  return Object.entries(groups).map(([ls, days]) => ({id:'overlap', params:{n: days.length, days, lines: ls.split(',').map(Number)}}));
}

// All lines -> everything the page shows. No DOM access, so it can be tested directly.
export function analyze(text, ctx, phMode){
  const lines = [], rules = [], seen = {}, spillAll = new Set(), usedAll = new Set();
  text.split(/\r?\n/).forEach((raw, idx) => {
    if (!raw.trim()) return;
    try {
      const r = parseLine(raw, ctx);
      // A closed day right after an overnight rule: "off" would also close the spill-over hours, and unmentioned days are closed anyway
      if (r.osm.endsWith(' off') && r.used.some(k => spillAll.has(k)) && !r.used.some(k => usedAll.has(k))){
        r.skip = true;
        r.notes.push({k:'note', id:'off_left_out'});
      }
      r.used.forEach(k => usedAll.add(k)); r.spill.forEach(k => spillAll.add(k));
      rules.push(r);
      r.used.forEach(k => { (seen[k] = seen[k] || []).push(idx+1); });
      lines.push({n: idx+1, raw, rule: r});
    } catch (e) {
      lines.push({n: idx+1, raw, error: e instanceof MsgError ? {id: e.id, params: e.params}
        : {id:'internal_error', params:{detail: String(e && e.message || e)}}});
    }
  });
  const {out, phNote} = joinRules(rules, phMode);
  return {lines, out, phNote, errors: lines.filter(l => l.error).length, overlaps: overlapWarnings(seen, ctx)};
}

