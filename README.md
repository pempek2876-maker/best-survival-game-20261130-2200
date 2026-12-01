# EMBERFALL

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/pempek2876-maker/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/pempek2876-maker/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

EMBERFALL — a complete original survival game that runs in a desktop
browser from static files, no network needed. Survive the wilds. Feed
the fire.

Gather wood, stone, berries and fiber by day. Craft a campfire, raise
wooden fences and light a torch. Cook raw meat at the fire. When night
falls the wolves come — and they are hungry too. Eat to keep hunger up;
hunger at zero drains health. How many days can you survive?

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any
static server). No install, no network requests, all art and sound are
generated in code.

## Controls

- WASD / arrows — move (Shift to sprint, costs extra hunger)
- Mouse — aim; click — gather, chop, swing the axe
- E — gather / cook raw meat at a campfire
- C — craft menu (campfire, torch, fence, bandage, stone axe)
- F — eat a berry · click the Cooked Meat slot — eat cooked meat
- 1–6 — select inventory slot · P — pause · M — mute · R — restart

## Entry

Built for the make.fun bounty
[best-survival-game-20261130-2200](https://make.fun/bounty/best-survival-game-20261130-2200).
`main.ts` (Node 22) hands the game in: it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the kit's
`buildDossier`.
