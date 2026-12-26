// A card is a number from 0 to 51: suit * 13 + rank, with rank 0 = two and 12 = ace.
// Numbers keep the dealing loop fast; names are only looked up when a card is drawn on screen.

export type CardId = number;
export type Suit = 0 | 1 | 2 | 3;

export const SUIT_NAMES = ["spades", "hearts", "diamonds", "clubs"] as const;
export const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"] as const;
const RANK_WORDS = ["two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "jack", "queen", "king", "ace"];

export const rankOf = (c: CardId) => c % 13;
export const suitOf = (c: CardId) => ((c / 13) | 0) as Suit;
export const cardName = (c: CardId) => `${RANK_WORDS[rankOf(c)]} of ${SUIT_NAMES[suitOf(c)]}`;
export const plural = (rank: number) => (rank === 4 ? "sixes" : `${RANK_WORDS[rank]}s`);

/** A 52-card deck. `deal(n)` puts n fresh random cards at the front of `cards`. */
export class Deck {
  readonly cards = Uint8Array.from({ length: 52 }, (_, i) => i);
  private readonly fixed: number;

  /** Cards in `held` are always dealt first, in order; the rest of the deck is random. */
  constructor(held: CardId[] = [], private readonly random: () => number = Math.random) {
    held.forEach((card, i) => this.swap(i, this.cards.indexOf(card)));
    this.fixed = held.length;
  }

  /** Partial Fisher-Yates shuffle. The deck stays shuffled between deals, which is just as fair. */
  deal(n: number) {
    for (let i = this.fixed; i < n; i++) this.swap(i, i + ((this.random() * (52 - i)) | 0));
    return this.cards;
  }

  private swap(a: number, b: number) {
    const t = this.cards[a];
    this.cards[a] = this.cards[b];
    this.cards[b] = t;
  }
}
