# Starlight Salvage

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/isnames2/best-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/isnames2/best-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Bounty: https://make.fun/bounty/best-arcade-game-20261201-2000

Steer a salvage skiff through a tumbling debris field around a broken
space station. Scoop up the glowing cargo pods for points — and risk the
station core, where the golden pods drift and the rocks are thickest.

## How to play

- **Mouse or WASD / arrow keys** — thrust your skiff. It flies toward the
  pointer, or where the keys push it.
- **Glowing pods** — fly into them: +10 points each. Chain pickups within
  3 seconds to build a combo up to x5.
- **Golden pods** — worth +50, but they only drift near the station core,
  inside the dashed ring, where the debris is densest.
- **Grey rocks** — one hit costs a ship. You have 3 ships; a hit also breaks
  your combo and leaves you briefly invulnerable.
- **Waves** — collect the wave quota of pods to advance. Each wave adds
  more and faster debris.
- **P** pauses, **M** mutes, **R** restarts after a game over.

## The build

Pure hand-written Canvas 2D, no library, no network request: `game/` is
static files (`game/index.html` opens and plays in desktop Chrome). All art
is drawn in code and every sound is synthesised with WebAudio. The source
is split by job — `config.js` (tuning), `random.js` (seeded dice),
`audio.js` (synth), `input.js` (mouse and keys), `world.js` (simulation),
`render.js` (drawing), `shots.js` (screenshot scenes), `main.js` (loop).

Serve it locally with `node serve.ts` and open http://localhost:8080.
Hand it in with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
