# SKYPOST ARCHIPELAGO

[![make.fun bounty](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/yuzzally/skypost-archipelago/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/yuzzally/skypost-archipelago/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

**Every parcel redraws your route across a floating world you cross on foot
and by skiff** - 9,999 seeded archipelagos, 40,320 delivery orders, 12 named
landmarks, 48 sky-stamps, 14 updraft rings, 15 rope bridges, 8 parcels.

An open world courier game for the
[make.fun best open world game bounty](https://make.fun/c/best-open-world-game-20261224-0000).
You are the Skypost courier. Eight parcels wait across a sky archipelago of
floating islands above a sea of cloud. Each recipient hands you the next
parcel, so every delivery redraws the gold route on your map.

## How to cross the world

- **On foot** - walk the grass of 12 named landmarks (Posthaven, Lantern
  Spire, Windmill Reach, Cloud Harbor, Star Observatory, Rain Garden, Kite
  Market, Mistfall, Ember Forge, Bell Shrine, Sky Library, Crown Beacon) and
  cross between them on 15 sagging rope bridges. Sprint with SHIFT.
- **By skiff** - press E beside your sail-skiff to board, then fly anywhere
  over the cloud sea. Wind pushes you sideways, updraft rings refill your
  boost, SPACE burns boost for speed. You can only step off above an island,
  and a delivery only counts with boots on the grass, so both ways matter.

## Systems

- Task card with parcel, recipient, landmark and live distance; gold dashed
  route in the world and on the archipelago minimap; full map on M.
- Click anywhere to drop a cyan waypoint; compass arrows for wind and target.
- 48 sky-stamps to gather (a third on foot, the rest only reachable by skiff),
  landmark discovery banners, wandering villagers, birds, day-lit cloud sea.
- Seeded worlds: `?seed=<n>` (1 to 9,999) jitters islands, shuffles the
  delivery order, stamps, updrafts, villagers and wind. Same seed, same world.
- Win screen with parcels, stamps, discoveries, route time and a courier grade.
- WebAudio synth sound, no audio files. Pause P, restart R, mute in code.

## Controls

WASD / arrows move - E enter or leave skiff - SHIFT sprint - SPACE boost -
M map - P pause - R restart - mouse click sets a waypoint.

## Run it

Static files, no build step, no network. Serve `game/` with any static
server (for example `node serve.ts`) and open it in desktop Chrome.
The hand-in program is `main.ts` (Node 22): it copies `game/` and
`screenshots/` to `/output` and writes `dossier.json` with the vendored
make.fun library in `vendor/makefun-game.ts`.

Built for [make.fun](https://make.fun) - referral code `fsk7668w`.
MIT licensed, original idea, art, names and sounds.
