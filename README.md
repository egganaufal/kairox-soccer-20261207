# Comet Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/egganaufal/kairox-soccer-20261207/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/egganaufal/kairox-soccer-20261207/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Comet Cup — a complete, original five-a-side soccer game that plays offline in a desktop browser from its own files. The Crimson Comets meet the Azure Arrows under the lights: a striped pitch with marked areas, two goals with nets, a cheering crowd, a scoreboard and a clock, and a match that runs two 45-minute halves to full time.

You control the Comet nearest the ball. Shape the move — pass to a teammate, press the carrier to win it back, sprint when the space opens (and watch your stamina) — then shoot for the far corner. Shots rise off the turf, the keeper dives, and the crowd erupts when the ball crosses the line.

## How to play

| Key | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Shift | Sprint (drains stamina) |
| Space / X | Pass to a teammate |
| Z | Shoot at goal |
| Click a teammate | Pass to them |
| M | Mute |
| Enter / click | Kick off, play again after full time |

## Run it

Serve `game/` with any static server — for example:

```sh
node serve.ts
```

then open http://localhost:8080. No build step, no network requests, no files outside `game/`. All sound is synthesized with WebAudio.

`node main.ts` writes the game, its screenshots and `dossier.json` to `/output` (or `$MAKEFUN_OUTPUT_DIR`).

---

<sub>Entered on [make.fun](https://make.fun/?ref=bgcz4w0h&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
