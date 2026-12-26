import { memo } from "react";
import { cardName, RANKS, rankOf, suitOf, type CardId, type Suit } from "../engine/cards";

const SUIT_PATHS = [
  "M12 1.5C17.3 6.8 21.5 10.2 21.5 14.3c0 2.7-2 4.6-4.4 4.6-1.7 0-3.2-.9-4.1-2.3.1 2.4 1 4.3 2.7 5.9H8.3c1.7-1.6 2.6-3.5 2.7-5.9-.9 1.4-2.4 2.3-4.1 2.3-2.4 0-4.4-1.9-4.4-4.6C2.5 10.2 6.7 6.8 12 1.5Z",
  "M12 21.5C5 15.7 2 12.3 2 8.3 2 5.2 4.3 3 7 3c2.1 0 4 1.2 5 3.2C13 4.2 14.9 3 17 3c2.7 0 5 2.2 5 5.3 0 4-3 7.4-10 13.2Z",
  "M12 1.5 20 12l-8 10.5L4 12Z",
  "M12 1.5a4.9 4.9 0 0 1 4.2 7.4 4.9 4.9 0 1 1-3.2 8c.1 2.3 1 4.1 2.7 5.6H8.3c1.7-1.5 2.6-3.3 2.7-5.6a4.9 4.9 0 1 1-3.2-8A4.9 4.9 0 0 1 12 1.5Z",
];

export const SuitMark = ({ suit }: { suit: Suit }) => (
  <svg className={`suit s${suit}`} viewBox="0 0 24 24" aria-hidden="true"><path d={SUIT_PATHS[suit]} /></svg>
);

/** A card, or its back when `card` is missing. Its size comes from the --w set around it. */
export const PlayingCard = memo(function PlayingCard({ card }: { card?: CardId }) {
  if (card === undefined) return <span className="card back" role="img" aria-label="Face-down card" />;
  const suit = suitOf(card);
  return (
    <span className={`card s${suit}`} role="img" aria-label={cardName(card)}>
      <b>{RANKS[rankOf(card)]}</b>
      <SuitMark suit={suit} />
    </span>
  );
});

export const Cards = ({ cards, count = cards?.length ?? 0, className = "" }: { cards?: CardId[]; count?: number; className?: string }) => (
  <span className={`cards ${className}`}>
    {Array.from({ length: count }, (_, i) => <PlayingCard key={i} card={cards?.[i]} />)}
  </span>
);
