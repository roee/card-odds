import { Card, Rank, Suit, SUITS, RANKS, HandType } from './poker';

const RANK_VAL: Record<Rank, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14,
};

const DECK_SIZE = 52;
const fullDeck = new Int8Array(DECK_SIZE);
for (let i = 0; i < DECK_SIZE; i++) fullDeck[i] = i;

function cardFromIndex(i: number): Card {
  return { suit: SUITS[Math.floor(i / 13)], rank: RANKS[i % 13] };
}

/** Draw `n` distinct cards from a freshly shuffled deck. */
export function dealCards(n: number): Card[] {
  const arr = fullDeck.slice();
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(Math.random() * (DECK_SIZE - i));
    const t = arr[j]; arr[j] = arr[i]; arr[i] = t;
  }
  const out: Card[] = [];
  for (let i = 0; i < n; i++) out.push(cardFromIndex(arr[i]));
  return out;
}

/**
 * Score a 5-card hand into a single comparable integer:
 * highest 4 bits = hand type, then up to 5 tiebreaker ranks.
 * Larger = better.
 */
function score5(cards: Card[]): number {
  const vals = cards.map(c => RANK_VAL[c.rank]).sort((a, b) => b - a); // desc
  const suits = cards.map(c => c.suit);
  const isFlush = suits.every(s => s === suits[0]);

  // straight detection
  let straightHigh = 0;
  const u = [...new Set(vals)];
  if (u.length === 5) {
    if (u[0] - u[4] === 4) straightHigh = u[0];
    // wheel A-2-3-4-5
    else if (u[0] === 14 && u[1] === 5 && u[2] === 4 && u[3] === 3 && u[4] === 2) straightHigh = 5;
  }

  // rank frequencies
  const freq = new Map<number, number>();
  for (const v of vals) freq.set(v, (freq.get(v) || 0) + 1);
  // sort entries by count desc then rank desc
  const groups = [...freq.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  const enc = (ht: HandType, kickers: number[]) => {
    let s = ht;
    for (let i = 0; i < 5; i++) {
      s = s * 16 + (kickers[i] || 0);
    }
    return s;
  };

  if (isFlush && straightHigh) {
    if (straightHigh === 14) return enc(HandType.RoyalFlush, [14]);
    return enc(HandType.StraightFlush, [straightHigh]);
  }
  if (groups[0][1] === 4) {
    return enc(HandType.FourOfAKind, [groups[0][0], groups[1][0]]);
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return enc(HandType.FullHouse, [groups[0][0], groups[1][0]]);
  }
  if (isFlush) return enc(HandType.Flush, vals);
  if (straightHigh) return enc(HandType.Straight, [straightHigh]);
  if (groups[0][1] === 3) {
    return enc(HandType.ThreeOfAKind, [groups[0][0], groups[1][0], groups[2][0]]);
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return enc(HandType.TwoPair, [groups[0][0], groups[1][0], groups[2][0]]);
  }
  if (groups[0][1] === 2) {
    return enc(HandType.OnePair, [groups[0][0], groups[1][0], groups[2][0], groups[3][0]]);
  }
  return enc(HandType.HighCard, vals);
}

// Precomputed C(7,5)=21 index combinations
const COMBOS_7_5: number[][] = (() => {
  const r: number[][] = [];
  for (let a = 0; a < 7; a++)
    for (let b = a + 1; b < 7; b++)
      for (let c = b + 1; c < 7; c++)
        for (let d = c + 1; d < 7; d++)
          for (let e = d + 1; e < 7; e++) r.push([a, b, c, d, e]);
  return r;
})();

export function bestScore7(seven: Card[]): number {
  let best = -1;
  for (const ci of COMBOS_7_5) {
    const five = [seven[ci[0]], seven[ci[1]], seven[ci[2]], seven[ci[3]], seven[ci[4]]];
    const s = score5(five);
    if (s > best) best = s;
  }
  return best;
}

/** Verbose group label for two hole cards, e.g. "A,K suited", "8,8". */
export function holeGroupLabel(hole: [Card, Card]): string {
  const a = hole[0], b = hole[1];
  const va = RANK_VAL[a.rank], vb = RANK_VAL[b.rank];
  const hi = va >= vb ? a.rank : b.rank;
  const lo = va >= vb ? b.rank : a.rank;
  if (a.rank === b.rank) return `${a.rank},${a.rank}`;
  const suited = a.suit === b.suit;
  return `${hi},${lo} ${suited ? 'suited' : 'unsuited'}`;
}

/** Sort key so groups with stronger raw rank land first when ties broken. */
export function holeGroupRankKey(label: string): number {
  // crude: parse two ranks
  const m = label.match(/^([0-9JQKA]+),([0-9JQKA]+)/);
  if (!m) return 0;
  const v1 = RANK_VAL[m[1] as Rank] ?? 0;
  const v2 = RANK_VAL[m[2] as Rank] ?? 0;
  const pair = m[1] === m[2] ? 100 : 0;
  const suited = label.endsWith('suited') && !label.endsWith('unsuited') ? 1 : 0;
  return pair + v1 * 20 + v2 + suited * 0.5;
}

export interface HoldemDraw {
  community: Card[]; // 5
  players: Card[][]; // each length 2
}

export function dealHoldem(numPlayers: number): HoldemDraw {
  const cards = dealCards(2 * numPlayers + 5);
  const players: Card[][] = [];
  for (let p = 0; p < numPlayers; p++) {
    players.push([cards[p * 2], cards[p * 2 + 1]]);
  }
  const community = cards.slice(numPlayers * 2, numPlayers * 2 + 5);
  return { community, players };
}

/**
 * For the given draw, return Player 1's hole group label and a "win share"
 * (1 if outright winner, 1/k if k-way tie including player 1, 0 if loss).
 */
export function evaluateDraw(draw: HoldemDraw): { group: string; winShare: number } {
  const { community, players } = draw;
  const scores = players.map(p => bestScore7([...p, ...community]));
  const best = Math.max(...scores);
  const winners = scores.filter(s => s === best).length;
  const p1Score = scores[0];
  const winShare = p1Score === best ? 1 / winners : 0;
  const group = holeGroupLabel([players[0][0], players[0][1]]);
  return { group, winShare };
}
