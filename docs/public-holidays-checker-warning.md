# Public holidays after overnight opening hours: the "overwrites parts of the previous rule" warning

*Collected 2026-12-13 to 2026-12-17 while building opening-hours-to-osm (a converter from opening hours on websites to OSM `opening_hours`). Results come from the evaluation tool at https://openingh.openstreetmap.de and, since 2026-12-17, from running opening_hours.js 3.16.0 (npm) locally; the two agree on every string we compared.*

## 1. Summary

For a place with **overnight opening hours** we wanted to say "closed on public holidays" without closing the hours that belong to the evening before. The form the checker's own text recommends,
for example `Sa 21:00-03:00; PH 21:00-03:00 off`, triggers the warning "This rule overwrites parts of the previous rule" in most shapes, yet a similar string with one more overnight day in front is valid.

**Cause found (section 4):** the check reads the information of the wrong rule when rules separated by `,` come before the PH rule. The warning therefore depends on *how many* comma-separated rules precede the PH rule, not on what the rules mean.
Our reading of the source, confirmed by strings where the correct answer is clear (two false negatives, two false positives).

## 2. What we want to express

A bar is open Saturday 21:00 until 03:00 on Sunday morning, and closed on public holidays. If Saturday is a holiday, the evening is closed. If Sunday is a holiday, Sunday 00:00-03:00 still belongs to Saturday's opening.
Plain `PH off` closes the whole holiday, 00:00-24:00 (the checker's own text for the missing-PH warning says so and recommends `Fr-Sa 18:00-06:00; PH 18:00-06:00 off`). That is the form the converter writes. In the evaluation tool its meaning was as wanted:
on Friday 25 December 01:00 the place was open until 02:00 (Thursday's evening), and during the day the next opening was Thursday 31 December.

## 3. Results we collected (evaluation tool)

| # | `opening_hours` | Result | Link |
|---|---|---|---|
| 1 | `Mo-Sa 09:00-18:00; Su,PH 12:00-17:00` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Sa%2009:00-18:00;%20Su,PH%2012:00-17:00) |
| 2 | `Mo-Sa 09:00-18:00; Su 12:00-17:00; PH 12:00-17:00` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Sa%2009:00-18:00;%20Su%2012:00-17:00;%20PH%2012:00-17:00) |
| 3 | `Mo-Fr 09:00-17:00; Sa,Su,PH 10:00-14:00` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2009:00-17:00;%20Sa,Su,PH%2010:00-14:00) |
| 4 | `Mo-Fr 20:00-02:00; PH 12:00-17:00` | **warns** | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2020:00-02:00;%20PH%2012:00-17:00) |
| 5 | `Mo-Sa 09:00-18:00, Su,PH 12:00-17:00` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Sa%2009:00-18:00,%20Su,PH%2012:00-17:00) |
| 6 | `Sa 21:00-03:00, Su 12:00-17:00; PH 12:00-17:00` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00,%20Su%2012:00-17:00;%20PH%2012:00-17:00) |
| 7 | `Sa 21:00-03:00; Su off; PH 21:00-03:00 off` | **warns** | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20Su%20off;%20PH%2021:00-03:00%20off) |
| 8 | `Sa 21:00-03:00; PH 21:00-03:00` | **warns** | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%2021:00-03:00) |
| 9 | `Sa 21:00-03:00; PH 21:00-03:00 off` | **warns** | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%2021:00-03:00%20off) |
| 10 | `Sa 21:00-03:00; PH off` | **warns** | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%20off) |
| 11 | `Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-03:00 off` | **warns** | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Fr%2021:00-03:00,%20Sa%2021:00-03:00;%20PH%2021:00-03:00%20off) |
| 12 | `Th 21:00-02:00, Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-03:00 off` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Th%2021:00-02:00,%20Fr%2021:00-03:00,%20Sa%2021:00-03:00;%20PH%2021:00-03:00%20off) |
| 13 | `Sa 21:00-03:00; PH 21:00-02:00,21:00-03:00 off` | **warns** | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%2021:00-02:00,21:00-03:00%20off) |
| 14 | `Mo off; Tu off; We off; Th 21:00-02:00, Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-02:00,21:00-03:00 off` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo%20off;%20Tu%20off;%20We%20off;%20Th%2021:00-02:00,%20Fr%2021:00-03:00,%20Sa%2021:00-03:00;%20PH%2021:00-02:00,21:00-03:00%20off) |
| 15 | `Mo-Fr 09:00-17:00; PH 18:00+ off` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2009:00-17:00;%20PH%2018:00%2B%20off) |
| 16 | `Mo 18:00+` | valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo%2018:00%2B) |

Not about PH: `Mo-Th 17:00-01:00; Fr 12:00-03:00; ...` warns at `Fr` (a normal `;` rule on the day the previous rule runs into), the same with `,` is valid; `..., Su off` after a comma rule is rejected ("evaluated as closed but specified as additional rule").

## 4. What the library does (opening_hours.js 3.16.0, `src/index.js`, around lines 860-905)

The warning (`additional_rule_separator not used after time wrapping midnight`) is raised for a rule `nrule` when all of these hold:
1. `rule_infos[nrule].time_wraps_over_midnight` is true,
2. the next rule is not an additional rule (not separated by `,`) and not a fallback rule,
3. fewer than two of the two rules use a "wide range" selector (year, month, week, holiday; a plain weekday does not count), and
4. the next rule selects the next day, or selects no weekdays at all (a `PH` rule has none, so it always counts).

Condition 4 is why every `PH` rule after an overnight rule warns, including `PH ... off`: the check does not look at `off` or at the times of the next rule.

**The index problem.** `rule_infos` is filled per *group* of additional rules (`Th ..., Fr ..., Sa ...` is one entry with `week_days: [4, 5, 6]`), but the loop that checks the warning counts every raw rule, so `rule_infos[nrule]` points at the wrong rule.
Logging `rule_infos` for `Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-03:00 off` gives two entries (`0`: Fr and Sa, wraps; `1`: the PH rule, wraps). At raw rule 1 (`Sa`) the check reads entry 1, which is the PH rule's own information.

Predictions from this reading, tested by running the library (the evaluation tool agrees on the strings we tried there):

| `opening_hours` | Library | A correct check | Note | Link |
|---|---|---|---|---|
| `Fr 21:00-03:00, Sa 21:00-03:00; PH 12:00-17:00` | quiet | warn | **false negative**: Sa wraps over midnight, PH follows | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Fr%2021:00-03:00,%20Sa%2021:00-03:00;%20PH%2012:00-17:00) |
| `Mo-Fr 09:00-17:00, Sa 21:00-03:00; PH 12:00-17:00` | quiet | warn | **false negative**: Sa wraps directly before PH | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2009:00-17:00,%20Sa%2021:00-03:00;%20PH%2012:00-17:00) |
| `Mo-Fr 09:00-17:00, Sa 09:00-12:00; PH 21:00-03:00` | warns | quiet | **false positive**: nothing wraps before PH, only PH itself does | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2009:00-17:00,%20Sa%2009:00-12:00;%20PH%2021:00-03:00) |
| `Sa 21:00-03:00, Su 12:00-17:00; PH 21:00-03:00` | warns | quiet | **false positive**: Su, directly before PH, does not wrap | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00,%20Su%2012:00-17:00;%20PH%2021:00-03:00) |
| `Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-03:00` | warns | warn | right, but only because PH itself wraps | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Fr%2021:00-03:00,%20Sa%2021:00-03:00;%20PH%2021:00-03:00) |
| `Sa 21:00-03:00; PH 12:00-17:00` | warns | warn | right (no comma rules in front) | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%2012:00-17:00) |
| `Mo-Fr 09:00-17:00; PH 21:00-03:00` | quiet | quiet | right | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2009:00-17:00;%20PH%2021:00-03:00) |

With three or more comma rules in front, the index points past the last entry, so the PH rule is never flagged (the "valid" results of rows 12 and 14 above). All 16 results above agree with this reading.

**A second observation:** an open end (`18:00+`) is treated like a rule that wraps over midnight: `Mo 18:00+; Tu 09:00-17:00` warns and the library wants `,` between them. The converter now joins such rules with `,`.

## 5. What this means for the converter

- We cannot use "no warning" as a goal for `PH` after overnight rules: the warning is partly by design (condition 4) and partly an index artefact.
- The converter keeps the output form (`PH` rules last, joined with `;`; `PH <spans> off` after overnight hours) and tells users the checker may warn, and that this is expected.
- Every complete result of the converter's test cases (326 strings) is now checked by the real library in the tests: no errors; the only warnings are `PH` after an overnight rule.
- Open-ended rules now count as spilling into the next day, so the next day's rule is joined with `,`.

## 6. Open questions (maintainers)

1. Is the index mismatch (section 4) a bug? Should the check use the same rule index for `rule_infos` and `used_selectors`?
2. Should the warning apply to a `PH ... off` rule that is limited to times? Such a rule only cuts the listed times and keeps the hours that run over from the evening before, which is what the warning's text says to avoid.
3. Is there a form for "closed on public holidays" after overnight hours that is warning-free by design? (`,` would give the holiday the union of both rules; we believe but have not tested that.)

## 7. Draft bug report

> **Title:** `additional_rule_separator not used after time wrapping midnight` reads the wrong rule when `,` rules precede the next rule
>
> **Version:** opening_hours 3.16.0 (npm); also the evaluation tool.
>
> In the check around `src/index.js:862-905`, `rule_infos[nrule]` is read with the index of the raw rule, but `rule_infos` has one entry per group of additional (`,`) rules. For `Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-03:00 off` it contains two entries (`0`: Fr and Sa; `1`: the PH rule), so at `nrule = 1` (`Sa`) the information of the PH rule is used.
>
> Effects:
> - No warning although the rule before PH wraps over midnight: `Fr 21:00-03:00, Sa 21:00-03:00; PH 12:00-17:00`
> - Warning although nothing wraps before PH (only PH itself does): `Mo-Fr 09:00-17:00, Sa 09:00-12:00; PH 21:00-03:00`
> - With three or more rules joined by `,` in front, the PH rule is never flagged; with one or two it is flagged depending on whether PH itself wraps.
>
> I would expect the result not to depend on how many `,`-separated rules come before. I have not tested a fix.
