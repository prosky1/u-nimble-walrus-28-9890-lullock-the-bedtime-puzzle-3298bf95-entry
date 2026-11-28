# Lullock — the bedtime puzzle that dims you to sleep

[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/prosky1/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-entry/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/prosky1/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-entry/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

A complete, original, playable web app for one calm bedtime session. Three
petal rings turn around a small moon; each ring carries one glowing firefly
gate. Turn each ring slowly until the three fireflies share one beam of
light. As the session settles, the garden gradually dims (dusk deepening
into night, stars fading in) and the soft WebAudio pad gradually quiets
(master gain and low-pass filter gliding down together). The session then
closes on a short breathing cue — breathe in for four, hold for two, let
go for six, three times — and rests on a good-night screen. There is no
score, no timer, no fail state and no fast action: the rings can never turn
faster than a gentle pace, however they are dragged.

## How to open it

No install, no build step, no network. Serve the `game/` folder with any
static HTTP server and open `index.html` in desktop Chrome:

```sh
node serve.ts
# then open http://localhost:8080
```

Play with mouse or keyboard: drag a ring to turn it, or use ← / → to turn
the selected ring, Tab (or 1/2/3) to choose a ring, M to mute. Sound starts
on the first touch or key press, as browsers require.

## Handing in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library in `vendor/`.

## Layout

- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/config.js` — session pacing: turn caps, drift time, breath counts, skies.
- `game/src/rings.js` — the puzzle: three slow rings, gates, alignment.
- `game/src/scene.js` — drawing the garden, the dimming, the words.
- `game/src/sound.js` — the WebAudio pad that quiets as the session settles.
- `game/src/breathing.js` — the closing breathing cue.
- `game/src/input.js` — gentle mouse and keyboard hands on the rings.
- `game/src/main.js` — session flow: settle → breathe → rest.
- `screenshots/` — three stills of the session: the bright opening, the
  dimmed garden, and the breathing cue.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged from the kit.

MIT licensed. Original idea, art and sound; no external assets, fonts or
network requests — everything the app loads is a file under `game/`.
