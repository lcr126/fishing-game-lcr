# Golden Hour Angler 🎣

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/lcr126/fishing-game-lcr/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![live reward](https://make.fun/badge/best-fishing-game-20261213-1200/lcr126/fishing-game-lcr/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One day on the lake. Cast a line, watch the bobber, strike on the bite, and reel the
fish in without snapping the line — then see what the day was worth.

## How to play

- **Click the water (or Space)** to cast. Arrow keys nudge the aim.
- **Strike on the `!`** — press Space or click while the bobber dips.
- **Hold Space or the mouse button to reel.** Ease off when the fish surges or the
  tension meter runs red, or the line snaps.
- **1 / 2 / 3** pick a fishing spot: Shallow Reeds, Deep Channel, Lily Pads.
  Different spots hold different fish — the Golden Koi hides in the Lily Pads.
- **B** opens the Tackle Shop: stronger line, faster reel, tastier bait, longer cast.
- Dawn and dusk bite best. The day runs 06:00 to 18:00; the day-end summary shows
  your catches, your best fish, and the day's total value.

## The lake

Seven species swim the lake, from the humble Bluegill ($2) to the Golden Koi ($35),
plus the occasional Old Boot. Every catch is counted in the Catch Log, with its
weight and value, and the running day total is always on screen.

## Play it

Open `game/index.html` in desktop Chrome — no build step, no network, everything is
drawn on canvas and every sound is synthesized with WebAudio.

## Entry

Built for the make.fun bounty [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200)
($100, top 50 share). `main.ts` (Node 22) copies `game/` and `screenshots/` to
`/output` and writes `/output/dossier.json` with the kit's `buildDossier`.

## License

MIT — see [LICENSE](LICENSE).
