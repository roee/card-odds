import type { CardId } from "./cards";

/**
 * What a game has to provide to be dealt over and over.
 *
 * Every deal lands in one of `keys` boxes and adds a `value` to it.
 * - "share": the question is how often each box comes up (one pair, a flush...). `value` is unused.
 * - "average": the question is how well each box does (win rate per starting hand). `value` is the result.
 */
export interface Sim<Sample = unknown> {
  mode: "share" | "average";
  keys: number;
  /** Deal once. Set `value` before returning the box it landed in. */
  deal(): number;
  value: number;
  /** Describe the most recent deal, for drawing it on the table. */
  sample(): Sample;
  /** Boxes worth writing down whenever they come up. */
  rare?: ReadonlySet<number>;
}

export interface Point { n: number; p: number }
export interface Caught { deal: number; key: number; cards: CardId[] }

export interface Snapshot<Sample = unknown> {
  total: number;
  counts: Float64Array;
  sums: Float64Array;
  sample: Sample | null;
  /** How the estimate for the box in focus has moved so far. */
  history: Point[];
  caught: Caught[];
  running: boolean;
}

export type ToWorker =
  | { type: "setup"; game: string; options: unknown }
  | { type: "deal" }
  | { type: "run"; perSecond: number; stopAt: number | null }
  | { type: "speed"; perSecond: number; stopAt: number | null }
  | { type: "stop" }
  | { type: "focus"; key: number };
