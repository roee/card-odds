import { rankOf, suitOf } from "./cards";

export enum Hand {
  HighCard, OnePair, TwoPair, ThreeOfAKind, Straight,
  Flush, FullHouse, FourOfAKind, StraightFlush, RoyalFlush,
}

export const HAND_NAMES = [
  "High card", "One pair", "Two pair", "Three of a kind", "Straight",
  "Flush", "Full house", "Four of a kind", "Straight flush", "Royal flush",
];

/** The same names, ready to follow "you finish with". */
export const WITH_HAND = [
  "just a high card", "one pair", "two pair", "three of a kind", "a straight",
  "a flush", "a full house", "four of a kind", "a straight flush", "a royal flush",
];

/** A score packs the hand type above five tie-breaking ranks, so a bigger number is a better hand. */
const TYPE = 16 ** 5;
export const handOf = (score: number) => Math.floor(score / TYPE) as Hand;

const RANK = Uint8Array.from({ length: 52 }, (_, c) => rankOf(c) + 2);
const SUIT = Uint8Array.from({ length: 52 }, (_, c) => suitOf(c));
const counts = new Uint8Array(15);
const suitCounts = new Uint8Array(4);
const suitMasks = new Int32Array(4);

const highest = (mask: number) => 31 - Math.clz32(mask);

/** The top card of the best run of five in a rank mask, or 0. An ace also counts as a one. */
function straightTop(mask: number) {
  const m = mask | ((mask >>> 13) & 2);
  const run = m & (m << 1) & (m << 2) & (m << 3) & (m << 4);
  return run ? highest(run) : 0;
}

/** Write the `n` highest ranks in `mask` as base-16 digits, starting at `place`. */
function kickers(mask: number, n: number, place: number) {
  let out = 0;
  for (; n > 0; n--) {
    const top = highest(mask);
    out += top * place;
    place /= 16;
    mask &= ~(1 << top);
  }
  return out;
}

const D1 = 16 ** 4, D2 = 16 ** 3, D3 = 16 ** 2;

/** Score the best five-card poker hand in `cards[0..n)`, for n from 5 to 7. */
export function score(cards: ArrayLike<number>, n: number): number {
  counts.fill(0);
  suitCounts.fill(0);
  suitMasks.fill(0);
  let ranks = 0;
  for (let i = 0; i < n; i++) {
    const r = RANK[cards[i]], s = SUIT[cards[i]];
    counts[r]++;
    suitCounts[s]++;
    suitMasks[s] |= 1 << r;
    ranks |= 1 << r;
  }

  let flush = 0;
  for (let s = 0; s < 4; s++) if (suitCounts[s] >= 5) flush = suitMasks[s];
  if (flush) {
    const top = straightTop(flush);
    if (top === 14) return Hand.RoyalFlush * TYPE + 14 * D1;
    if (top) return Hand.StraightFlush * TYPE + top * D1;
  }

  let four = 0, three = 0, pair = 0, second = 0;
  for (let r = 14; r >= 2; r--) {
    const c = counts[r];
    if (c === 4) four = r;
    else if (c === 3 && !three) three = r;
    else if (c >= 2) {
      if (!pair) pair = r;
      else if (!second) second = r;
    }
  }

  if (four) return Hand.FourOfAKind * TYPE + four * D1 + kickers(ranks & ~(1 << four), 1, D2);
  if (three && pair) return Hand.FullHouse * TYPE + three * D1 + pair * D2;
  if (flush) return Hand.Flush * TYPE + kickers(flush, 5, D1);
  const top = straightTop(ranks);
  if (top) return Hand.Straight * TYPE + top * D1;
  if (three) return Hand.ThreeOfAKind * TYPE + three * D1 + kickers(ranks & ~(1 << three), 2, D2);
  if (second) return Hand.TwoPair * TYPE + pair * D1 + second * D2 + kickers(ranks & ~(1 << pair) & ~(1 << second), 1, D3);
  if (pair) return Hand.OnePair * TYPE + pair * D1 + kickers(ranks & ~(1 << pair), 3, D2);
  return Hand.HighCard * TYPE + kickers(ranks, 5, D1);
}
