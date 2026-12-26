import { Deck, type CardId } from "../../engine/cards";
import { Hand, handOf, score } from "../../engine/poker";
import type { Sim } from "../../engine/types";

export interface FiveCardSample { cards: CardId[]; hand: Hand }

export function fiveCardSim(random?: () => number): Sim<FiveCardSample> {
  const deck = new Deck([], random);
  let hand = Hand.HighCard;
  return {
    mode: "share",
    keys: 10,
    value: 1,
    rare: new Set([Hand.StraightFlush, Hand.RoyalFlush]),
    deal: () => (hand = handOf(score(deck.deal(5), 5))),
    sample: () => ({ cards: Array.from(deck.cards.subarray(0, 5)), hand }),
  };
}
