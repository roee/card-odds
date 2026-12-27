// Suits and ranks
export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;

export type Suit = typeof SUITS[number];
export type Rank = typeof RANKS[number];

export interface Card {
  rank: Rank;
  suit: Suit;
}

export const isRedSuit = (suit: Suit) => suit === '♥' || suit === '♦';

const RANK_VALUE: Record<Rank, number> = {
  '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8,
  '9': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14,
};

export enum HandType {
  HighCard = 0,
  OnePair = 1,
  TwoPair = 2,
  ThreeOfAKind = 3,
  Straight = 4,
  Flush = 5,
  FullHouse = 6,
  FourOfAKind = 7,
  StraightFlush = 8,
  RoyalFlush = 9,
}

export const HAND_LABELS: Record<HandType, string> = {
  [HandType.HighCard]: 'High Card',
  [HandType.OnePair]: 'One Pair',
  [HandType.TwoPair]: 'Two Pair',
  [HandType.ThreeOfAKind]: 'Three of a Kind',
  [HandType.Straight]: 'Straight',
  [HandType.Flush]: 'Flush',
  [HandType.FullHouse]: 'Full House',
  [HandType.FourOfAKind]: 'Four of a Kind',
  [HandType.StraightFlush]: 'Straight Flush',
  [HandType.RoyalFlush]: 'Royal Flush',
};

// Total possible 5-card hands from 52 cards = C(52,5) = 2,598,960
export const TOTAL_COMBINATIONS = 2598960;

export interface HandInfo {
  type: HandType;
  label: string;
  totalCombinations: number;
  probability: number;
  oneIn: number;
  definition: string;
  etymology: string;
  explanation: string;
}

export const HAND_INFO: HandInfo[] = [
  {
    type: HandType.RoyalFlush,
    label: 'Royal Flush',
    totalCombinations: 4,
    probability: 4 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 4),
    definition: 'A hand containing A, K, Q, J, 10, all of the same suit. It is the highest possible hand in poker.',
    etymology: '"Royal" because it contains the highest-ranking face cards (royalty), and "Flush" from the French "flux" meaning flow — all cards flowing in the same suit.',
    explanation: 'There are 4 suits, and for each suit there is exactly one way to choose {A, K, Q, J, 10}. So the total number of Royal Flushes = 4.',
  },
  {
    type: HandType.StraightFlush,
    label: 'Straight Flush',
    totalCombinations: 36,
    probability: 36 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 36),
    definition: 'Five cards in sequential rank, all of the same suit, but not A-K-Q-J-10 (which would be a Royal Flush).',
    etymology: '"Straight" from the idea of cards in a straight line (sequence), combined with "Flush" (same suit).',
    explanation: 'A straight can start from A (as low, A-2-3-4-5) up to 9 (9-10-J-Q-K), giving 10 possible starting ranks. But we subtract the Royal Flush (starting at 10). So 9 starting ranks × 4 suits = 36. Note: we count A-2-3-4-5 (the "wheel") as a valid straight flush.',
  },
  {
    type: HandType.FourOfAKind,
    label: 'Four of a Kind',
    totalCombinations: 624,
    probability: 624 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 624),
    definition: 'Four cards of the same rank plus one unrelated card (the "kicker").',
    etymology: 'Descriptive — you literally have four cards of one kind (rank).',
    explanation: 'Choose the rank for the four: C(13,1) = 13. All 4 suits are used. The 5th card (kicker) can be any of the remaining 48 cards. Total = 13 × 48 = 624.',
  },
  {
    type: HandType.FullHouse,
    label: 'Full House',
    totalCombinations: 3744,
    probability: 3744 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 3744),
    definition: 'Three cards of one rank and two cards of another rank.',
    etymology: 'The term dates to the 1850s. A "full house" means the hand is completely "full" — every card participates in a combination (three of a kind + a pair), leaving no idle kickers.',
    explanation: 'Choose the rank for the three: C(13,1) = 13. Choose 3 suits from 4: C(4,3) = 4. Choose the rank for the pair from remaining 12: C(12,1) = 12. Choose 2 suits from 4: C(4,2) = 6. Total = 13 × 4 × 12 × 6 = 3,744.',
  },
  {
    type: HandType.Flush,
    label: 'Flush',
    totalCombinations: 5108,
    probability: 5108 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 5108),
    definition: 'Five cards of the same suit, not in sequential rank.',
    etymology: 'From the French "flux" (flow), possibly referring to all cards flowing together in the same suit. Some trace it to the Latin "fluxus."',
    explanation: 'Choose 1 suit: C(4,1) = 4. Choose 5 ranks from 13: C(13,5) = 1,287. This gives 5,148 total same-suit hands. Subtract the 40 straight flushes (including royal flushes): 5,148 − 40 = 5,108.',
  },
  {
    type: HandType.Straight,
    label: 'Straight',
    totalCombinations: 10200,
    probability: 10200 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 10200),
    definition: 'Five cards in sequential rank, not all of the same suit.',
    etymology: 'Short for "straight sequence" — the cards form a straight line of consecutive values.',
    explanation: 'There are 10 possible starting ranks for a straight (A through 10). Each of the 5 cards can be any of 4 suits: 4⁵ = 1,024 combinations per starting rank. Total sequential hands = 10 × 1,024 = 10,240. Subtract 40 straight flushes: 10,240 − 40 = 10,200.',
  },
  {
    type: HandType.ThreeOfAKind,
    label: 'Three of a Kind',
    totalCombinations: 54912,
    probability: 54912 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 54912),
    definition: 'Three cards of the same rank, with two unrelated cards (not a pair).',
    etymology: 'Descriptive — three cards of the same kind. Also historically called "trips" or "a set."',
    explanation: 'Choose the rank: C(13,1) = 13. Choose 3 of 4 suits: C(4,3) = 4. Choose 2 ranks from the remaining 12 (they must differ to avoid a full house): C(12,2) = 66. Each kicker has 4 suit choices: 4² = 16. Total = 13 × 4 × 66 × 16 = 54,912.',
  },
  {
    type: HandType.TwoPair,
    label: 'Two Pair',
    totalCombinations: 123552,
    probability: 123552 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 123552),
    definition: 'Two different pairs of cards plus one unrelated card.',
    etymology: 'Descriptive — the hand contains two separate pairs.',
    explanation: 'Choose 2 ranks for the pairs: C(13,2) = 78. Each pair chooses 2 of 4 suits: C(4,2)² = 36. The kicker is from the remaining 11 ranks × 4 suits = 44. Total = 78 × 36 × 44 = 123,552.',
  },
  {
    type: HandType.OnePair,
    label: 'One Pair',
    totalCombinations: 1098240,
    probability: 1098240 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 1098240),
    definition: 'Two cards of the same rank, with three unrelated cards.',
    etymology: 'Simply describes having a pair (two matching cards). From Old French "paire," from Latin "paria" meaning equals.',
    explanation: 'Choose the pair rank: C(13,1) = 13. Choose 2 of 4 suits: C(4,2) = 6. Choose 3 kicker ranks from remaining 12: C(12,3) = 220. Each kicker has 4 suits: 4³ = 64. Total = 13 × 6 × 220 × 64 = 1,098,240.',
  },
  {
    type: HandType.HighCard,
    label: 'High Card',
    totalCombinations: 1302540,
    probability: 1302540 / TOTAL_COMBINATIONS,
    oneIn: Math.round(TOTAL_COMBINATIONS / 1302540),
    definition: 'A hand that does not fall into any other category. The highest card determines its relative value.',
    etymology: 'Simply refers to the hand being valued only by its highest-ranking card, as no other combination is present.',
    explanation: 'Total 5-card hands: C(52,5) = 2,598,960. Subtract all hands that form a pair or better. The remaining hands that are neither a straight nor a flush and have no matching ranks total 1,302,540. Alternatively: choose 5 non-sequential ranks from 13: C(13,5) − 10 (straights) = 1,277. Each card from 4 suits: 4⁵ = 1,024. Subtract flushes: 4 × 1,277 = 5,108. But more precisely: 1,277 × 1,024 − 5,108 + corrections = 1,302,540.',
  },
];

// Fast random draw using Fisher-Yates partial shuffle
// We only need 5 cards, so we shuffle 5 positions from a 52-card deck
const DECK_SIZE = 52;

function cardFromIndex(i: number): Card {
  const suitIndex = Math.floor(i / 13);
  const rankIndex = i % 13;
  return { suit: SUITS[suitIndex], rank: RANKS[rankIndex] };
}

// Reusable deck array for performance
const deckIndices = new Int8Array(DECK_SIZE);
for (let i = 0; i < DECK_SIZE; i++) deckIndices[i] = i;

export function drawFiveCards(): Card[] {
  // Partial Fisher-Yates: only shuffle first 5 positions
  const arr = deckIndices.slice();
  for (let i = 0; i < 5; i++) {
    const j = i + Math.floor(Math.random() * (DECK_SIZE - i));
    const tmp = arr[j];
    arr[j] = arr[i];
    arr[i] = tmp;
  }
  return [
    cardFromIndex(arr[0]),
    cardFromIndex(arr[1]),
    cardFromIndex(arr[2]),
    cardFromIndex(arr[3]),
    cardFromIndex(arr[4]),
  ];
}

export function evaluateHand(cards: Card[]): HandType {
  const values = cards.map(c => RANK_VALUE[c.rank]).sort((a, b) => a - b);
  const suits = cards.map(c => c.suit);

  const isFlush = suits.every(s => s === suits[0]);

  // Check straight
  let isStraight = false;
  const unique = [...new Set(values)];
  if (unique.length === 5) {
    if (values[4] - values[0] === 4) {
      isStraight = true;
    }
    // Ace-low straight: A,2,3,4,5
    if (values[0] === 2 && values[1] === 3 && values[2] === 4 && values[3] === 5 && values[4] === 14) {
      isStraight = true;
    }
  }

  if (isFlush && isStraight) {
    if (values[0] === 10 && values[4] === 14) return HandType.RoyalFlush;
    return HandType.StraightFlush;
  }

  // Count rank frequencies
  const freq = new Map<number, number>();
  for (const v of values) freq.set(v, (freq.get(v) || 0) + 1);
  const counts = [...freq.values()].sort((a, b) => b - a);

  if (counts[0] === 4) return HandType.FourOfAKind;
  if (counts[0] === 3 && counts[1] === 2) return HandType.FullHouse;
  if (isFlush) return HandType.Flush;
  if (isStraight) return HandType.Straight;
  if (counts[0] === 3) return HandType.ThreeOfAKind;
  if (counts[0] === 2 && counts[1] === 2) return HandType.TwoPair;
  if (counts[0] === 2) return HandType.OnePair;
  return HandType.HighCard;
}

// Fast evaluate without creating Card objects - just returns HandType
// For batch mode where we don't need the cards displayed
export function drawAndEvaluate(): HandType {
  const arr = deckIndices.slice();
  for (let i = 0; i < 5; i++) {
    const j = i + Math.floor(Math.random() * (DECK_SIZE - i));
    const tmp = arr[j];
    arr[j] = arr[i];
    arr[i] = tmp;
  }

  const values = new Int8Array(5);
  const suitFirst = Math.floor(arr[0] / 13);
  let allSameSuit = true;

  for (let i = 0; i < 5; i++) {
    values[i] = (arr[i] % 13) + 2; // 2-14
    if (Math.floor(arr[i] / 13) !== suitFirst) allSameSuit = false;
  }

  values.sort();

  // Check straight
  const allUnique = values[0] !== values[1] && values[1] !== values[2] &&
    values[2] !== values[3] && values[3] !== values[4];
  let isStraight = false;
  if (allUnique) {
    if (values[4] - values[0] === 4) isStraight = true;
    if (values[0] === 2 && values[1] === 3 && values[2] === 4 && values[3] === 5 && values[4] === 14) isStraight = true;
  }

  if (allSameSuit && isStraight) {
    return (values[0] === 10 && values[4] === 14) ? HandType.RoyalFlush : HandType.StraightFlush;
  }

  // Frequency counts
  const freq = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; // indices 2-14
  for (let i = 0; i < 5; i++) freq[values[i]]++;

  let maxFreq = 0, secondFreq = 0;
  for (let i = 2; i <= 14; i++) {
    if (freq[i] > maxFreq) { secondFreq = maxFreq; maxFreq = freq[i]; }
    else if (freq[i] > secondFreq) secondFreq = freq[i];
  }

  if (maxFreq === 4) return HandType.FourOfAKind;
  if (maxFreq === 3 && secondFreq === 2) return HandType.FullHouse;
  if (allSameSuit) return HandType.Flush;
  if (isStraight) return HandType.Straight;
  if (maxFreq === 3) return HandType.ThreeOfAKind;
  if (maxFreq === 2 && secondFreq === 2) return HandType.TwoPair;
  if (maxFreq === 2) return HandType.OnePair;
  return HandType.HighCard;
}
