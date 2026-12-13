# Lanterntide — The Duskwater Ledger

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/matthewchen0921/lanterntide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/matthewchen0921/lanterntide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete, original fishing game that plays offline in a desktop browser from
its own static files — no network requests, no assets, no build step. You keep
the lantern lit on a duskwater pier: cast into four spots, read the nibbles,
hook the real bite, and fight the fish home on a tension line. Every catch is
weighed, priced and written into the Duskwater Ledger; each day the ledger
must meet its coin quota or the lantern goes out.

## Play

Serve the game folder with any static server, or use the bundled one:

```
node serve.ts        # then open http://localhost:8080
```

- **Cast:** hold Space (or mouse) to charge, release to cast. W/S or ↑/↓ aims;
  where the bobber lands sets the depth you fish.
- **Hook:** small dips are nibbles — wait. When the bobber plunges and **!**
  flashes, tap Space/click inside the bite window.
- **Fight:** hold Space to reel, release to let tension fall. When a surge is
  telegraphed, let go and lean with A/D against the run. Tension past the red
  snaps the line; slack for too long lets the fish shake free.
- **Spots:** 1–4 or click the spot tabs (later spots unlock as days pass).
- **Shop:** B · **Ledger/collection:** L · **Help:** H · **Pause:** P/Esc ·
  **Mute:** M · **End day:** E (once the quota is met, or to face the ledger).
- Add `?seed=1234` to the URL to replay an exact run of luck.

## The water

Four spots — Reed Shallows, the Old Pier, Rocky Cove and the Moonlit Deep —
each favour different species, and the clock matters: dawn, day, dusk and
night each wake a different set of fish. Fourteen canvas-drawn species across
common, uncommon, rare and legendary tiers prefer particular baits, depths,
times and spots; size and weight set the price. Coins buy baits and gear
(rod, line, reel, lantern) that genuinely change the cast, the fight and what
you can see after dark. The ledger records every species, count and best
weight; the day-end ledger grades the day S/A/B/C, and a missed quota ends
the run. Best score is kept in localStorage. All art is canvas-drawn and all
sound is synthesised WebAudio.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` modules split
  by job: rng, species data, audio, fish art, scene render, UI panels, main).
- `main.ts` — hands `game/` + `screenshots/` in and writes `dossier.json`
  with the vendored make.fun library, unchanged.
- `screenshots/` — real renders of the game (cover first): the dusk fight,
  a dawn cast, the tackle shop, and a legendary night catch.
- Screenshot staging: `game/index.html?shot=cover|cast|shop|night&seed=20261213`
  renders those exact frames from the game's own code.
