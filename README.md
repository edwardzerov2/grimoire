# Grimoire

A gamified personal development system built on Notion, featuring quests, attributes, ranks, mastery, rewards, and adaptive progression.

Grimoire is a personal system, not a conventional RPG. It rewards meaningful progress with EXP, SP, achievement mastery and attribute XP, while keeping routines configurable.

## Project goals
- Mobile-first daily use; native Notion databases as the source of truth.
- Preserve execution history while allowing future missions and rewards to change.
- Separate progression from an optional reward economy.
- Support a multi-year path through Low, High and Master ranks.
- Avoid dependency on ChatGPT or a custom backend for basic use.

## Documentation
- [Game design](DESIGN.md)
- [Architecture and formulas](ARCHITECTURE.md)
- [Roadmap and validation](ROADMAP.md)

## Privacy
Do not commit workspace identifiers, personal schedules, health information, live mission logs, balances, API keys or exported private records. This repository contains reusable project rules and implementation documentation only.

## Status
Prototype under development. The Notion databases and formulas are established; recurring template schedules, transaction safeguards and formula runtime verification remain open.

## Web prototype (experimental)
The static demo is available through GitHub Pages. For the self-hosted server, Android and Linux clients, see [Self-hosted setup](SELF_HOSTED.md). The web scoring and synchronization are prototypes and do not replace the documented design rules.
