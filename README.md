# opening-hours-to-osm

Turns opening hours copied from websites, in several languages, into an OpenStreetMap
[`opening_hours`](https://wiki.openstreetmap.org/wiki/Key:opening_hours) value.

```
Maandag t/m donderdag   17:00 – 01:00        Mo-Th 17:00-01:00, Fr 12:00-03:00, Sa 12:00-03:00, Su 12:00-01:00
Vrijdag                 12:00 – 03:00   →
...
```

One rule (days + times) per line. Nothing is guessed: a line that cannot be understood gets an
explanation of what could not be parsed. Opening-hours languages: English, Dutch, German, Spanish, French, Portuguese.
The website has its own page language (same six languages).

> **Translations are not reviewed by native speakers yet.** The page shows a notice for them.

## Use as a library (Node 20+)

```js
import { parse } from './src/index.js';

const r = parse('Montag bis Freitag: 08:00 Uhr bis 18:00 Uhr\nSamstag geschlossen', {
  language: 'de',               // language of the opening hours
  messageLanguage: 'en',        // language of the messages in the result
});
r.value      // "Mo-Fr 08:00-18:00; Sa off"
r.complete   // false when some lines could not be parsed
r.lines      // per line: { line, text, osm, notes } or { line, text, error, errorId }
r.hasPublicHolidays  // true when the text has a public holiday line
r.overlaps   // warnings about days that appear on more than one line
```

The parser has no browser code. `analyze()` returns the same data as structured ids and parameters
(`{id, params}`), if you want to render the messages yourself.

## The website

```
npm run build        # writes dist/index.html: one self-contained file
```

Publishing (branch `gh-pages` holds only the built page as `index.html`):

```
git worktree add ../opening-hours-to-osm-pages gh-pages
cp dist/index.html ../opening-hours-to-osm-pages/index.html
cd ../opening-hours-to-osm-pages && git add index.html && git commit -m "Update page" && git push
```

The page loads [opening_hours.js](https://github.com/opening-hours/opening_hours.js), the OSM project's own checker, in
the background to validate the result. Its browser bundle is not in the npm package, so it is loaded from the project's
own server (`openingh.openstreetmap.de`, see `src/web/validator.js`). Pages that only allow scripts from a few hosts
(for example the Claude preview) block it; the page then says the result was not checked and still works.

## Development

```
npm test
```

No dependencies to install. The tests run the real modules, check every message table, and build the page.

| Folder | What it holds |
|---|---|
| `src/parser/` | The parser (no browser code): `language.js` (vocabulary per language), `days.js`, `times.js`, `line.js` (one line), `analyze.js` (all lines, joining, public holidays) |
| `src/languages/` | One file per **opening-hours language** (day names come from `Intl`; the file lists the words) |
| `src/messages/` | One file per **page language**: every text the page shows, with ids. English is complete and is the fallback |
| `src/web/` | The page: `index.html` (markup + styles), `app.js`, `main.js` |
| `test/cases.json` | Real-world lines with the expected result. The most valuable thing to contribute |
| `test/parity.json` | The same ~20 constructs in every language (ranges, "and", closed, noon, open end, ...). A language must support each one or be listed as an exception with a reason |
| `scripts/build.js` | Bundles the page into one file (plain Node) |

### Add test cases
Append `{"lang":"nl","ph":"none","text":"Zat 10.00 – 19.00"}` to `test/cases.json` **without** `"expect"`, run
`npm test`, check that the printed result is what the website means, then paste it in as `"expect"`.

### Add an opening-hours language
1. Copy `src/languages/nl.js` to `src/languages/xx.js` and fill in the settings (explained in `src/languages/index.js`).
2. Register it in `src/languages/index.js`.
3. Add its texts to `test/parity.json` (or list it as an exception with a reason) and add test cases for it. Expect to need small parser fixes: every new language has its own constructs.

The parser is meant to give a good starting string, not to understand every phrasing: where a line cannot be read it should say clearly what is wrong, and the user edits the line.

### Add a page language
1. Copy `src/messages/en.js` to `src/messages/xx.js`, translate the values and keep `_reviewed: false`.
   Keep `{placeholders}` and `<b>`, `<code>`, `<i>` markup exactly as in English; the tests check this.
2. Register it in `src/messages/index.js`. A missing text falls back to English.
3. Set `_reviewed: true` only after a native speaker has checked the whole file.

Right-to-left languages: set `_dir: 'rtl'` in the table; inserted values are then wrapped in bidi isolates.

## Known gaps
No dates, seasons or months. Public holidays are a day-like word ("Sunday and public holidays", "Feiertage", or a typed `PH:`): they are
written as separate `PH` rules at the end of the result, so they replace the weekday hours on those days. Only plain public holidays are
recognised, not bank, statutory, federal or school holidays.

### Public holidays and the checker's "overwrites parts of the previous rule" warning
After **overnight** opening hours, a `PH` rule (with hours or `off`) often makes the OSM evaluation tool warn
"This rule overwrites parts of the previous rule". We found no form that avoids the warning and keeps the meaning
(`,` would add the holiday hours to the weekday hours; moving `PH` earlier changes what it replaces), and the checker is quiet only in some shapes:

| Before `PH` | `PH` rule | Checker |
|---|---|---|
| Th, Fr, Sa overnight | `21:00-02:00,21:00-03:00 off` | valid |
| Th, Fr, Sa overnight | `21:00-03:00 off` | valid |
| Fr, Sa overnight | `21:00-03:00 off` | warns |
| Sa overnight | `21:00-03:00 off`, `21:00-02:00,21:00-03:00 off`, `off`, or hours | warns |
| Sa overnight, then a non-overnight Su rule | `12:00-17:00` | valid |

So the converter keeps the output and says so in a note next to the result. The full list of results, the questions we want to ask, and
ready-made evaluation-tool links are in [`docs/public-holidays-checker-warning.md`](docs/public-holidays-checker-warning.md).
Open-ended times ("from 18:00", "18:00 onwards", "18:00+") are written as `18:00+` (closing time unknown); a single time
without such a marker is an error, and "until 18:00" cannot be stored in OSM (the opening time is needed too).
See `test/cases.json` for what is covered.

## License
Not chosen yet.
