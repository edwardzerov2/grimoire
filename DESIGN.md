# Grimoire design

## Principles
Grimoire is a personal gamification layer inspired by status-window systems, not a recreation of a game. It has no character classes, combat, or simulated physical punishment. The user chooses real goals and adjusts load when circumstances change.

- A completed quest can grant general EXP, optional-reward currency (SP), and several attribute XP values.
- No reward for excessive physical exertion, sleep deprivation, or ignoring recovery. Planned rest, illness, and excused days carry no penalty.
- EXP is permanent. Difficulty is adjustable independently of rank. Normal leisure and basic needs are not conditional on SP.

## Quests
Each model has a domain (Physical, Academic, Professional, Creative, Personal, Financial, Social, Recovery), type (Daily, Weekly, Main, Side, Challenge, Emergency, Penalty, Ascension, Hidden), target, unit, difficulty, days, optional flag, and reward snapshot. A log row represents one execution; moving a planned quest to another day does not create another reward. Mark Done only after meeting the target, Excused when unavailable for legitimate reasons.

Daily profiles: standard, flexible, creative, rest, recovery and vacation. Recurring templates can be reused or scheduled. A monthly calibration revises future values, not past execution records.

## Attributes
G.R.I.M.O.I.R.E.: GRT (Grit), RSN (Reasoning), ING (Ingenuity), MOB (Mobility), ORG (Organization), ITR (Interaction), RES (Resilience), ERU (Erudition). Individual XP totals are fictional development indicators, not clinical assessments. Skills and objectives can change without new attributes.

## Overdrive
Optional only in eligible quests. Reward bonus is capped at 120% of target; the last 20% of target yields up to +30% EXP and +50% SP. Attribute XP is not multiplied in the initial prototype. No reward penalty for stopping at 100%. Physical recovery and sleep quests are not eligible.

## Economy
Initial standard day: 50 EXP/20 SP for planned training, 25/10 per study block, 30/15 for challenge, 20/10 for organization, 30/15 for recovery routine, 30/20 for optional daily completion bonus; the fourth block is flexible. Up to 260 EXP and 120 SP excluding Overdrive. The daily bonus applies only once and only after required tasks are complete.
Reward catalog initial prices: 150, 250, 350, 600, 1000 SP for extra gaming, longer gaming, cinema, discretionary free afternoon, custom reward; higher ranks unlock additional benefits. No permanent SP multiplier. A single purchase debits SP once and creates an item; redemption changes item state, not cash.
One optional consequence per day for voluntarily skipped obligations: small SP deduction, an extra task (no rewards) capped at 30 minutes, or lock/revoke a discretionary item. Never penalize excused tasks. Do not spend below zero. No expiration; prices can be adjusted monthly.

## Progression
General level: floor(sqrt(total EXP / 100)) + 1 (provisional, uncapped).
Ranks: Low F–S, High F–S, Master F–S, 21 positions total. Promotion requires both the next EXP threshold and a challenge with evidence. Thresholds are provisional, not timed locks.
Initial thresholds by tier:
- Low: 0, 4000, 8000, 16000, 24000, 36000, 48000.
- High: 50000, 58000, 70000, 86000, 102000, 122000, 146000.
- Master: 148000, 156000, 168000, 184000, 200000, 220000, 244000.
Most transitions use 100/200/350 SP by tier as one-time promotion bonus, not yet auto-paid. Target: roughly 5 years on an average of ~49k EXP/year; recalibrate using real retention, workload and objective achievements.

## Mastery
Achievements may be progressive (Bronze, Silver, Gold, Platinum, Diamond, Master), unique or hidden. Each achievement stores its own six thresholds, unit, metric, reward per grade, and claimed grade. Automatic metrics initially include study hours, completed quests, full eligible Overdrives, and project hours. Manual achievements require evidence. Hidden flag affects display, not security.

## Calibration
One monthly review: completion rate (required due quests only, excluding excused), EXP, SP inflow/outflow, study time, Overdrives, task difficulty, and real-life sustainability. Change future snapshots; leave concluded rows intact. The user can adjust urgent needs at any time.
