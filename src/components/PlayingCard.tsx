import { Card } from '@/lib/poker';

interface PlayingCardProps {
  card?: Card;
}

const SUIT_CODE: Record<string, string> = {
  '♠': 'S', '♥': 'H', '♦': 'D', '♣': 'C',
};

const RANK_CODE: Record<string, string> = {
  'A': 'A', '2': '2', '3': '3', '4': '4', '5': '5',
  '6': '6', '7': '7', '8': '8', '9': '9', '10': '0',
  'J': 'J', 'Q': 'Q', 'K': 'K',
};

function getCardImageUrl(card: Card): string {
  const rank = RANK_CODE[card.rank];
  const suit = SUIT_CODE[card.suit];
  return `https://deckofcardsapi.com/static/img/${rank}${suit}.png`;
}

const PlayingCard = ({ card }: PlayingCardProps) => {
  if (!card) {
    return (
      <div className="w-14 h-20 sm:w-[4.2rem] sm:h-[5.8rem] rounded-lg border-2 border-dashed border-card bg-card-empty flex items-center justify-center shadow-inner">
        <span className="text-muted-foreground text-base">?</span>
      </div>
    );
  }

  return (
    <img
      src={getCardImageUrl(card)}
      alt={`${card.rank}${card.suit}`}
      className="w-14 h-20 sm:w-[4.2rem] sm:h-[5.8rem] rounded-lg shadow-md object-cover"
      draggable={false}
    />
  );
};

export default PlayingCard;
