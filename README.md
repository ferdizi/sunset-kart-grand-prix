# Sunset Kart Grand Prix: drift, boost, win

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/ferdizi/sunset-kart-grand-prix/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/ferdizi/sunset-kart-grand-prix/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A bright scenic kart racer in the browser: eight karts, three laps, two
circuits (Sunset Coast and Palm Canyon), drift boosts in three tiers, rainbow
item boxes with comeback items (turbo cans, coconuts, banana peels, sun stars,
bubble shields), boost pads, coins, rival racers with names and colours, a
clean readable HUD with position, lap, item, speed and minimap, and
synthesized engine and jingle audio. No build step and no network: plain
canvas and ES modules under `game/`.

## Play

Serve the `game/` folder with any static server and open it in desktop Chrome:

```sh
npx serve game
```

Controls: arrows or WASD drive, SHIFT drifts (release for a boost), SPACE or
E uses the held item, 1 and 2 pick the track on the title screen, ENTER
starts, R restarts, M returns to the menu. Mouse click starts a race and
holding the mouse accelerates.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output folder and writes
`dossier.json` with the vendored make.fun library.

Entered in the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
Optional: earn referral rewards, a second way to make money:
https://make.fun/?ref=qgr0hfw9
