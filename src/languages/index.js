/* ADDING A LANGUAGE: copy a file in this folder (for example nl.js), fill in the settings and add it to LANGS below. The parser code itself needs no changes (real languages often still need small fixes, see the README).
   Weekday names come from Intl; `extra` adds short forms (one array of 7 per day, Monday first).
   Required: name, range, list, closed, extra, sample (a 2-line example: shown as the placeholder and inserted by the Example button).
   Optional: filler (ignored words), unit (time words like "uur"), am/pm (words besides AM/PM),
             trail (words after the end time), daysuffix (endings added to full day names, e.g. "s" for German montags), msep (extra hour/minute separator, e.g. "h" for 17h30),
             digits (10 characters, if the site uses non-ASCII digits), spaced:false (no spaces between words, e.g. Chinese),
             openStart / openEnd (words before / after a single time that make it open-ended: "from 18:00", "18:00 onwards"; the first openStart word is used in messages), until (range words that, followed by one time, mean "until": only a closing time),
             noon / midnight (words for 12:00 and 00:00; after a range word midnight means 24:00), timeAliasNote (text for the panel),
             rewrite (list of [RegExp, replacement] applied to the cleaned-up line first; for day names that contain digits), dayAliasNote (text for the panel that explains them),
             holidays (words for public holidays, written as PH; a day-like word: "Sunday and holidays"),
             minWords (a word right after the minutes, e.g. "9h30min"),
             timeRange (range words that only count between two times, e.g. Portuguese "às" in "das 9h às 17h"),
             allday / everyday / weekend / weekdays (phrases; omit weekdays where the local word is ambiguous, e.g. German "werktags"). */
import en from './en.js';
import nl from './nl.js';
import de from './de.js';
import es from './es.js';
import fr from './fr.js';
import pt from './pt.js';
import it from './it.js';

export const LANGS = { en, nl, de, es, fr, pt, it };
