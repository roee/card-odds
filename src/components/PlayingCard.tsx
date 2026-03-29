import { Card, isRedSuit } from '@/lib/poker';

interface PlayingCardProps {
  card?: Card;
}

const PlayingCard = ({ card }: PlayingCardProps) => {
  if (!card) {
    return (
      <div className="w-14 h-20 sm:w-16 sm:h-[5.5rem] rounded-md border border-border bg-card-empty flex items-center justify-center">
        <span className="text-muted-foreground text-lg">?</span>
      </div>
    );
  }

  const red = isRedSuit(card.suit);

  return (
    <div className="w-14 h-20 sm:w-16 sm:h-[5.5rem] rounded-md border border-border bg-poker-card flex flex-col items-center justify-center gap-0 shadow-sm">
      <span className={`text-sm sm:text-base font-bold leading-none ${red ? 'text-suit-red' : 'text-suit-black'}`}>
        {card.rank}
      </span>
      <span className={`text-lg sm:text-xl leading-none ${red ? 'text-suit-red' : 'text-suit-black'}`}>
        {card.suit}
      </span>
    </div>
  );
};

export default PlayingCard;
