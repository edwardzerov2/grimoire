# Architecture

## Databases
| Database | Responsibility |
| --- | --- |
| Quest Catalog | Reusable models, domain/type, target/unit, difficulty, schedules, base rewards, attribute allocation, optional/overdrive flags, challenge cooldown metadata |
| Quest Log | One execution per row, relation to catalog and player, optional objective, snapshot of all reward inputs, Actual, Date, Created, Scheduled Slot, Status, derived values |
| Player | Aggregate EXP, SP, eight attribute XP totals, level, metrics, next/current rank |
| SP Ledger | Signed non-quest adjustments; reward purchase is inventory record; reward relation and item state |
| System Store | Rewards, costs, minimum tier, availability |
| Ascension Ladder | Ordered ranks, threshold, trial, state, evidence, bonus; reverse relation to Player |
| Achievements | Metric and six thresholds, computed progress/maestria, claimed grade, manual evidence |
| Main Quests | Long-term objectives, priority and status |
| Calibration | Monthly planned review, derived metrics and optional final snapshots |

## Core formulas (Notion syntax)
The following formulas specify the intended logic; use exact property names from the corresponding database.

Quest Log:
- Progress: `if(prop("Target") > 0, max(0, prop("Actual") / prop("Target")), 0)`
- Completion predicate: `prop("Status") == "Done" and prop("Target") > 0 and prop("Actual") >= prop("Target")`
- Overdrive Bonus: `if(prop("Overdrive") and prop("Status") == "Done" and prop("Target") > 0 and prop("Actual") >= prop("Target"), min(0.2, max(0, (prop("Actual") - prop("Target")) / prop("Target"))), 0)`
- Earned EXP: if completion predicate, stableRound(Base EXP × (1 + Overdrive Bonus × 1.5)), else 0.
- Earned SP: same predicate, stableRound(Base SP × (1 + Overdrive Bonus × 2.5)), else 0.
- Stable rounding: `round(round(value * 1000000) / 1000000)` prevents binary floating-point drift around a half-integer. The Notion formula uses this expression inline.
- Earned ATTRIBUTE: if completion predicate, base attribute XP, else 0.
- Effective Date: `if(empty(prop("Date")), prop("Created"), prop("Date"))`.

Player:
- Rollups of earned EXP, SP, and each attribute XP.
- SP Balance = SP Earned + SP Adjustments (sum of signed ledger amounts).
- Wallet Check warns if negative; no hard transaction lock.
- Level = floor(sqrt(max(0, Total EXP) / 100)) + 1.
- Current rank and next threshold use the highest passed ladder order. Only promote in order.
- Study and project minutes sum Actual for completed eligible logs in respective domains, with minutes as unit. Quest Count excludes penalties and the daily bonus; Overdrive Count counts eligible completions at 120% or above.

Achievement:
- Progress switches on Metric and reads linked player metrics, or Manual Progress.
- Mastery is the highest configured threshold met (positive thresholds only).
- Claimable SP = max(0, Mastery - Claimed Grade) × SP per Grade.
- Claim once by recording a signed ledger bonus and updating Claimed Grade. This is manual until an atomic workflow is implemented.

Calibration:
- Live metrics filter linked player's logs by month of review and due time.
- Live Completion denominator excludes optional and Excused rows; numerator requires Done and the target met.
- Live SP Out totals negative ledger amounts in month. Live SP refers to earned quest SP, not additional bonuses.

## Data integrity
Catalog values are copied at scheduling time; do not use live catalog rollups for earned rewards. Keep completed rows intact. Link each real execution to one Player. A test row without Player cannot affect the profile. All SP adjustments are recorded separately; never duplicate quest earnings in ledger. A purchase is a single negative ledger row and inventory item; redeem/lock/revoke by changing Item State only. Never create duplicate transaction for redemption. Before buying, compare available balance and tier; negative balance is flagged rather than prevented.

## Mobile workflow
Home: Today, Player Status, upcoming list. Quest Log also has calendar and by-domain board. Store has reward gallery, ledger has inventory, achievements has mastery gallery. Use templates via New in Quest Log; a missing explicit Date appears on Today on its creation date. Native recurring schedules must be configured in Notion UI; generic templates do not automatically recur.

## Privacy
No external integration needed for daily operation. A future radar visualization must not expose a workspace token or private data via a public embed.
