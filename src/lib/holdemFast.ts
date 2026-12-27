/**
 * Fast Texas Hold'em simulation primitives.
 *
 * Cards are encoded as integers 0..51 where:
 *   suit = card >> 4 won't work because we use card = suit*13 + rankIdx
 *   suit = (card / 13) | 0     in [0..3]
 *   rankIdx = card % 13        in [0..12], maps to rankVal = rankIdx + 2 (so 2..14, A=14)
 *
 * Hand scores are single 32-bit ints where higher = better:
 *   score = handType * 16^5 + k1*16^4 + k2*16^3 + k3*16^2 + k4*16 + k5
 * which matches the encoding used by src/lib/holdem.ts so behavior stays consistent.
 *
 * The 7-card evaluator avoids the C(7,5) loop entirely:
 *   - One pass to build a 13-bit rank mask, four 13-bit suit masks, and rank counts.
 *   - Straight / straight-flush detection via bit-AND of shifted masks.
 *   - Quads / trips / pairs read straight from the count array.
 *   - Top-5 ranks for flush / high-card extracted by repeatedly clearing the
 *     highest set bit of the appropriate mask.
 */

import { HandType, Card, SUITS, RANKS } from './poker';

// --- Card helpers ---------------------------------------------------------

/** Lookup: card index -> rank value (2..14). */
const CARD_RANK = new Int8Array(52);
/** Lookup: card index -> suit (0..3). */
const CARD_SUIT = new Int8Array(52);
/** Lookup: card index -> 1 << rankValue (bit in rank mask). */
const CARD_RANK_BIT = new Int32Array(52);
for (let i = 0; i < 52; i++) {
  const suit = (i / 13) | 0;
  const rankIdx = i % 13;
  const rankVal = rankIdx + 2;
  CARD_RANK[i] = rankVal;
  CARD_SUIT[i] = suit;
  CARD_RANK_BIT[i] = 1 << rankVal;
}

export function cardIndexToCard(i: number): Card {
  return { suit: SUITS[CARD_SUIT[i]], rank: RANKS[i % 13] };
}

// Reusable deck buffer
const DECK = new Int8Array(52);
for (let i = 0; i < 52; i++) DECK[i] = i;

/** Partial Fisher-Yates: shuffle the first `n` slots of a deck copy in `out`. */
function dealInto(out: Int8Array, n: number): void {
  // copy
  for (let i = 0; i < 52; i++) out[i] = DECK[i];
  for (let i = 0; i < n; i++) {
    const j = i + ((Math.random() * (52 - i)) | 0);
    const t = out[j]; out[j] = out[i]; out[i] = t;
  }
}

// --- 7-card evaluator -----------------------------------------------------

const HAND_BASE = 16 * 16 * 16 * 16 * 16; // 16^5 = 1,048,576

/**
 * Highest 5-in-a-row position in `mask`. Returns the value of the high card
 * of the straight (5..14), or 0 if no straight. Handles A-2-3-4-5 wheel.
 *
 * `mask` uses bits 2..14 (rankVal positions).
 */
function straightHigh(mask: number): number {
  // Wheel: if A (bit 14) present, also set bit 1 so 1-2-3-4-5 lights up.
  const m = mask | (((mask >>> 14) & 1) << 1);
  // s has bit i set iff bits i, i-1, i-2, i-3, i-4 are all set in m.
  const s = m & (m << 1) & (m << 2) & (m << 3) & (m << 4);
  if (!s) return 0;
  // Highest set bit of s -> the high card of the highest straight.
  // For wheel, highest bit will be 5 (bits 1..5 all set).
  return 31 - Math.clz32(s);
}

/** Pack the top up-to-5 set bits of `mask` (bits 2..14) into 5 kicker nibbles. */
function topFiveKickers(mask: number): number {
  let m = mask;
  let result = 0;
  for (let i = 0; i < 5; i++) {
    if (!m) {
      result <<= 4;
      continue;
    }
    const top = 31 - Math.clz32(m);
    result = (result << 4) | top;
    m &= ~(1 << top);
  }
  return result;
}

/**
 * Evaluate the best 5-card hand from `cards[0..7)`.
 * Returns the comparable score (higher = better).
 */
export function evalSeven(cards: Int8Array, offset: number): number {
  let rankMask = 0;
  let sm0 = 0, sm1 = 0, sm2 = 0, sm3 = 0;
  // rank counts indexed 2..14
  const counts = COUNT_BUF;
  for (let r = 2; r <= 14; r++) counts[r] = 0;

  for (let i = 0; i < 7; i++) {
    const c = cards[offset + i];
    const rv = CARD_RANK[c];
    const bit = CARD_RANK_BIT[c];
    rankMask |= bit;
    counts[rv]++;
    const s = CARD_SUIT[c];
    if (s === 0) sm0 |= bit;
    else if (s === 1) sm1 |= bit;
    else if (s === 2) sm2 |= bit;
    else sm3 |= bit;
  }

  // Flush detection: any suit with >=5 cards. popcount via Brian Kernighan.
  let flushMask = 0;
  if (popcount(sm0) >= 5) flushMask = sm0;
  else if (popcount(sm1) >= 5) flushMask = sm1;
  else if (popcount(sm2) >= 5) flushMask = sm2;
  else if (popcount(sm3) >= 5) flushMask = sm3;

  if (flushMask) {
    const sfHigh = straightHigh(flushMask);
    if (sfHigh === 14) return HandType.RoyalFlush * HAND_BASE + 14 * 16 * 16 * 16 * 16;
    if (sfHigh) return HandType.StraightFlush * HAND_BASE + sfHigh * 16 * 16 * 16 * 16;
  }

  // Quads / trips / pairs (scan high -> low for tiebreakers)
  let quad = 0, trip = 0, pair1 = 0, pair2 = 0;
  for (let r = 14; r >= 2; r--) {
    const c = counts[r];
    if (c === 4) { if (!quad) quad = r; }
    else if (c === 3) {
      if (!trip) trip = r;
      else if (!pair1) pair1 = r; // a second trip acts as a pair for full house
    } else if (c === 2) {
      if (!pair1) pair1 = r;
      else if (!pair2) pair2 = r;
    }
  }

  if (quad) {
    // kicker is highest non-quad rank
    const kicker = 31 - Math.clz32(rankMask & ~(1 << quad));
    return HandType.FourOfAKind * HAND_BASE
      + quad * 16 * 16 * 16 * 16
      + kicker * 16 * 16 * 16;
  }
  if (trip && pair1) {
    return HandType.FullHouse * HAND_BASE
      + trip * 16 * 16 * 16 * 16
      + pair1 * 16 * 16 * 16;
  }
  if (flushMask) {
    return HandType.Flush * HAND_BASE + topFiveKickers(flushMask);
  }
  const sh = straightHigh(rankMask);
  if (sh) return HandType.Straight * HAND_BASE + sh * 16 * 16 * 16 * 16;
  if (trip) {
    // two highest kickers excluding trip rank
    const m = rankMask & ~(1 << trip);
    const k1 = 31 - Math.clz32(m);
    const k2 = 31 - Math.clz32(m & ~(1 << k1));
    return HandType.ThreeOfAKind * HAND_BASE
      + trip * 16 * 16 * 16 * 16
      + k1 * 16 * 16 * 16
      + k2 * 16 * 16;
  }
  if (pair1 && pair2) {
    const m = rankMask & ~(1 << pair1) & ~(1 << pair2);
    const k = 31 - Math.clz32(m);
    return HandType.TwoPair * HAND_BASE
      + pair1 * 16 * 16 * 16 * 16
      + pair2 * 16 * 16 * 16
      + k * 16 * 16;
  }
  if (pair1) {
    const m = rankMask & ~(1 << pair1);
    const k1 = 31 - Math.clz32(m);
    const m2 = m & ~(1 << k1);
    const k2 = 31 - Math.clz32(m2);
    const k3 = 31 - Math.clz32(m2 & ~(1 << k2));
    return HandType.OnePair * HAND_BASE
      + pair1 * 16 * 16 * 16 * 16
      + k1 * 16 * 16 * 16
      + k2 * 16 * 16
      + k3 * 16;
  }
  return HandType.HighCard * HAND_BASE + topFiveKickers(rankMask);
}

function popcount(x: number): number {
  x = x - ((x >>> 1) & 0x55555555);
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

// Reusable scratch buffers to avoid allocations in the hot loop.
const COUNT_BUF = new Int8Array(15);
const DEAL_BUF = new Int8Array(52);
const SEVEN_BUF = new Int8Array(7);
const SCORE_BUF = new Float64Array(12);

// --- Hole-group key encoding ---------------------------------------------
//
// Encode the player's two hole cards as a small integer:
//   ((hi * 16) + lo) << 1 | (suited ? 1 : 0)
// hi/lo are rank values 2..14. This avoids string ops in the hot loop;
// labels are materialized only when rendering the stats table.
export function holeKey(c1: number, c2: number): number {
  const r1 = CARD_RANK[c1], r2 = CARD_RANK[c2];
  const hi = r1 >= r2 ? r1 : r2;
  const lo = r1 >= r2 ? r2 : r1;
  const suited = CARD_SUIT[c1] === CARD_SUIT[c2] ? 1 : 0;
  return ((hi << 4) | lo) << 1 | suited;
}

export function holeKeyToLabel(key: number): string {
  const suited = key & 1;
  const ranks = key >> 1;
  const hi = (ranks >> 4) & 0xf;
  const lo = ranks & 0xf;
  const hiR = RANKS[hi - 2];
  const loR = RANKS[lo - 2];
  if (hi === lo) return `${hiR},${hiR}`;
  return `${hiR},${loR} ${suited ? 'suited' : 'unsuited'}`;
}

export function holeKeyRankKey(key: number): number {
  const suited = key & 1;
  const ranks = key >> 1;
  const hi = (ranks >> 4) & 0xf;
  const lo = ranks & 0xf;
  const pair = hi === lo ? 100 : 0;
  return pair + hi * 20 + lo + (suited ? 0.5 : 0);
}

// --- Simulation -----------------------------------------------------------

export interface FastResult {
  p1HoleKey: number;
  winShare: number;
}

/**
 * Run one simulated Hold'em hand for `numPlayers` and return Player 1's
 * hole-group key plus their win share (1 outright, 1/k on a k-way tie, 0 loss).
 *
 * Allocation-free: reuses module-level scratch buffers.
 */
export function simulateOne(numPlayers: number): FastResult {
  const need = numPlayers * 2 + 5;
  dealInto(DEAL_BUF, need);

  // Player 1 cards = DEAL_BUF[0], DEAL_BUF[1]. Community = last 5 of the dealt range.
  const p1HoleKey = holeKey(DEAL_BUF[0], DEAL_BUF[1]);
  const commStart = numPlayers * 2;
  const c0 = DEAL_BUF[commStart];
  const c1 = DEAL_BUF[commStart + 1];
  const c2 = DEAL_BUF[commStart + 2];
  const c3 = DEAL_BUF[commStart + 3];
  const c4 = DEAL_BUF[commStart + 4];

  let best = -1;
  for (let p = 0; p < numPlayers; p++) {
    const off = p * 2;
    SEVEN_BUF[0] = DEAL_BUF[off];
    SEVEN_BUF[1] = DEAL_BUF[off + 1];
    SEVEN_BUF[2] = c0;
    SEVEN_BUF[3] = c1;
    SEVEN_BUF[4] = c2;
    SEVEN_BUF[5] = c3;
    SEVEN_BUF[6] = c4;
    const s = evalSeven(SEVEN_BUF, 0);
    SCORE_BUF[p] = s;
    if (s > best) best = s;
  }
  let winners = 0;
  for (let p = 0; p < numPlayers; p++) if (SCORE_BUF[p] === best) winners++;
  const winShare = SCORE_BUF[0] === best ? 1 / winners : 0;
  return { p1HoleKey, winShare };
}

/**
 * Run one simulation and also return a snapshot of the dealt cards
 * (as `Card` objects) for display purposes. Slower; use only for sampled UI updates.
 */
export interface SampledDraw {
  community: Card[];
  players: Card[][];
  p1HoleKey: number;
  winShare: number;
}
export function simulateOneWithCards(numPlayers: number): SampledDraw {
  const r = simulateOne(numPlayers);
  // Reconstruct cards from DEAL_BUF (which still holds the most recent deal).
  const players: Card[][] = [];
  for (let p = 0; p < numPlayers; p++) {
    players.push([cardIndexToCard(DEAL_BUF[p * 2]), cardIndexToCard(DEAL_BUF[p * 2 + 1])]);
  }
  const commStart = numPlayers * 2;
  const community: Card[] = [];
  for (let i = 0; i < 5; i++) community.push(cardIndexToCard(DEAL_BUF[commStart + i]));
  return { community, players, p1HoleKey: r.p1HoleKey, winShare: r.winShare };
}
