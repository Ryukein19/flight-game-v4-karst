# KARST VIPER K-2 — Ha Long Bay at Dawn

[![best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/Ryukein19/flight-game-v4-karst/rank.svg)](https://make.fun/c/best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/Ryukein19/flight-game-v4-karst/reward.svg)](https://make.fun/c/best-flight-game-20261126-0057)

An original fighter jet threads glowing rings between the limestone
karsts of Ha Long Bay at dawn, marks checkpoints over the floating
villages, drops a supply pod to a drifting fishing crew in a squall,
shadows an intruder drone across the bay, and traps aboard a lit carrier
deck on one tank of fuel — in a crosswind.

## The game

**Place:** Ha Long Bay, Vietnam — limestone karst towers rising from emerald
water, floating fishing villages, a lit carrier deck. **Aircraft:** the
KARST VIPER K-2, an original swept-wing fighter in dark slate, orange and
white — twin canted tails, twin nozzles with afterburner, pylons with
missiles. **View:** chase view (cover) plus a lit 6-gauge cockpit on `V`.

## Four missions, four different verbs

1. **Dawn Canyon Run** — thread 8 glowing rings between the karst towers
   at speed and mark 3 checkpoints with a low pass. You start on 85% fuel
   and the clock pays for speed — afterburner burns the tank; speed is the
   decision.
2. **Squall Rescue** — a fishing boat in distress inside a rain squall, and
   she is drifting with the wind, so the marker moves. Drop a supply pod
   on her (`SPACE`), then return and trap aboard the carrier. A fighter
   cannot water-land; the pod is the rescue.
3. **Night Carrier Recovery** — after dark, one tank of fuel, and a
   crosswind pushing you off the centreline on final. Trap on the lit
   carrier deck using only PAPI lights and the landing light. A direct
   approach or you do not make it: fuel is the decision.
4. **Scramble Intercept** — an unidentified drone is crossing the bay.
   Close on her and shadow her inside 150 m for 5 seconds — no weapons,
   a peacetime intercept — then return and trap aboard the carrier. Speed
   matching is the decision: a flyby resets the clock.

Every trap gets a **scored landing debrief** (sink rate, alignment, flare,
fuel remaining). A crash reads as what happened: karst strike, ditch in
the bay, bolter off the deck — never a grey screen.

## Fuel and damage that bind

Fuel burns with throttle and does not cover a careless route — full
afterburner empties the tank in under a minute. Damage accrues from karst
strikes, hard traps, and squall turbulence, and shows on the HUD and in
the debrief. At bingo fuel the DECISION panel asks: divert to the carrier,
or press on.

## Controls

| Key | Action |
| --- | --- |
| `W` / `S` or `↑` / `↓` | Pitch down / up |
| `A` / `D` or `←` / `→` | Bank left / right (turns the plane) |
| `Shift` / `Ctrl` | Throttle up / down (full throttle = afterburner) |
| `SPACE` | Drop supply pod (rescue) |
| `V` | Chase view / cockpit view |
| `1` `2` `3` `4` | Pick mission: Canyon Run / Squall Rescue / Carrier Recovery / Intercept |
| `F` | Toggle landing light |
| `R` | Restart sortie |
| `P` | Pause |
| Mouse | Move to nudge pitch and bank |

Fly the rings in order, keep the speed above stall (78 kt), and watch the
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

- `game/src/flight-model.js` — the jet's flight, fuel, and deck physics
- `game/src/karst-terrain.js` — Ha Long Bay: karst towers, villages, carrier, rings, intruder drone
- `game/src/water-physics.js` — waves, wake, spray, and landing evaluation
- `game/src/hud-instruments.js` — compass, tapes, gauges, checklist, banner
- `game/src/missions.js` — the four missions and their objectives
- `game/src/weather-squall.js` — dawn, squall, and night weather
- `game/src/landing-debrief.js` — scored landing debrief and crash reports
- `game/src/aircraft-render.js` — the KARST VIPER, chase and cockpit
- `game/src/shots.js` — the scripted pilot that flies every mission end to end
- `game/src/main.js` — game loop, input, and render orchestration

## Hand-in

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of this game's own code in a browser, flown by
the scripted pilot in `game/src/shots.js` (`?shot=cover|cockpit|squall|medevac`;
`?shot=intercept` flies the fourth mission end to end for verification — the
kit caps screenshots at four, so it has no dedicated frame).
