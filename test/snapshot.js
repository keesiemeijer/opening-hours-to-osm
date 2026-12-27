// The visible result of a test case (English rendering unless another page language is given). Shared by the tests and `npm run case`.
import { analyze, buildLang, t } from '../src/index.js';

export function snapshot(c, lang = 'en'){
  const a = analyze(c.text, buildLang(c.lang)), T = m => t(m.id, m.params, lang);
  return {
    out: a.errors ? (a.out ? a.out + '  ' + t('incomplete', {}, lang) : '') : a.out,
    rows: a.lines.map(l => l.error ? 'ERR: ' + T(l.error)
      : l.rule.text + l.rule.notes.map(n => ' / ' + (n.k === 'warn' ? '⚠ ' + t('label_warning', {}, lang) + ' ' : 'ℹ ') + T(n)).join('')),
    warn: a.overlaps.map(T),
  };
}
