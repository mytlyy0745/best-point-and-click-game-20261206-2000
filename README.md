[![Moth & Lantern](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/mytlyy0745/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/mytlyy0745/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

# Moth & Lantern

A point-and-click adventure in the lamp room of Gull Rock lighthouse, at dusk. The lamp is dead, the freighter *Meridian* is steering for the rocks by dead reckoning, and the only man who knows how to fix the lamp — old Marlow, keeper for forty years — has lost his spectacles and can't see his own hands.

You are the new apprentice. Find his spectacles, earn the spare wick he keeps in his coat, oil the lamp, fit the wick, and strike the match — before the ship's running light slides past the window and out of sight. When the lamp catches, the room floods amber, the moth finds its light, and the *Meridian* turns for the channel.

## How to play

- **Click** a hotspot to look, talk, or take something. Hovering shows a label.
- **Click an item** in the POCKET bar to select it, then **click a hotspot** to use it there. `Esc` puts it away.
- **Click the dialogue box** to finish a line at once — the typewriter never makes you wait.
- Four steps, no dead ends, no timers: spectacles → wick → oil → light. Every wrong combination answers in story logic and tells you the next step.
- Don't forget the cat.

## How to run it

No build step, no libraries, no network — plain static files under `game/`.

```sh
node serve.ts
# open http://localhost:8080
```

Screenshot stagings (real game states, deterministic):

- `http://localhost:8080/?shot=cover` — the hero shot: wick in hand, oil can in pocket
- `http://localhost:8080/?shot=opening` — the cold, dark lamp room at the start
- `http://localhost:8080/?shot=wick` — Marlow gets his spectacles back
- `http://localhost:8080/?shot=lit` — the lamp blazing, the Meridian turning home

## Handing it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to the output directory and writes `dossier.json` for the judge.

## Files

- `game/index.html` — page shell (canvas 1280×720, script tags in order)
- `game/src/main.js` — boot, game loop, global `GameState`
- `game/src/scene.js` — painted background, light cone
- `game/src/character.js` — Marlow, the cat, dialogue portraits
- `game/src/hotspots.js` — the 6 hotspots, hover glow, cursor labels
- `game/src/inventory.js` — POCKET bar, item icons, selection
- `game/src/dialogue.js` — dialogue box, typewriter, win banner
- `game/src/puzzles.js` — the state machine `intro → spectacles → wick → oil → lit`
- `game/src/audio.js` — WebAudio beeps only
- `game/src/input.js` — mouse + keyboard
- `game/src/shots.js` — `?shot=` staging presets
