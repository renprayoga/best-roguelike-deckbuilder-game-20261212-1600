# LANTERNFALL — The Night Market of Borrowed Stars

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/renprayoga/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/renprayoga/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

A complete, original **roguelike deckbuilder** that runs offline in a desktop browser
from static files — entered in the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

The **Unlit King** is buying every light in the night market, stall by stall. You are
**Wren**, keeper of the last lantern. Climb fifteen rows of haunted stalls on a branching
map, draft a deck from a 36-card pool, and relight the dawn.

## The signature mechanic: Glow

Skills kindle your lantern's **Glow** (0–6). **Kindle** attacks turn Glow into damage,
Mirror Lantern turns it into Block, Thousand Lanterns makes every Skill spark — but
lantern-eaters and wraiths **drain** it, so a bright lantern is both weapon and bait.
Around it: 🔥 Smoulder (burn over time), 🌑 Dim (weaker attacks), ⚡ Cracked (take 50%
more), ☀ Bright (attack bonus), relics, tonics, shops, rest stalls, events and elites.

## What's inside

- **36 original cards** (starter/common/uncommon/rare, every one upgradeable), drawn in
  1-of-3 drafts after every fight
- **10 foes, 3 elites, 1 boss** (THE UNLIT KING), each telegraphing its next move as a
  readable **intent** above its head — attack, defend, strengthen, dim, smoulder, drain
- **Branching 15-row map** of battles, elites, events, shops, rest stalls and a treasure
  landing, ending at the boss throne; seeded, so every run differs
- **12 relics, 4 tonics, 5 story events**, gold economy, card removal and upgrades
- Hand-drawn SVG sprites, animated star-and-lantern sky, damage floaters, turn banners,
  and a WebAudio synth — no images, no libraries, no network requests
- Mouse + keyboard (1–9 play a card, E end turn, D deck, M map, H help)

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

Or serve `game/` with any static file server and open `game/index.html` in Chrome.
Everything the game loads lives under `game/`.

## Layout

| File | Job |
|---|---|
| `game/index.html` + `game/style.css` | page shell and the indigo night-market theme |
| `game/src/cards.js` | the 36-card pool and the Glow/Kindle rules data |
| `game/src/foes.js` | enemies, elites, boss, relics, tonics, events |
| `game/src/map.js` | seeded RNG and the branching market map |
| `game/src/art.js` | every sprite, drawn as layered SVG |
| `game/src/audio.js` | WebAudio synth sound effects |
| `game/src/main.js` | run state, combat engine, screens, input |
| `main.ts` | hands the game in: copies `game/` + `screenshots/` to `/output`, writes `dossier.json` |
| `vendor/makefun-game.ts` | the kit's dossier library, unchanged |
| `screenshots/` | real renders of the game (`?shot=combat/map/draft/boss`) |

Hand in locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
