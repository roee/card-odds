# Card Odds: notes for whoever works on this next

A site that teaches odds by dealing. You deal hands, and watch what turned up settle onto the true chance.
Everything runs in the visitor's browser. There is no server, no database, and no tracking.

- `npm run dev` to work on it, `npm test` for the maths, `npm run build` before pushing.
- Pushing to `main` publishes to https://odds.adlerlab.com (Cloudflare Pages).

## How it fits together

| Folder | What it does |
| --- | --- |
| `src/engine` | Cards, poker scoring, the tally, and the worker that deals in the background |
| `src/games/<game>` | One folder per game: `sim.ts` deals, the `.tsx` file is its screen |
| `src/ui` | Shared pieces: cards, controls, the chart, and `useDealer`, which connects a screen to the worker |

## Adding a game (blackjack is the likely next one)

1. Make `src/games/blackjack/sim.ts` returning a `Sim` (see `src/engine/types.ts`). Decide what the boxes are:
   - `"share"` when the question is how often something comes up. Five cards works this way.
   - `"average"` when the question is how well each starting point does. Hold'em works this way, and blackjack
     would too: one box per starting hand against each dealer card, with the value being what the bet returns.
2. Add it to `createSim` in `src/games/sims.ts`. The worker loads this file, so keep React out of it.
3. Make the screen and add it to `GAMES` in `src/games/index.ts`. That gives it a menu entry and an address.
4. Test it against numbers from somewhere else: an exact count if there is one, or an independent calculation.

## Rules worth keeping

- Never show an estimate without the true figure, or a clear note on where the comparison comes from.
- The dealing loop must not create objects per deal. It runs millions of times a second.
- Cards use a four-colour deck: black spades, red hearts, blue diamonds, green clubs.
- `src/games/holdem/long-run.json` holds win rates for the 169 starting hands at 2 to 12 players, from 1.5 million
  deals each by a separate program (`tools/long-run.c`).
