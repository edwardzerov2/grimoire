# Roadmap and acceptance checks

## Prototype
- [x] Create private Notion home and all nine core databases.
- [x] Create formulas, relations, rollups, rank ladder, initial rewards and achievements.
- [x] Seed reusable quest catalog and execution templates.
- [x] Build mobile-friendly daily and status views, calendar, domain, store and mastery views.
- [x] Seed all four pilot weeks without earned credit and keep test row detached. Verify 164 distinct planned rows and correct Player relations.
- [ ] Verify evaluated formula values in actual Notion UI; connector confirms schema and relations but does not return numeric formula results.
- [ ] Configure recurring template schedules for future months via UI; pilot month is preplanned. Connector does not expose repeat settings.
- [ ] Verify one real end-to-end completion after user starts.
- [ ] Add safeguards for duplicate receipts, daily bonus, reward transactions and promotion sequence.
- [ ] Validate monthly report against real completed records.

## Reference tests

Run `node --test tests/rules.test.mjs` (Node 18+). Four test groups cover completion, rounding, levels, SP and mastery. These test the reference implementation, not the live Notion formula engine.

## Expected regression cases
| Scenario | EXP | SP |
| --- | ---: | ---: |
| 50-minute quest, Actual 0, Planned | 0 | 0 |
| Target 50, Actual 49, Done | 0 | 0 |
| Target 50, Actual 50, Done, base 25/10 | 25 | 10 |
| Target 50, Actual 60, Done, eligible, base 25/10 | 33 | 15 |
| Target 50, Actual 75, Done, eligible | 33 | 15 |
| Target 50, Actual 60, Done, ineligible | 25 | 10 |
| Excused/Skipped | 0 | 0 |

Additional checks: no credit without Player relation; level at 0 EXP is 1; signed purchase reduces SP once; changing item state does not change balance; modifying catalog never changes a scheduled/completed snapshot; rank promotion is gated and sequential; a claimed mastery reward must not be paid twice.

## Later
- Native recurrence setup; one-tap completion and confirmation buttons in Notion UI if supported.
- A secure responsive octagonal attribute chart.
- Exportable setup/schema tooling and optional automated quality checks.
- Monthly calibration of thresholds and economy based on real use.
