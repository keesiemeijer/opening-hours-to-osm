# Adding a language

There are two separate things: the **opening-hours language** (what the parser reads, `src/languages/`) and the **page language** (the texts the page shows, `src/messages/`).
They are independent, but a new language usually gets both. The parser's goal is a good starting string with clear errors, not to understand every phrasing:
when a line cannot be read, the message should say what is wrong, and the user edits the line.

## 1. The opening-hours language: `src/languages/xx.js`
Copy the closest existing language (Spanish and Portuguese show the most settings) and register it in `src/languages/index.js`.
Full and short day names already come from `Intl`; the file only lists the words around them.

| Setting | What it holds |
|---|---|
| `name`, `sample` | display name; a 2-line example (shown as the placeholder and by the Example button) |
| `range`, `list`, `closed` | words for "to", "and", "closed" (required) |
| `extra` | 7 arrays (Monday first) with more short day forms: `lu`, `tues`, plural forms, ... |
| `filler` | words that are ignored (articles, "from", "open") |
| `openStart`, `openEnd`, `until` | words before / after a single time that make it open-ended (`from 18:00`, `18:00 onwards`); range words that mean "until" |
| `holidays` | words for public holidays (plain ones only, not bank / statutory / federal) |
| `allday`, `everyday`, `weekend`, `weekdays` | phrases (`weekdays` only if the word always means Monday to Friday) |
| `daysuffix` | endings added to full day names (`s` for `montags`, `mondays`) |
| `unit`, `msep`, `minWords` | time words (`uur`, `Uhr`, `h`), the hour/minute separator letter (`17h30`), a word after minutes (`9h30min`) |
| `noon`, `midnight` | words for 12:00 and 00:00 / 24:00 |
| `timeRange` | range words that only count between two times (Portuguese `às`) |
| `rewrite` | `[RegExp, replacement]` rules applied first, for day names with digits (Portuguese `2ª`) |
| `dayAliasNote`, `timeAliasNote` | texts for the "accepted words" panel that explain `rewrite` and noon / midnight |
| `am`, `pm`, `trail`, `digits`, `spaced` | extra AM/PM words, words after the end time, non-ASCII digits, languages written without spaces |

## 2. Tests that tell you what is missing
- **`test/parity.json`**: the same ~25 constructs in every language. Add your texts, or list the language under `exceptions` with a reason.
- **`test/cases.json`**: real lines from real websites, the most valuable thing. `npm run case -- xx "line from a website"` shows the result; when it is what the website means, add `--save`.

## 3. The page language: `src/messages/xx.js`
Copy `en.js`, translate the values, keep `{placeholders}` and `<b>`, `<code>`, `<i>` exactly as in English, keep `_reviewed: false` and register it in `src/messages/index.js`.
Missing texts fall back to English. `npm test` checks placeholders, markup and that nothing is missing or unknown.

## 4. The review sheets
`npm run vocabulary -- xx` prints the words the parser accepts for a language as a table, for a native speaker to check (the word lists are not part of the review sheet below).


The page texts: `python3 scripts/review-sheet.py --since previous-sheet.xlsx` writes `translation-review.xlsx` with every text next to its description
(`docs/message-contexts.json`, required for every new message) and a comment column per language. Give it to native speakers; set `_reviewed: true` after they have checked a file.

## 5. Things that came up in other languages (look for them)
- Day names that contain digits (`2ª feira`) or hyphens (`segunda-feira`); elided compounds (`Sonn- und Feiertage`, handled by a general dash rule).
- A word between the range word and the end time (`hasta las 17:00`, `alle ore 18`): ignored words are skipped there.
- Noon and midnight words; midnight after a range word means 24:00.
- A word after the minutes (`9h30min`), time words that may follow only one of two times (`9 – 17 uur`).
- Plural or adverbial day forms; weekday words that do not always mean Monday to Friday (leave them out).
- Dash-like characters are normalised for all languages.

A language is done when `npm test` passes and a native speaker has reviewed the texts. Expect more fixes once real lines arrive.
