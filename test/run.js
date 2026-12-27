// Tests for the parser and the web page logic. Run:  npm test
// - test/cases.json: real-world lines with the expected result (English rendering). Add yours there:
//   append {"lang":"nl","text":"..."} WITHOUT "expect", run the tests, check the printed result, paste it in as "expect".
// - the rest of this file checks the message tables, the page language, the static page texts and the build.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { analyze, buildLang, LANGS, STRINGS, t, parse } from '../src/index.js';
import { setMessageLanguage } from '../src/messages/index.js';
import { build } from '../scripts/build.js';
import { DAY_SEPARATORS } from '../src/parser/days.js';
import * as validator from '../src/web/validator.js';
import { TIME_SEPARATORS } from '../src/parser/times.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
let failed = 0;
const problem = msg => { failed++; console.log('FAIL ' + msg); };
const eq = (a, b, what) => { if (a !== b) problem(what + ': expected ' + JSON.stringify(b) + ', got ' + JSON.stringify(a)); };

// ---------- 0. opening-hours language files: required settings (checked first, so a broken file gives a clear message) ----------
Object.entries(LANGS).forEach(([code, L]) => ['name', 'range', 'list', 'closed', 'extra', 'sample', 'openStart', 'openEnd', 'until', 'holidays'].forEach(k => { if (!(k in L)) problem('[language ' + code + '] missing setting "' + k + '"'); }));
Object.entries(LANGS).forEach(([code, L]) => { if (L.extra.length !== 7) problem('[language ' + code + '] "extra" needs 7 entries (Monday first)'); });

if (failed){ console.log('Fix the language files first.'); process.exit(1); }

// ---------- 1. cases ----------
function snapshot(c, lang = 'en'){
  const a = analyze(c.text, buildLang(c.lang)), T = m => t(m.id, m.params, lang);
  return {
    out: a.errors ? (a.out ? a.out + '  ' + t('incomplete', {}, lang) : '') : a.out,
    rows: a.lines.map(l => l.error ? 'ERR: ' + T(l.error)
      : l.rule.text + l.rule.notes.map(n => ' / ' + (n.k === 'warn' ? '⚠ ' + t('label_warning', {}, lang) + ' ' : 'ℹ ') + T(n)).join('')),
    warn: a.overlaps.map(T),
  };
}
const CASES = JSON.parse(read('test/cases.json'));
CASES.forEach((c, i) => {
  const actual = JSON.stringify(snapshot(c));
  if (!c.expect) return problem('#' + i + ' has no "expect" yet. Actual result: ' + actual);
  if (actual !== JSON.stringify(c.expect)){
    problem('#' + i + ' [' + c.lang + '] ' + JSON.stringify(c.text) + '\n  expected: ' + JSON.stringify(c.expect) + '\n  actual:   ' + actual);
  }
});

// ---------- 2. message tables ----------
const files = dir => fs.readdirSync(path.join(root, dir), { recursive: true }).filter(f => /\.(js|html)$/.test(f)).map(f => path.join(dir, f));
const sources = [...files('src/parser'), ...files('src/web')].map(read).join('\n');
const en = STRINGS.en, enIds = Object.keys(en).filter(k => !k.startsWith('_'));
const used = new Set();
for (const re of [/\bfail\(\s*'(\w+)'/g, /\bid:\s*'(\w+)'/g, /\bt\(\s*'(\w+)'/g, /data-i18n(?:-html)?="(\w+)"/g]) for (const m of sources.matchAll(re)) used.add(m[1]);
used.forEach(id => { if (!(id in en)) problem('message id "' + id + '" is used in the code but missing from the English table'); });
enIds.forEach(id => { if (!sources.includes("'" + id + "'") && !sources.includes('"' + id + '"')) problem('English message "' + id + '" is never used (orphan)'); });
enIds.forEach(id => {
  const forms = typeof en[id] === 'object' ? en[id] : { one: en[id] };
  if (typeof en[id] === 'object' && !en[id].other) problem('plural message "' + id + '" has no "other" form');
  Object.values(forms).forEach(s => { if ((s.match(/\{/g) || []).length !== (s.match(/\}/g) || []).length) problem('unbalanced braces in "' + id + '"'); });
});
const contexts = JSON.parse(read('docs/message-contexts.json'));
enIds.forEach(id => { if (!contexts[id]) problem('message "' + id + '" has no description in docs/message-contexts.json (used for the review sheet)'); });
Object.keys(contexts).forEach(k => { const base = k.replace(/ \((one|other)\)$/, ''); if (!enIds.includes(base)) problem('docs/message-contexts.json describes unknown message "' + k + '"'); });
const phs = s => [...String(s).matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',');
const tags = s => (String(s).match(/<\/?\w+[^>]*>/g) || []).sort().join('');
Object.keys(STRINGS).filter(l => l !== 'en').forEach(l => {
  enIds.forEach(id => {
    if (!(id in STRINGS[l])) return;
    const e = en[id], x = STRINGS[l][id];
    if (typeof e === 'object'){
      if (typeof x !== 'object' || !x.other) return problem('[' + l + '] "' + id + '" needs plural forms including "other"');
      Object.keys(x).forEach(f => { if (phs(x[f]) !== phs(e[f] || e.other)) problem('[' + l + '] placeholders of "' + id + '" (' + f + ') differ from English'); });
    } else {
      if (typeof x !== 'string' || phs(x) !== phs(e)) problem('[' + l + '] placeholders of "' + id + '" differ from English: {' + phs(x) + '} vs {' + phs(e) + '}');
      if (tags(x) !== tags(e)) problem('[' + l + '] markup of "' + id + '" differs from English');
    }
  });
  Object.keys(STRINGS[l]).filter(k => !k.startsWith('_') && !(k in en)).forEach(id => problem('[' + l + '] unknown message id "' + id + '"'));
  const missing = enIds.filter(id => !(id in STRINGS[l]));
  if (STRINGS[l]._reviewed === true && missing.length) problem('[' + l + '] is marked reviewed but misses: ' + missing.join(', '));
  if (STRINGS[l]._reviewed !== true && !('translation_notice' in STRINGS[l])) problem('[' + l + '] is unreviewed but has no translation_notice');
  if (missing.length) console.log('note: [' + l + '] ' + missing.length + ' messages missing (English fallback): ' + missing.join(', '));
});
eq(t('no_weekday', {}, 'xx'), en.no_weekday, 'fallback to English for an unknown language');
// every case rendered in every page language: no unresolved placeholders, no missing ids
Object.keys(STRINGS).forEach(l => CASES.forEach((c, i) => {
  const text = JSON.stringify(snapshot(c, l));
  if (/\{\w+\}|\[[a-z0-9]+_[a-z0-9_]+\]/.test(text)) problem('[' + l + '] #' + i + ' has an unresolved placeholder or missing message id: ' + text.slice(0, 200));
}));

// ---------- 3. the web page logic, with a tiny stand-in for the browser ----------
const indexHtml = read('src/web/index.html');
const textIds = [...indexHtml.matchAll(/data-i18n="(\w+)"/g)].map(m => m[1]), htmlIds = [...indexHtml.matchAll(/data-i18n-html="(\w+)"/g)].map(m => m[1]);
let els, statics;
const resetDom = () => {
  els = {};
  statics = { text: textIds.map(id => ({ dataset: { i18n: id }, textContent: '' })), html: htmlIds.map(id => ({ dataset: { i18nHtml: id }, innerHTML: '' })) };
  const el = id => els[id] || (els[id] = { value: '', placeholder: '', textContent: '', innerHTML: '', hidden: false, disabled: false, appendChild(){}, addEventListener(type, fn){ (this.handlers = this.handlers || {})[type] = fn; }, removeAttribute(){}, focus(){} });
  globalThis.document = { getElementById: el, createElement: () => ({}), querySelectorAll: sel => sel === '[data-i18n]' ? statics.text : statics.html, title: '' };
};
const setGlobal = (name, value) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
const mem = o => ({ getItem: k => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = v; } });
resetDom();
const app = await import('../src/web/app.js');

const picked = (nav, store) => { setGlobal('navigator', nav); setGlobal('localStorage', store); return app.initialPageLang(); };
eq(picked({ languages: ['nl-BE', 'en'] }, mem({})), 'nl', 'browser language nl-BE');
eq(picked({ languages: ['ja', 'fr-CA'] }, mem({})), 'fr', 'first supported browser language');
eq(picked({ languages: ['ja'] }, mem({})), 'en', 'unsupported browser language');
eq(picked({ languages: ['nl'] }, mem({ 'ohp.pageLang': 'de' })), 'de', 'saved choice wins over the browser');
eq(picked({ languages: ['nl'] }, mem({ 'ohp.pageLang': 'xx' })), 'nl', 'unknown saved choice is ignored');
eq(picked({ languages: ['de'] }, { getItem(){ throw new Error('blocked'); }, setItem(){ throw new Error('blocked'); } }), 'de', 'blocked storage');
eq(picked(undefined, undefined), 'en', 'no navigator and no storage');
{
  const store = {}; setGlobal('navigator', { languages: ['en'] }); setGlobal('localStorage', mem(store)); resetDom();
  app.setPageLang('en', false);
  eq(els.trnotice.hidden, true, 'no notice for English');
  app.setPageLang('es', true);
  eq(store['ohp.pageLang'], 'es', 'choice is saved');
  eq(els.trnotice.hidden, false, 'notice shown for an unreviewed translation');
  eq(els.trnotice.textContent, t('translation_notice', {}, 'es'), 'notice text is in the page language');
  els.input.value = 'Foo 10:00-12:00'; app.render();
  if (!els.rows.innerHTML.includes('Palabra desconocida')) problem('rows are not rendered in the page language');
  app.setPageLang('en', true);
  eq(els.trnotice.hidden, true, 'notice hidden again for English');
  if (!els.rows.innerHTML.includes('Unknown word')) problem('rows are not rendered in English after switching back');
}
// static texts (guide, labels, reference panel): every page language x every opening-hours language
[...textIds, ...htmlIds].forEach(id => { if (!(id in en)) problem('data-i18n id "' + id + '" is missing from the English table'); });
Object.keys(STRINGS).forEach(pl => Object.keys(LANGS).forEach(hl => {
  app.setLang(hl); app.setPageLang(pl, false);
  [...statics.text.map(e => e.textContent), ...statics.html.map(e => e.innerHTML), els.vocab.innerHTML, els.days.innerHTML].forEach(x => {
    if (!x || /\{\w+\}|\[[a-z0-9]+_[a-z0-9_]+\]/.test(x)) problem('[page ' + pl + ' / hours ' + hl + '] empty or unresolved static text: ' + String(x).slice(0, 120));
  });
  eq(document.title, STRINGS[pl].title, '[' + pl + '] document title');
}));
app.setLang('nl'); app.setPageLang('de', false);
if (!statics.html.find(e => e.dataset.i18nHtml === 'guide_closed').innerHTML.includes('<code>zondag gesloten</code>')) problem('guide example does not follow the opening-hours language');
app.setLang('en'); app.setPageLang('en', false); setMessageLanguage('en');

// copy / clear / insert-example buttons and the placeholder
{
  resetDom(); setGlobal('navigator', { languages: ['en'] }); setGlobal('localStorage', mem({}));
  app.setLang('en'); app.setPageLang('en', false);
  eq(els.input.placeholder, LANGS.en.sample, 'placeholder is the 2-line example');
  eq(els.copy.disabled, true, 'copy is disabled while there is no result');
  els.input.value = 'Monday to Friday 09:00-17:00\nSaturday 10:00-14:00'; app.render();
  eq(els.copy.disabled, false, 'copy is enabled for a complete result');
  let copied = null; setGlobal('navigator', { clipboard: { writeText: async v => { copied = v; } } });
  await app.copyValue();
  eq(copied, 'Mo-Fr 09:00-17:00; Sa 10:00-14:00', 'copied value'); eq(els.copied.textContent, t('copied'), 'confirmation shown');
  els.input.value = 'Monday 09:00-17:00\nFoo 10:00-12:00'; app.render();
  eq(els.copy.disabled, true, 'copy is disabled when a line has an error (the result is incomplete)');
  setGlobal('navigator', { clipboard: { writeText: async () => { throw new Error('denied'); } } });
  els.input.value = 'Monday 09:00-17:00'; app.render(); await app.copyValue();
  eq(els.copied.textContent, t('copy_failed'), 'a failed copy is reported');
  app.render(); eq(els.copied.textContent, '', 'message is cleared when the result changes');
  app.insertExample(); eq(els.input.value, LANGS.en.sample, 'insert example'); eq(els.output.textContent, 'Mo-Fr 09:00-17:00; Sa 10:00-14:00', 'example result');
  app.clearInput(); eq(els.input.value, '', 'clear empties the box'); eq(els.output.textContent, '', 'clear empties the result'); eq(els.copy.disabled, true, 'copy disabled after clear');
  app.setLang('nl'); eq(els.input.placeholder, LANGS.nl.sample, 'placeholder follows the opening-hours language');
  app.setLang('en'); setGlobal('navigator', { languages: ['en'] });
}
// every language's example: 2 lines, fully parsed
Object.entries(LANGS).forEach(([code, L]) => {
  const r = parse(L.sample, { language: code });
  eq(r.value, 'Mo-Fr 09:00-17:00; Sa 10:00-14:00', '[' + code + '] example result'); eq(r.lines.length, 2, '[' + code + '] example has 2 lines');
});

// the checker (opening_hours.js): loading, and what the page shows for each outcome
{
  const silent = console.warn; console.warn = () => {};
  const ohStub = class { constructor(v){ if (/BAD/.test(v)) throw 'bad value'; } getWarnings(){ return globalThis.__warnings || []; } };
  delete globalThis.opening_hours;
  // all addresses fail -> failed; the second address works -> ready; a script that loads but provides nothing -> failed
  let changes = 0; await validator.loadValidator(() => changes++, ['u1', 'u2'], async () => { throw new Error('404'); });
  eq(validator.validatorState(), 'failed', 'checker: all addresses fail'); eq(changes, 1, 'checker: the page is told once');
  await validator.loadValidator(() => {}, ['u1', 'u2'], async () => {});
  eq(validator.validatorState(), 'failed', 'checker: loaded script without opening_hours');
  const tried = []; await validator.loadValidator(() => {}, ['u1', 'u2'], async u => { tried.push(u); if (u === 'u1') throw new Error('404'); globalThis.opening_hours = ohStub; });
  eq(validator.validatorState(), 'ready', 'checker: second address works'); eq(tried.join(), 'u1,u2', 'checker: addresses tried in order');
  // what the page shows
  const v = (out, errors = 0, hasPh = true) => app.validationHtml(out, errors, hasPh, 'closed');
  if (!v('Mo 09:00-17:00').includes('✓')) problem('checker ready: valid result should show the check mark');
  if (v('Mo 09:00-17:00', 0, true).includes('PH: closed')) problem('no hint about public holidays when the text has a PH line');
  if (!v('Mo 09:00-17:00', 0, false).includes('PH: closed')) problem('hint about public holidays (with the closed word) when the text has none');
  globalThis.__warnings = ['There was no PH (public holiday) specified. etc', 'Another real warning'];
  const w = v('Mo 09:00-17:00'); if (!w.includes('Another real warning') || w.includes('no PH')) problem('checker: warnings are shown, the generic holiday one is hidden: ' + w);
  delete globalThis.__warnings;
  if (!v('BAD').includes('bad value')) problem('checker: a rejected value is reported');
  eq(v(''), '', 'checker: nothing to show without a result');
  delete globalThis.opening_hours; await validator.loadValidator(() => {}, ['u1'], async () => { throw new Error('x'); });
  if (!v('Mo 09:00-17:00').includes(t('validator_not_loaded'))) problem('checker failed: the page says it could not be loaded');
  console.warn = silent;
}

// ---------- 4. the library API ----------
{
  const r = parse('Monday to Friday 09:00-17:00\nSaturday 10:00-14:00');
  eq(r.value, 'Mo-Fr 09:00-17:00; Sa 10:00-14:00', 'parse(): value'); eq(r.complete, true, 'parse(): complete');
  const d = parse('Maandag 9 - 17', { language: 'nl', messageLanguage: 'nl' });
  eq(d.complete, false, 'parse(): incomplete'); eq(d.lines[0].errorId, 'time_unclear_unit', 'parse(): error id');
  if (!d.lines[0].error.includes('onduidelijk')) problem('parse(): messageLanguage is not used');
  const ph = parse('Mon-Fri 09:00-17:00\nPublic holidays: closed');
  eq(ph.value, 'Mo-Fr 09:00-17:00; PH off', 'parse(): public holidays'); eq(ph.hasPublicHolidays, true, 'parse(): hasPublicHolidays');
  eq(parse('Mon-Fri 09:00-17:00').hasPublicHolidays, false, 'parse(): no public holidays in the text');
  try { parse('x', { language: 'xx' }); problem('parse(): unknown language should throw'); } catch (e) { /* expected */ }
}

// separators: exactly the sets the guide and the panel show (they read the same constants)
DAY_SEPARATORS.forEach(s => eq(parse('Mo' + s + 'Tu 09:00-17:00').value, 'Mo,Tu 09:00-17:00', 'day separator ' + s));
TIME_SEPARATORS.forEach(s => eq(parse('Mo 09:00-12:00 ' + s + ' 13:00-17:00').value, 'Mo 09:00-12:00,13:00-17:00', 'time separator ' + s));
eq(parse('Mo/Tu 09:00-17:00').lines[0].errorId, 'slash_between_days', 'a slash between days is refused');
eq(DAY_SEPARATORS.includes('/'), false, 'the slash must not be a day separator');

// the same constructs in every language (test/parity.json): a language either supports a construct or is listed as an exception
{
  const P = JSON.parse(read('test/parity.json'));
  for (const c of P.constructs) for (const code of Object.keys(LANGS)){
    const exception = (c.exceptions || []).includes(code), text = c.texts[code];
    if (!text){ if (!exception) problem('[' + code + '] "' + c.id + '" has no text and is not listed as an exception'); continue; }
    const a = analyze(text, buildLang(code), 'none'), l = a.lines[0];
    const ok = c.expectError ? !!(l.error && l.error.id === c.expectError) : (!l.error && a.out === c.expect);
    if (!ok && !exception) problem('[' + code + '] "' + c.id + '" does not work: ' + JSON.stringify(text) + ' gave ' + (l.error ? 'error ' + l.error.id : a.out) + ', expected ' + (c.expectError || c.expect));
    if (ok && exception) problem('[' + code + '] "' + c.id + '" is listed as an exception but works: remove it from the exceptions');
  }
  for (const c of P.constructs) for (const code of (c.exceptions || [])) if (!(code in LANGS)) problem('exception for unknown language ' + code);
  for (const c of P.everyLanguage) for (const code of Object.keys(LANGS)) eq(analyze(c.text, buildLang(code), 'none').out, c.expect, '[' + code + '] ' + c.id);
}

// every complete result is also checked by the real opening_hours.js (a dev dependency): a result it rejects is a bug here.
// Its warnings are only listed: some of them are known to be unreliable (docs/public-holidays-checker-warning.md).
{
  let OH = null;
  try { OH = (await import('opening_hours')).default; } catch (e) { /* not installed */ }
  if (!OH) console.log('note: opening_hours is not installed: the check with the real library is skipped (run npm install)');
  else {
    let checked = 0; const warned = [];
    for (const c of CASES){
      const a = analyze(c.text, buildLang(c.lang));
      if (a.errors || !a.out) continue;
      checked++;
      try {
        const w = new OH(a.out, null, {tag_key: 'opening_hours'}).getWarnings().filter(m => !/no PH \(public holiday\)/.test(m));
        if (w.length) warned.push(a.out + '   <- ' + w[0].split('\n')[0]);
      } catch (e) { problem('opening_hours.js rejects the result of ' + JSON.stringify(c.text) + ': ' + a.out + ' (' + String(e).split('\n')[0] + ')'); }
    }
    console.log('note: ' + checked + ' results checked with opening_hours.js, ' + warned.length + ' with warnings' + (warned.length ? ':\n  ' + [...new Set(warned)].join('\n  ') : ''));
  }
}

// ---------- 5. the build: the single-file page must start and render ----------
{
  resetDom();
  const bundle = build().match(/<script>([\s\S]*?)<\/script>/)[1];
  const ctx = { document: globalThis.document, Intl, console: { warn(){}, log(){} } };
  vm.createContext(ctx); vm.runInContext(bundle, ctx);
  eq(els.input.placeholder, LANGS.en.sample, 'built page: placeholder');
  els.example.handlers.click(); eq(els.output.textContent, 'Mo-Fr 09:00-17:00; Sa 10:00-14:00', 'built page: insert example');
  eq(els.copy.disabled, false, 'built page: copy enabled'); els.clear.handlers.click(); eq(els.output.textContent, '', 'built page: clear');
}

console.log((failed ? 'FAILED: ' + failed + ' problem(s). ' : '') + CASES.length + ' cases checked');
process.exit(failed ? 1 : 0);
