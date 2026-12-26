import type { ComponentType } from "react";
import { FiveCard } from "./five-card/FiveCard";
import { Holdem } from "./holdem/Holdem";
import type { Suit } from "../engine/cards";

export interface Game {
  /** Also its address: /five-card */
  id: string;
  name: string;
  suit: Suit;
  title: string;
  Screen: ComponentType;
}

/** Add a game here and it appears in the menu. AGENTS.md walks through the steps. */
export const GAMES: Game[] = [
  { id: "five-card", name: "Five cards", suit: 1, title: "Five-card poker hands", Screen: FiveCard },
  { id: "holdem", name: "Texas hold’em", suit: 0, title: "Texas hold’em starting hands", Screen: Holdem },
];
