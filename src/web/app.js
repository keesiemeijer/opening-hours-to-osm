import { LANGS } from '../languages/index.js';
import { STRINGS, t, setMessageLanguage, getMessageLanguage } from '../messages/index.js';
import { buildLang } from '../parser/language.js';
import { analyze } from '../parser/analyze.js';
import { DAY_SEPARATORS } from '../parser/days.js';
import { TIME_SEPARATORS } from '../parser/times.js';
import { loadValidator, validatorState, validatorCtor } from './validator.js';

const $ = id => document.getElementById(id);
let current = 'en', lastValue = ''; // opening-hours language; the last complete result (what the Copy button copies)
const html = s => String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function outputText(a){ return a.errors ? (a.out ? a.out + '  ' + t('incomplete') : '') : a.out; }

// ---------- Page language: browser language by default, remembered in the browser ----------
const langName = c => { try { const n = new Intl.DisplayNames([c], {type:'language'}).of(c); return n.charAt(0).toLocaleUpperCase(c) + n.slice(1); } catch (e) { return c; } };
function initialPageLang(){
  let saved = null;
  try { saved = localStorage.getItem('ohp.pageLang'); } catch (e) {}
  if (saved && STRINGS[saved]) return saved;
  const prefs = typeof navigator !== 'undefined' ? (navigator.languages || [navigator.language]) : [];
  return prefs.filter(Boolean).map(l => l.toLowerCase().split('-')[0]).find(c => STRINGS[c]) || 'en';
}
function setPageLang(code, save){
  setMessageLanguage(code);
  const root = document.documentElement;
  if (root){ root.lang = code; root.dir = STRINGS[code]._dir || 'ltr'; }
  if (save){ try { localStorage.setItem('ohp.pageLang', code); } catch (e) {} }
  $('plang').value = code;
  const unreviewed = STRINGS[code]._reviewed !== true;
  $('trnotice').hidden = !unreviewed;
  $('trnotice').textContent = unreviewed ? t('translation_notice') : '';
  applyStatic(); renderRef(); render();
}


const rowHtml = l => {
  const shown = '<code>'+html(l.raw.replace(/\t/g,' ⇥ '))+'</code>';
  if (l.error) return '<tr><td>'+l.n+'</td><td>'+shown+'</td><td class="bad">'+html(t(l.error.id, l.error.params))+'</td></tr>';
  const nt = l.rule.notes.map(x => '<br><span class="'+(x.k === 'warn' ? 'warn">⚠ '+html(t('label_warning'))+' ' : 'note">ℹ ')+html(t(x.id, x.params))+'</span>').join('');
  return '<tr><td>'+l.n+'</td><td>'+shown+'</td><td><span class="ok"><code>'+html(l.rule.text)+'</code></span>'+nt+'</td></tr>';
};

// Result of the opening_hours.js check, as HTML
function validationHtml(out, errors, hasPh, closedWord){
  let v = '';
  if (!out) v = '';
  else if (!validatorCtor()) v = '<span class="warn">'+html(t(validatorState() === 'loading' ? 'validator_loading' : 'validator_not_loaded'))+'</span>';
  else {
    try {
      const oh = new (validatorCtor())(out, null, {tag_key: 'opening_hours'});
      // The generic "no PH specified" warning is expected: this tool doesn't handle public holidays.
      const w = (oh.getWarnings ? oh.getWarnings() : []).filter(m => !/no PH \(public holiday\)/.test(m));
      if (w.length) v = '<span class="warn">'+html(t('validator_warnings'))+'<br>'+w.map(html).join('<br>')+'</span>';
      else if (!errors) v = '<span class="ok">✓ '+html(t('valid_ok') + (hasPh ? '' : ' ' + t('ph_hint', {closed: closedWord})))+'</span>';
    } catch (e) { v = '<span class="bad">'+html(t('validator_rejected', {error: String(e)}))+'</span>'; }
  }
  return v;
}

// Link to the OSM evaluation tool with the result filled in (only for a complete result)
function updateCheckLink(out, errors){
  const check = $('check');
  if (out && !errors){
    const exp = encodeURIComponent(out).replace(/%3B/g,';').replace(/%2C/g,',').replace(/%3A/g,':');
    check.href = 'https://openingh.openstreetmap.de/evaluation_tool/?EXP='+exp;
    check.hidden = false;
  } else { check.hidden = true; check.removeAttribute('href'); }
}

function render(){
  const a = analyze($('input').value, buildLang(current));
  $('rows').innerHTML = a.lines.map(rowHtml).join('') || '<tr><td colspan="3">'+html(t('nothing_to_parse'))+'</td></tr>';
  $('output').textContent = outputText(a);
  $('validation').innerHTML = a.overlaps.map(w => '<div class="alert warn"><b>⚠ '+html(t('label_warning'))+'</b> '+html(t(w.id, w.params))+'</div>').join('') + validationHtml(a.out, a.errors, a.hasPh, LANGS[current].closed[0]);
  updateCheckLink(a.out, a.errors);
  lastValue = a.errors ? '' : a.out; // an incomplete result is never copied
  $('copy').disabled = !lastValue; $('copied').textContent = '';
}

// ---------- Static texts and the reference panel ----------
// Examples in the guide follow the opening-hours language (its day names, range word, closed word, time word).
function uiParams(lang = getMessageLanguage()){
  const L = LANGS[current], info = buildLang(current).info, u = L.unit;
  const code = x => '<code>'+html(x)+'</code>', codes = a => a.map(code).join(', ');
  const tt = id => html(t(id, {}, lang)), ab = i => info[i].abbr[0] || info[i].long;
  const list = (a, none) => a ? codes(a) : tt(none);
  return {
    ex1: code(info[0].long+' '+L.range[0]+' '+info[4].long), ex2: code(ab(0)+'-'+ab(4)), ex3: code([ab(0), ab(2), ab(4)].join(', ')),
    closedex: code(info[6].long+' '+L.closed[0]),
    openex: code(((L.openStart||[])[0] || 'from')+' 18:00')+', '+code('18:00+'),
    unitex: u ? code('17 '+u[0])+', '+code('17.00 '+u[0]) : tt('guide_unit_none'),
    sharedex: u ? code('9 – 17 '+u[0]) : tt('guide_shared_none'),
    alldayline: code(info[5].long+': '+((L.allday||[])[0] || '24/7')),
    alldayex: t('ref_allday_examples', {allday: codes(['24/7', ...(L.allday||[]).slice(0,3)]), everyday: list(L.everyday,'ref_none'),
      weekend: list(L.weekend,'ref_none'), weekdays: list(L.weekdays,'ref_none_spell')}, lang),
    phex: code(info[6].long+' '+L.list[0]+' '+(L.holidays||['PH'])[0]+': 12:00 – 17:00')+', '+code('PH: '+L.closed[0]), lang: html(L.name),
  };
}
function applyStatic(){
  if (!document.querySelectorAll) return;
  const P = uiParams();
  document.querySelectorAll('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  document.querySelectorAll('[data-i18n-html]').forEach(e => { e.innerHTML = t(e.dataset.i18nHtml, P); });
  document.title = t('title');
}

function renderRef(){
  const ctx = buildLang(current), L = LANGS[current], info = ctx.info, w = a => html(a.join(', '));
  $('days').innerHTML = info.map(d => '<tr><td><code>'+d.osm+'</code></td><td>'+html(d.long)+'</td><td>'+html(d.abbr.join(', '))+'</td></tr>').join('');
  const sep = a => '<code>'+html(a.join(' '))+'</code>';
  $('vocab').innerHTML = [
    t('ref_range', {words: w(L.range)}), ...(L.holidays ? [t('ref_holidays', {words: w(L.holidays)})] : []), ...(L.openStart ? [t('ref_open', {start: w(L.openStart), end: w(L.openEnd||[])})] : []), ...(L.timeRange ? [t('ref_timerange', {words: w(L.timeRange)})] : []), t('ref_list', {words: w(L.list)}), t('ref_symbols', {days: sep(DAY_SEPARATORS), times: sep(TIME_SEPARATORS)}),
    t('ref_closed', {words: w(L.closed)}), t('ref_ignored', {words: w(L.filler||[])}),
    ...(L.dayAliasNote ? [t('ref_aliases', {text: html(L.dayAliasNote)})] : []), ...(L.timeAliasNote ? [t('ref_timealiases', {text: html(L.timeAliasNote)})] : []), ...(L.daysuffix ? [t('ref_dayforms', {suffix: html(L.daysuffix[0]), ex1: html(info[0].long+L.daysuffix[0]), ex2: html(info[5].long+L.daysuffix[0])})] : []),
  ].join('<br>');
}

function setLang(code){
  current = code;
  $('input').placeholder = LANGS[code].sample; // multi-line example, shown while the box is empty
  applyStatic(); renderRef(); render();
}

function insertExample(){ $('input').value = LANGS[current].sample; render(); }
function clearInput(){ $('input').value = ''; render(); $('input').focus(); }

// Copies the last complete result. Clipboard API first; the old execCommand way as a fallback (some embedded pages block the API).
async function copyValue(){
  if (!lastValue) return;
  let ok = false;
  try { await navigator.clipboard.writeText(lastValue); ok = true; }
  catch (e) {
    try { const ta = document.createElement('textarea'); ta.value = lastValue; document.body.appendChild(ta); ta.select(); ok = document.execCommand('copy'); document.body.removeChild(ta); }
    catch (e2) { ok = false; }
  }
  $('copied').textContent = t(ok ? 'copied' : 'copy_failed');
}


// Fills the dropdowns and starts the page
export function init(){
  Object.keys(LANGS).forEach(c => { const o=document.createElement('option'); o.value=c; o.textContent=LANGS[c].name; $('lang').appendChild(o); });
  $('lang').addEventListener('change', e => setLang(e.target.value));
  loadValidator(render); // loads the checker in the background and redraws when it is ready
  $('input').addEventListener('input', render);
  $('example').addEventListener('click', insertExample);
  $('clear').addEventListener('click', clearInput);
  $('copy').addEventListener('click', copyValue);
  setLang('en');
  Object.keys(STRINGS).forEach(c => { const o = document.createElement('option'); o.value = c; o.textContent = langName(c); $('plang').appendChild(o); });
  $('plang').addEventListener('change', e => setPageLang(e.target.value, true));
  setPageLang(initialPageLang(), false);
}

export { html, outputText, validationHtml, initialPageLang, setPageLang, render, uiParams, applyStatic, renderRef, setLang, insertExample, clearInput, copyValue };
