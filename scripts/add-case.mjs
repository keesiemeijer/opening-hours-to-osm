// Try a line from a website and, with --save, keep it as a test case in test/cases.json.
//
//   npm run case -- nl "Maandag t/m vrijdag: 9:00 - 17:00 uur"
//   npm run case -- pt "Segunda a sexta: 9h às 18h\nSábado: 9h às 13h" --save     (\n = new line)
//   npm run case -- de - --save < lines.txt                                         (text from standard input)
//
// Check the printed result against what the website means before you save it: the saved result becomes the expectation.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyze, buildLang, LANGS, t } from '../src/index.js';
import { snapshot } from '../test/snapshot.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2), save = args.includes('--save'), [lang, textArg] = args.filter(a => a !== '--save');
if (!lang || textArg === undefined || !LANGS[lang]){
  console.log('Usage: npm run case -- <language> "<text, \\n for a new line>" [--save]\n       npm run case -- <language> - [--save] < file\nLanguages: ' + Object.keys(LANGS).join(', '));
  process.exit(1);
}
const text = (textArg === '-' ? fs.readFileSync(0, 'utf8').replace(/\r?\n$/, '') : textArg).replace(/\\n/g, '\n').replace(/\\t/g, '\t');

const a = analyze(text, buildLang(lang));
for (const l of a.lines){
  console.log(`${l.n}. ${l.raw}`);
  if (l.error) console.log('   ✗ ' + t(l.error.id, l.error.params));
  else { console.log('   → ' + l.rule.text); for (const n of l.rule.notes) console.log('   ' + (n.k === 'warn' ? '⚠' : 'ℹ') + ' ' + t(n.id, n.params)); }
}
a.overlaps.forEach(o => console.log('⚠ ' + t(o.id, o.params)));
console.log('\nResult: ' + (a.out || '(nothing)') + (a.errors ? '   (incomplete: ' + a.errors + ' line(s) with an error)' : ''));
if (a.out && !a.errors){
  try {
    const OH = (await import('opening_hours')).default;
    const w = new OH(a.out, null, {tag_key: 'opening_hours'}).getWarnings().filter(m => !/no PH \(public holiday\)/.test(m));
    console.log('opening_hours.js: ' + (w.length ? 'warns: ' + w.map(m => m.split('\n')[0]).join(' | ') : 'valid, no warnings'));
  } catch (e) { console.log('opening_hours.js: ' + (e.code === 'ERR_MODULE_NOT_FOUND' ? 'not installed (npm install)' : 'REJECTS this: ' + String(e).split('\n')[0])); }
}

const file = path.join(root, 'test/cases.json'), cases = JSON.parse(fs.readFileSync(file, 'utf8'));
const exists = cases.some(c => c.lang === lang && c.text === text);
if (exists) console.log('\nAlready in test/cases.json.');
else if (!save) console.log('\nNot saved. Add --save to keep it as a test case.');
else {
  cases.push({lang, text, expect: snapshot({lang, text})});
  fs.writeFileSync(file, '[\n' + cases.map(c => JSON.stringify(c)).join(',\n') + '\n]\n');
  console.log('\nSaved as test case #' + (cases.length - 1) + ' in test/cases.json.');
}
