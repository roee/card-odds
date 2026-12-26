import { Deck, rankOf, suitOf, type CardId } from "../../engine/cards";
import { handOf, score, type Hand } from "../../engine/poker";
import type { Sim } from "../../engine/types";

export const MAX_PLAYERS = 12;

export interface HoldemOptions {
  players: number;
  /** Always deal you this starting hand. */
  held: number | null;
}

export interface Seat { cards: [CardId, CardId]; hand: Hand; won: boolean }
export interface HoldemSample { board: CardId[]; seats: Seat[]; share: number; key: number }

/**
 * The 169 different starting hands, laid out the way poker players draw them: a 13 by 13 grid
 * from aces down to twos, pairs on the diagonal, suited hands above it and unsuited below.
 */
export function startingHand(a: CardId, b: CardId) {
  const hi = 12 - Math.max(rankOf(a), rankOf(b));
  const lo = 12 - Math.min(rankOf(a), rankOf(b));
  return suitOf(a) === suitOf(b) ? hi * 13 + lo : lo * 13 + hi;
}

/** Two cards that make this starting hand. */
export function cardsFor(key: number): [CardId, CardId] {
  const row = (key / 13) | 0, col = key % 13;
  const hi = 12 - Math.min(row, col), lo = 12 - Math.max(row, col);
  return col > row ? [hi, lo] : [hi, 13 + lo];
}

export function holdemSim({ players, held }: HoldemOptions, random?: () => number): Sim<HoldemSample> {
  const deck = new Deck(held === null ? [] : cardsFor(held), random);
  const scores = new Float64Array(MAX_PLAYERS);
  const seven = new Uint8Array(7);
  let best = 0;
  let key = 0;

  // You hold the first two cards, the others two each, and the board is the last five.
  const sim: Sim<HoldemSample> = {
    mode: "average",
    keys: 169,
    value: 0,
    deal() {
      const cards = deck.deal(players * 2 + 5);
      for (let i = 0; i < 5; i++) seven[2 + i] = cards[players * 2 + i];
      best = -1;
      for (let p = 0; p < players; p++) {
        seven[0] = cards[p * 2];
        seven[1] = cards[p * 2 + 1];
        const s = score(seven, 7);
        scores[p] = s;
        if (s > best) best = s;
      }
      let winners = 0;
      for (let p = 0; p < players; p++) if (scores[p] === best) winners++;
      sim.value = scores[0] === best ? 1 / winners : 0;
      return (key = startingHand(cards[0], cards[1]));
    },
    sample: () => ({
      board: Array.from(deck.cards.subarray(players * 2, players * 2 + 5)),
      seats: Array.from({ length: players }, (_, p) => ({
        cards: [deck.cards[p * 2], deck.cards[p * 2 + 1]] as [CardId, CardId],
        hand: handOf(scores[p]),
        won: scores[p] === best,
      })),
      share: sim.value,
      key,
    }),
  };
  return sim;
}
