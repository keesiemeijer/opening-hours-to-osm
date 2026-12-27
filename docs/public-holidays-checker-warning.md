# Public holidays after overnight opening hours: the "overwrites parts of the previous rule" warning

*Collected 2026-12-13 while building opening-hours-to-osm (a converter from opening hours on websites to OSM `opening_hours`). All results come from the evaluation tool at https://openingh.openstreetmap.de (opening_hours.js). We do not know its version.*

## 1. Summary

For a place with **overnight opening hours** we want to say "closed on public holidays" without closing the hours that belong to the evening before.
The form the checker itself recommends, for example `Sa 21:00-03:00; PH 21:00-03:00 off`, **triggers the warning "This rule overwrites parts of the previous rule"** in most shapes,
but a very similar string with one more overnight day in front is **valid**. We cannot find a rule that explains which strings warn. If we cannot get this right, a user of the converter cannot either.

## 2. What we want to express

A bar is open Saturday 21:00 until 03:00 on Sunday morning, and closed on public holidays.

- If **Saturday** is a public holiday, the evening is closed.
- If **Sunday** is a public holiday, Sunday 00:00-03:00 still belongs to Saturday's opening and should stay open, while Sunday's own evening is closed.

Plain `PH off` closes the whole holiday, 00:00-24:00. The checker's own text for the missing-PH warning says exactly this and recommends
`Fr-Sa 18:00-06:00; PH 18:00-06:00 off` for such hours. That is the form we generate. We also checked its meaning in the evaluation tool (section 5).

## 3. All results

"valid" = no error and no warning (apart from the generic "no PH specified" text for strings without PH). Links open the evaluation tool with the string filled in.

| # | `opening_hours` | Result | Note | Link |
|---|---|---|---|---|
| 1 | `Mo-Sa 09:00-18:00; Su,PH 12:00-17:00` | valid | PH combined with Sunday | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Sa%2009:00-18:00;%20Su,PH%2012:00-17:00) |
| 2 | `Mo-Sa 09:00-18:00; Su 12:00-17:00; PH 12:00-17:00` | valid | PH as a separate rule after a non-overnight rule | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Sa%2009:00-18:00;%20Su%2012:00-17:00;%20PH%2012:00-17:00) |
| 3 | `Mo-Fr 09:00-17:00; Sa,Su,PH 10:00-14:00` | valid |  | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2009:00-17:00;%20Sa,Su,PH%2010:00-14:00) |
| 4 | `Mo-Sa 09:00-18:00, Su,PH 12:00-17:00` | valid | valid syntax, but with `,` a holiday on a Monday would also keep Monday's hours (our reading of the spec, not tested) | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Sa%2009:00-18:00,%20Su,PH%2012:00-17:00) |
| 5 | `Mo-Fr 09:00-17:00; PH 18:00+ off` | valid | open-end inside a PH off rule | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2009:00-17:00;%20PH%2018:00%2B%20off) |
| 6 | `Mo 18:00+` | valid | open end | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo%2018:00%2B) |
| 7 | `Mo-Fr 20:00-02:00; PH 12:00-17:00` | **warns** | overnight rule directly before a PH rule with hours | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Fr%2020:00-02:00;%20PH%2012:00-17:00) |
| 8 | `Sa 21:00-03:00; PH 21:00-03:00` | **warns** | one overnight rule, PH with the same hours | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%2021:00-03:00) |
| 9 | `Sa 21:00-03:00; PH off` | **warns** | plain `PH off` after one overnight rule | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%20off) |
| 10 | `Sa 21:00-03:00; PH 21:00-03:00 off` | **warns** | time-limited `PH off`, one overnight rule | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%2021:00-03:00%20off) |
| 11 | `Sa 21:00-03:00; PH 21:00-02:00,21:00-03:00 off` | **warns** | two time spans after PH | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20PH%2021:00-02:00,21:00-03:00%20off) |
| 12 | `Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-03:00 off` | **warns** | two overnight rules before PH | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Fr%2021:00-03:00,%20Sa%2021:00-03:00;%20PH%2021:00-03:00%20off) |
| 13 | `Th 21:00-02:00, Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-03:00 off` | valid | **three** overnight rules before PH: no warning | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Th%2021:00-02:00,%20Fr%2021:00-03:00,%20Sa%2021:00-03:00;%20PH%2021:00-03:00%20off) |
| 14 | `Mo off; Tu off; We off; Th 21:00-02:00, Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-02:00,21:00-03:00 off` | valid | no errors or warnings; behaviour checked, see below | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo%20off;%20Tu%20off;%20We%20off;%20Th%2021:00-02:00,%20Fr%2021:00-03:00,%20Sa%2021:00-03:00;%20PH%2021:00-02:00,21:00-03:00%20off) |
| 15 | `Sa 21:00-03:00, Su 12:00-17:00; PH 12:00-17:00` | valid | an overnight rule, then a non-overnight rule, then PH with hours: no warning | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00,%20Su%2012:00-17:00;%20PH%2012:00-17:00) |
| 16 | `Sa 21:00-03:00; Su off; PH 21:00-03:00 off` | **warns** | warns at `Su off` (a closed day right after an overnight rule), not at PH | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20Su%20off;%20PH%2021:00-03:00%20off) |
| 17 | `Sa 21:00-03:00; Su 03:00-24:00 off` | **warns** | same cause: a normal rule on the day the overnight hours run into | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Sa%2021:00-03:00;%20Su%2003:00-24:00%20off) |

Background results (not about PH):

| `opening_hours` | Result | Note | Link |
|---|---|---|---|
| `Mo-Th 17:00-01:00; Fr 12:00-03:00; Sa 12:00-03:00; Su 12:00-01:00` | **warns** | a normal rule (`;`) on the day the previous rule's hours run into: warns at `Fr` | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Th%2017:00-01:00;%20Fr%2012:00-03:00;%20Sa%2012:00-03:00;%20Su%2012:00-01:00) |
| `Mo-Th 17:00-01:00, Fr 12:00-03:00, Sa 12:00-03:00, Su 12:00-01:00` | valid | the same with `,` (additional rules): valid | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Mo-Th%2017:00-01:00,%20Fr%2012:00-03:00,%20Sa%2012:00-03:00,%20Su%2012:00-01:00) |
| `Th 21:00-02:00, Fr 21:00-03:00, Sa 21:00-03:00, Su off` | **warns** | error: "This rule will be evaluated as closed but it was specified as additional rule. It should be specified as normal rule using ;" | [open](https://openingh.openstreetmap.de/evaluation_tool/?EXP=Th%2021:00-02:00,%20Fr%2021:00-03:00,%20Sa%2021:00-03:00,%20Su%20off) |

## 4. Observations

1. A time-limited `PH ... off` after **one** overnight rule warns (rows 9, 10, 11), after **two** it warns (row 12), after **three** it does **not** (rows 13 and 14).
   Rows 12 and 13 have the same last rule and the same PH rule, so the warning depends on rules *before* the previous rule.
2. `PH` with hours directly after an overnight rule warns (rows 7, 8). With a **non-overnight** rule in between there is no warning (row 15). The message says "previous rule", so the check may only look at the rule directly before.
3. Whether the PH rule is closed (`off`), time-limited, or has hours does not change the pattern in observation 1: every one of rows 8 to 11 warns.
4. The plain `PH off` (row 9) also warns, although it is the form that really closes the leftover hours of the evening before, which is what the message describes. The time-limited form is meant to avoid that, yet it warns just as often.
5. A closed *weekday* rule on the day the overnight hours run into (rows 16, 17) warns at that rule. The converter leaves such rules out (unmentioned days are closed anyway), so this is not part of the PH question.

## 5. Behaviour check (row 14)

For `Mo off; Tu off; We off; Th 21:00-02:00, Fr 21:00-03:00, Sa 21:00-03:00; PH 21:00-02:00,21:00-03:00 off` in the evaluation tool:

- Friday 25 December 2026, 01:00: "Facility is now open. Closes again: today, 25 December, in 1 hour" (Thursday 24 December's evening hours still count).
- Friday 25 December 2026, during the day: "Opens again: next Thursday, 31 December, in 6 days 11 hours" (the holiday evenings are closed).

So the semantics are what we want, even though the checker is quiet only in some shapes. We did not note which country or holiday region the tool used.

## 6. Hypotheses (unverified)

- The warning may come from an internal check on how far the previous rule's wrap-around reaches, with side effects we cannot see from outside.
- Writing `PH` with `,` instead of `;` (additional rule) is valid syntax (row 4 is valid syntax), but our reading of the specification is that it would **add** the holiday hours to the weekday hours instead of replacing them. We have not tested this.
- For `off` rules, a `,` is rejected ("evaluated as closed but it was specified as additional rule"); we saw this for weekday rules, not for PH.

## 7. Questions for the community

1. What is the recommended way to write "closed on public holidays" for a place with **overnight hours**, so that the previous evening's hours after midnight stay open when the next day is a holiday?
2. Is `Sa 21:00-03:00; PH 21:00-03:00 off` correct and the warning only informational, or is there a better form?
3. What exactly triggers "This rule overwrites parts of the previous rule" for PH rules? Why does `Th..., Fr..., Sa...; PH 21:00-03:00 off` pass (row 13) while `Fr..., Sa...; PH 21:00-03:00 off` warns (row 12)?
4. Does the check only compare with the **immediately preceding** rule? (Compare rows 7 and 15.)
5. Is a `PH` rule with hours after overnight hours meant to warn, even though replacing the holiday is the intention? Is there a warning-free way that keeps the meaning?
6. Is it correct that `Mo-Fr 20:00-02:00, PH 12:00-17:00` (with `,`) gives the holiday the union of both rules instead of replacing the weekday hours?

## 8. What the converter does today

- Public holiday words in the text (`Sonn- und Feiertage`, `Zon- en feestdagen`, `Domingos y festivos`, ...) or a typed `PH:` line become separate rules at the **end** of the result, joined with `;`.
- A closed holiday after an overnight rule is written time-limited, for example `PH 21:00-03:00 off`; otherwise `PH off`.
- Notes next to the result tell the user that the checker may warn "overwrites parts of the previous rule" and that this is expected for public holidays.
- We do not try to avoid the warning, because we know of no form that avoids it and keeps the meaning.
