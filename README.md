# KARST QUEEN K-2 — Ha Long Bay at Dawn

[![best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/Ryukein19/flight-game-v4-karst/rank.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/Ryukein19/flight-game-v4-karst/reward.svg)](https://make.fun/c/best-flight-game-20261126-0057)

A twin-prop amphibious seaplane threads glowing rings between the limestone
karsts of Ha Long Bay at dawn, delivers mail to floating villages, rescues a
fishing crew in a squall, and lands on glassy water on one tank of fuel.

## The game

**Place:** Ha Long Bay, Vietnam — limestone karst towers rising from emerald
water, floating fishing villages, a lit seaplane dock. **Aircraft:** the
KARST QUEEN K-2, an original twin-engine amphibian in orange and white.
**View:** chase view (cover) plus a lit 6-gauge cockpit on `V`.

## Three missions, three different verbs

1. **Dawn Mail Run** — thread 8 glowing rings between the karst towers and
   deliver mail to 3 floating villages. Fast through the rings burns the tank.
2. **Squall Rescue** — a fishing boat in distress inside a rain squall. Drop
   a life raft on the marker (`SPACE`), then land on the water beside it.
   Wind and waves change the approach; a hard touchdown is real damage.
3. **Night Medevac** — after dark, one tank of fuel, land on the lit floating
   dock using only PAPI lights and the landing light. A direct approach or
   you do not make it: fuel is the decision.

Every landing gets a **scored landing debrief** (sink rate, alignment, flare,
fuel remaining). A crash reads as what happened: spray, capsize,
"HULL BREACH" — never a grey screen.

## Fuel and damage that bind

Fuel burns with throttle and does not cover a careless route. Damage accrues
from karst strikes, hard water landings, and squall turbulence, and shows on
the HUD and in the debrief. At bingo fuel the DECISION panel asks: divert to
the dock, or press on.

## Controls

| Key | Action |
| --- | --- |
| `W` / `S` or `↑` / `↓` | Pitch down / up |
| `A` / `D` or `←` / `→` | Bank left / right (turns the plane) |
| `Shift` / `Ctrl` | Throttle up / down |
| `SPACE` | Drop life raft (rescue) / flare assist on landing |
| `V` | Chase view / cockpit view |
| `1` `2` `3` | Pick mission: Mail Run / Squall Rescue / Night Medevac |
| `F` | Toggle landing light |
| `R` | Restart sortie |
| `P` | Pause |
| Mouse | Move to nudge pitch and bank |

Fly the rings in order, keep the speed above stall (55 kt), and watch the
fuel gauge — the tank is the mission.

## Play

Static files, no build step, no network request at runtime:

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server and open `game/index.html`.

## Structure

One clear job per file, named for it:

- `game/src/flight-model.js` — the seaplane's flight and water physics
- `game/src/karst-terrain.js` — Ha Long Bay: karst towers, villages, dock, rings
- `game/src/water-physics.js` — waves, wake, spray, and landing evaluation
- `game/src/hud-instruments.js` — compass, tapes, gauges, checklist, banner
- `game/src/missions.js` — the three missions and their objectives
- `game/src/weather-squall.js` — dawn, squall, and night weather
- `game/src/landing-debrief.js` — scored landing debrief and crash reports
- `game/src/aircraft-render.js` — the KARST QUEEN, chase and cockpit
- `game/src/shots.js` — the scripted pilot that flies every mission end to end
- `game/src/main.js` — game loop, input, and render orchestration

## Hand-in

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of this game's own code in a browser, flown by
the scripted pilot in `game/src/shots.js` (`?shot=cover|cockpit|squall|medevac`).
