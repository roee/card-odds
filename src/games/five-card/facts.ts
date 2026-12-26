import type { CardId } from "../../engine/cards";
import { Hand } from "../../engine/poker";

/** Every way to pick 5 cards from 52. */
export const ALL_HANDS = 2_598_960;

export interface HandFact {
  hand: Hand;
  ways: number;
  /** An example: rank + 13 * suit. */
  example: CardId[];
  what: string;
  /** The counting argument, one step per line. */
  count: [string, string][];
  word?: string;
}

const s = 0, h = 13, d = 26, c = 39;

export const FACTS: HandFact[] = [
  {
    hand: Hand.RoyalFlush, ways: 4, example: [8 + s, 9 + s, 10 + s, 11 + s, 12 + s],
    what: "Ten, jack, queen, king and ace, all in one suit. Nothing beats it.",
    count: [["One set of ranks, in any of 4 suits", "4"]],
    word: "“Royal” is for the king and queen in it.",
  },
  {
    hand: Hand.StraightFlush, ways: 36, example: [4 + h, 5 + h, 6 + h, 7 + h, 8 + h],
    what: "Five ranks in a row, all in one suit. Runs up to the ace are counted as royal flushes instead.",
    count: [["Runs that can start on ace to nine", "9"], ["Suits", "× 4"]],
  },
  {
    hand: Hand.FourOfAKind, ways: 624, example: [7 + s, 7 + h, 7 + d, 7 + c, 2 + s],
    what: "All four cards of one rank, plus any other card.",
    count: [["Ranks for the four", "13"], ["Cards left for the fifth", "× 48"]],
  },
  {
    hand: Hand.FullHouse, ways: 3_744, example: [11 + s, 11 + h, 11 + c, 3 + d, 3 + s],
    what: "Three of one rank and two of another, so every card in the hand is doing something.",
    count: [["Ranks for the three", "13"], ["Ways to pick 3 of its 4 suits", "× 4"], ["Ranks left for the pair", "× 12"], ["Ways to pick 2 of its 4 suits", "× 6"]],
  },
  {
    hand: Hand.Flush, ways: 5_108, example: [0 + d, 4 + d, 6 + d, 9 + d, 12 + d],
    what: "Five cards in one suit that don’t run in order.",
    count: [["Ways to pick 5 of 13 ranks", "1,287"], ["Suits", "× 4"], ["Take away the straight and royal flushes", "− 40"]],
    word: "From the French “flux”, a flow: the cards all run the same way.",
  },
  {
    hand: Hand.Straight, ways: 10_200, example: [3 + c, 4 + h, 5 + s, 6 + d, 7 + h],
    what: "Five ranks in a row in mixed suits. The ace can sit at either end.",
    count: [["Runs, from ace-to-five up to ten-to-ace", "10"], ["Any suit for each card: 4 × 4 × 4 × 4 × 4", "× 1,024"], ["Take away the straight and royal flushes", "− 40"]],
  },
  {
    hand: Hand.ThreeOfAKind, ways: 54_912, example: [5 + s, 5 + d, 5 + c, 10 + h, 1 + s],
    what: "Three of one rank, with two other cards that don’t match each other.",
    count: [["Ranks for the three", "13"], ["Ways to pick 3 of its 4 suits", "× 4"], ["Two different ranks from the other 12", "× 66"], ["Any suit for each of those", "× 16"]],
  },
  {
    hand: Hand.TwoPair, ways: 123_552, example: [9 + s, 9 + h, 2 + d, 2 + c, 12 + s],
    what: "Two different pairs and one odd card.",
    count: [["Two ranks for the pairs", "78"], ["Suits for both pairs: 6 × 6", "× 36"], ["Cards left that match neither", "× 44"]],
  },
  {
    hand: Hand.OnePair, ways: 1_098_240, example: [6 + h, 6 + s, 1 + c, 9 + d, 11 + s],
    what: "Two cards of one rank, and three that match nothing.",
    count: [["Ranks for the pair", "13"], ["Ways to pick 2 of its 4 suits", "× 6"], ["Three different ranks from the other 12", "× 220"], ["Any suit for each of those", "× 64"]],
  },
  {
    hand: Hand.HighCard, ways: 1_302_540, example: [12 + h, 9 + s, 7 + c, 4 + d, 1 + s],
    what: "None of the above. Half of all hands are nothing, and the highest card has to do the work.",
    count: [["Five different ranks: 1,287, less 10 that run in order", "1,277"], ["Any suit for each card", "× 1,024"], ["Take away the flushes", "− 5,108"]],
  },
];

export const CHANCE = Array.from({ length: 10 }, (_, k) => FACTS.find(f => f.hand === k)!.ways / ALL_HANDS);
