// Public API of the parser (no browser code in here).
export { analyze } from './parser/analyze.js';
export { parseLine } from './parser/line.js';
export { buildLang } from './parser/language.js';
export { LANGS } from './languages/index.js';
export { STRINGS, t, MsgError } from './messages/index.js';

import { analyze } from './parser/analyze.js';
import { buildLang } from './parser/language.js';
import { LANGS } from './languages/index.js';
import { STRINGS, t } from './messages/index.js';

/**
 * Parse opening hours text, one rule per line.
 *
 * @param {string} text  the opening hours as copied from a website
 * @param {object} [options]
 * @param {string} [options.language='en']          language of the opening hours (see LANGS), e.g. 'nl'
 * @param {string} [options.messageLanguage='en']   language of the messages in the result (see STRINGS)
 * @returns {{value: string, complete: boolean, lines: object[], overlaps: string[], hasPublicHolidays: boolean}}
 *   value: the OSM opening_hours value; complete: false when some lines could not be parsed;
 *   lines: one entry per non-empty line: {line, text, osm, notes:[{type, message}]} or {line, text, error, errorId};
 *   overlaps: warnings about days that appear on more than one line
 */
export function parse(text, { language = 'en', messageLanguage = 'en' } = {}){
  if (!LANGS[language]) throw new Error(`Unknown opening-hours language "${language}". Available: ${Object.keys(LANGS).join(', ')}`);
  if (!STRINGS[messageLanguage]) throw new Error(`Unknown message language "${messageLanguage}". Available: ${Object.keys(STRINGS).join(', ')}`);
  const a = analyze(text, buildLang(language)), msg = m => t(m.id, m.params, messageLanguage);
  return {
    value: a.out,
    complete: a.errors === 0,
    lines: a.lines.map(l => l.error
      ? {line: l.n, text: l.raw, error: msg(l.error), errorId: l.error.id}
      : {line: l.n, text: l.raw, osm: l.rule.text, notes: l.rule.notes.map(n => ({type: n.k, message: msg(n)}))}),
    overlaps: a.overlaps.map(msg),
    hasPublicHolidays: a.hasPh,
  };
}
