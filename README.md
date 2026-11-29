# Ember Clash

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![make.fun rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/avisii1680769-cell/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![make.fun reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/avisii1680769-cell/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player local fighting game, built for make.fun's
"best-two-player-fighting-game-20261129-1200" bounty, $100 in USDC.

**Ember Clash** — Ember, the crimson fox with flame hair, faces Tide, the
deep-blue wave warden with a trident crest, on Ember Pier at dusk. Two
fighters on one screen, health bars on top, a 60-second round timer, best
of three rounds (first to two round wins).

- Moves with distinct reach and recovery: jab (fast, short), kick (mid
  reach, knockback), heavy cross (long reach, slow recovery), uppercut
  (launcher, costs meter), and a full-meter special projectile — Ember
  Burst fireball or Tide Wave — that crosses the whole stage.
- Hold block to cut damage to chip, with a block spark and pushback.
  Dash (double-tap a direction), jump, crouch-block. Meter builds on
  hitting and on blocking.
- Feel: hitstop freezes a frame on every hit, screen shake, hit sparks,
  floating damage numbers, KO slow-down, and procedural WebAudio sounds
  (punch thud, block clang, special whoosh, KO boom). No audio files.
- Mouse: click Start, Rematch, or a fighter card to pick Player 1.
  Keyboard is the fight input. **P** pauses, **R** restarts, **M** mutes,
  **C** toggles a CPU opponent for Player 2 (solo practice; the match
  itself is two-player local).

## Controls

- **Player 1 — Ember:** A/D move, W jump, S block, F jab, G kick,
  H heavy, J special.
- **Player 2 — Tide:** ←/→ move, ↑ jump, ↓ block, `,` jab, `.` kick,
  `/` heavy, `'` special.

## Play it

Static files under `game/` — no build step, no network request. Serve
the folder with any static server and open `game/index.html` in desktop
Chrome, or run `node serve.ts` and open http://localhost:8080.

## Files

- `game/index.html` — shell, canvas, HUD text, controls help.
- `game/style.css` — page, canvas frame, HUD styling.
- `game/src/config.js` — arena, fighters, move table (range, damage,
  startup, recovery).
- `game/src/input.js` — keyboard + mouse input, buffered attacks,
  per-player mapping.
- `game/src/fighters.js` — fighter state, movement, attacks, blocking,
  damage, meter.
- `game/src/world.js` — projectiles, particles, hit sparks, screen shake.
- `game/src/render.js` — stage, fighters, HUD, banners, damage numbers.
- `game/src/audio.js` — procedural WebAudio sound effects.
- `game/src/shots.js` — deterministic `?shot=start|play|end` poses for
  screenshots.
- `game/src/main.js` — loop, rounds, timer, KO, match end, state machine.
- `main.ts` — copies `game/` and `screenshots/` to the output and writes
  `dossier.json`.
- `serve.ts` — local static server for testing.
