import type { Sim } from "../engine/types";
import { fiveCardSim } from "./five-card/sim";
import { holdemSim, type HoldemOptions } from "./holdem/sim";

/** The dealing half of every game, loaded by the worker. The screen half is in games/index.ts. */
export function createSim(game: string, options: unknown): Sim {
  switch (game) {
    case "five-card": return fiveCardSim();
    case "holdem": return holdemSim(options as HoldemOptions);
    default: throw new Error(`Unknown game: ${game}`);
  }
}
